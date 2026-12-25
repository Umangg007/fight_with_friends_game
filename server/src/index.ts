import express from 'express';
import { createServer } from 'node:http';
import { randomInt, randomUUID } from 'node:crypto';
import { Server, Socket } from 'socket.io';
import { CFG, Match, Side, Power, POWERS, newMatch, resolve, attack } from '../../shared/game';

import { CHAT_LIMIT, CHAT_COOLDOWN, chatType, type ChatMsg } from '../../shared/chat';

interface Player { token: string; sid: string; online: boolean; ready: boolean; rematch: boolean; drop?: NodeJS.Timeout }
interface Room { code: string; players: (Player | null)[]; status: 'lobby' | 'playing' | 'finished';
  chat: ChatMsg[]; seq: number;
  match: Match; matchId: string; deadline: number; busy: boolean; timer?: NodeJS.Timeout; touched: number }

const app = express();
app.get('/health', (_, res) => { res.send('ok'); });
const http = createServer(app);
const io = new Server(http, { cors: { origin: process.env.CLIENT_ORIGIN?.split(',') ?? true } });
const rooms = new Map<string, Room>();

const update = (r: Room) => io.to(r.code).emit('room:update', {
  code: r.code, status: r.status, match: r.match, matchId: r.matchId,
  timeLeft: Math.max(0, (r.deadline - Date.now()) / 1000),
  players: r.players.map(p => p && { online: p.online, ready: p.ready, rematch: p.rematch }),
});

function startTurn(r: Room) {
  clearTimeout(r.timer); r.busy = false;
  if (r.status !== 'playing' || r.players.some(p => !p?.online)) return update(r);
  r.deadline = Date.now() + CFG.turnSeconds * 1000;
  r.timer = setTimeout(() => { r.match = resolve(r.match, 0); startTurn(r); }, CFG.turnSeconds * 1000);
  update(r);
}

function start(r: Room) {
  r.status = 'playing'; r.match = newMatch(); r.matchId = randomUUID();
  r.players.forEach(p => { if (p) p.rematch = p.ready = false; });
  startTurn(r);
}

function destroy(r: Room) {
  clearTimeout(r.timer); r.players.forEach(p => clearTimeout(p?.drop)); rooms.delete(r.code);
}

// A player is gone for good: cancel a lobby slot or award the match.
function remove(r: Room, side: Side) {
  clearTimeout(r.players[side]?.drop);
  if (r.status === 'playing') { r.status = 'finished'; r.match = { ...r.match, winner: side ? 0 : 1 }; clearTimeout(r.timer); }
  r.players[side] = null;
  if (side === 0 && r.status === 'lobby') { io.to(r.code).emit('room:closed', 'The host closed the room.'); return destroy(r); }
  if (r.players.every(p => !p)) return destroy(r);
  update(r);
}

io.on('connection', (socket: Socket) => {
  const mine = () => {
    const r = rooms.get(socket.data.code);
    const side = r?.players.findIndex(p => p?.sid === socket.id) ?? -1;
    if (!r || side < 0) return;
    r.touched = Date.now();
    return { r, side: side as Side, p: r.players[side]! };
  };
  const enter = (r: Room, side: Side, token: string, ack: Function) => {
    const old = r.players[side];
    clearTimeout(old?.drop);
    r.players[side] = { token, sid: socket.id, online: true, ready: old?.ready ?? false, rematch: old?.rematch ?? false };
    socket.data.code = r.code; socket.join(r.code); r.touched = Date.now();
    ack({ code: r.code, side }); socket.emit('chat:history', r.chat);
    if (old && r.status === 'playing' && !r.busy) startTurn(r); else update(r);
  };

  socket.on('room:create', (token: unknown, ack: unknown) => {
    if (typeof token !== 'string' || typeof ack !== 'function') return;
    let code = '';
    do code = Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[randomInt(32)]).join('');
    while (rooms.has(code));
    const r: Room = { code, players: [null, null], status: 'lobby', chat: [], seq: 0, match: newMatch(), matchId: '', deadline: 0, busy: false, touched: Date.now() };
    rooms.set(code, r); enter(r, 0, token, ack);
  });

  socket.on('room:join', (code: unknown, token: unknown, ack: unknown) => {
    if (typeof code !== 'string' || typeof token !== 'string' || typeof ack !== 'function') return;
    const r = rooms.get(code.toUpperCase());
    if (!r) return ack({ error: 'Room not found. The code is wrong or the room has expired.' });
    let side = r.players.findIndex(p => p?.token === token);
    if (side < 0) side = r.status === 'lobby' ? r.players.findIndex(p => !p) : -1;
    if (side < 0) return ack({ error: 'That room is full.' });
    enter(r, side as Side, token, ack);
  });

  socket.on('player:ready', () => {
    const m = mine(); if (!m || m.r.status !== 'lobby') return;
    m.p.ready = true;
    if (m.r.players.every(p => p?.ready && p.online)) start(m.r); else update(m.r);
  });

  socket.on('throw:submit', (d: any) => {
    const m = mine(); if (!m) return;
    const { r, side } = m;
    if (r.status !== 'playing' || r.busy || side !== r.match.turn || r.players.some(p => !p?.online)) return;
    if (d?.matchId !== r.matchId || d.turnId !== r.match.turnId || !Number.isFinite(d.angle) || !Number.isFinite(d.power)) return;
    const kind: Power = POWERS.includes(d.kind) ? d.kind : 'none';
    if (r.match.used[side].includes(kind)) return;
    r.busy = true; clearTimeout(r.timer);
    const a = attack(side, d.angle, d.power, kind);
    io.to(r.code).emit('throw:accepted', { angle: d.angle, power: d.power, kind });
    r.timer = setTimeout(() => {
      r.match = resolve(r.match, a.damage, kind);
      if (r.match.winner !== null) r.status = 'finished';
      startTurn(r);
    }, Math.max(100, ...a.shots.map(s => s.path.length)) / 120 * 1000);
  });

  socket.on('chat:send', (text: unknown, ack?: (accepted: boolean) => void) => {
    const reply = (accepted: boolean) => { if (typeof ack === 'function') ack(accepted); };
    const m = mine();
    if (!m || typeof text !== 'string') return reply(false);
    const clean = text.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
    const now = Date.now();
    const previous = m.r.chat.findLast(msg => msg.side === m.side);
    if (!clean || clean.length > CHAT_LIMIT || (previous && now - previous.sentAt < CHAT_COOLDOWN)) return reply(false);
    const msg: ChatMsg = { id: ++m.r.seq, side: m.side, text: clean, type: chatType(clean), sentAt: now };
    m.r.chat = [...m.r.chat.slice(-29), msg];
    io.to(m.r.code).emit('chat:message', msg);
    reply(true);
  });

  socket.on('rematch:request', () => {
    const m = mine(); if (!m || m.r.status !== 'finished') return;
    m.p.rematch = true;
    if (m.r.players.every(p => p?.rematch && p.online)) start(m.r); else update(m.r);
  });

  socket.on('room:lobby', () => {
    const m = mine(); if (!m || m.r.status !== 'finished') return;
    m.r.status = 'lobby'; m.r.players.forEach(p => { if (p) p.ready = p.rematch = false; });
    update(m.r);
  });

  socket.on('room:leave', () => {
    const m = mine(); if (!m) return;
    socket.leave(m.r.code); socket.data.code = undefined; remove(m.r, m.side);
  });

  socket.on('disconnect', () => {
    const m = mine(); if (!m) return;
    m.p.online = false;
    if (!m.r.busy) clearTimeout(m.r.timer); // pause the turn clock
    m.p.drop = setTimeout(() => remove(m.r, m.side), 60_000);
    update(m.r);
  });
});

setInterval(() => rooms.forEach(r => {
  if (Date.now() - r.touched > 30 * 60_000) { io.to(r.code).emit('room:closed', 'The room expired.'); destroy(r); }
}), 60_000);

http.listen(Number(process.env.PORT) || 3001, () => console.log('Fortress Duel server running'));
