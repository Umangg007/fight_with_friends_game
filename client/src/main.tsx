import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Phaser from 'phaser';
import { io } from 'socket.io-client';
import { ArenaScene, Hud, Mode } from './game/ArenaScene';
import { audio, sfx } from './game/sfx';
import { CFG, PLAYERS, POWERS, Power, Level, Match, Side } from '../../shared/game';
import Backdrop from './Backdrop';
import ChatBox, { ChatMsg } from './Chat';
import './styles.css';

interface Room { code: string; status: 'lobby' | 'playing' | 'finished'; match: Match; matchId: string; timeLeft: number;
  players: ({ online: boolean; ready: boolean; rematch: boolean } | null)[] }

const socket = io(import.meta.env.VITE_SERVER_URL || `http://${location.hostname}:3001`, { autoConnect: false });
const token = sessionStorage.getItem('token') ?? Math.random().toString(36).slice(2) + Date.now().toString(36);
sessionStorage.setItem('token', token);
const invite = new URLSearchParams(location.search).get('room')?.toUpperCase() ?? '';

function Arena({ mode, level, room, side, onLeave, onRematch }:
  { mode: Mode; level: Level; room?: Room; side: Side; onLeave: () => void; onRematch: () => void }) {
  const host = useRef<HTMLDivElement>(null), scene = useRef<ArenaScene>(), latest = useRef(room);
  latest.current = room;
  const [hud, setHud] = useState<Hud>(), [sound, setSound] = useState(audio.on), [paused, setPaused] = useState(false);
  const game = useRef<Phaser.Game>();
  const away = !!room && room.players.some(p => !p?.online);

  useEffect(() => {
    let last = '';
    const s = new ArenaScene(mode, level,
      h => { const j = JSON.stringify(h); if (j !== last) { last = j; setHud(h); } },
      (angle, power, kind) => socket.emit('throw:submit', { angle, power, kind, matchId: latest.current!.matchId, turnId: latest.current!.match.turnId }));
    s.mine = side; scene.current = s;
    game.current = new Phaser.Game({ type: Phaser.AUTO, parent: host.current!, width: CFG.width, height: CFG.height,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: s });
    const thrown = (t: { angle: number; power: number; kind: Power }) => s.fire(t.angle, t.power, t.kind);
    socket.on('throw:accepted', thrown);
    return () => { socket.off('throw:accepted', thrown); game.current!.destroy(true); };
  }, []);
  useEffect(() => { if (room) scene.current!.sync(room.match, room.timeLeft, away); }, [room]);

  const pause = () => { paused ? game.current!.loop.wake() : game.current!.loop.sleep(); setPaused(!paused); };
  const online = mode === 'online';
  return (
    <main className="arena">
      <div ref={host} className="canvas" />
      {hud && <div className="hud">
        <button onClick={onLeave}>Leave match</button>
        {!online && <button onClick={pause}>{paused ? 'Resume' : 'Pause'}</button>}
        <button onClick={() => { audio.on = !sound; setSound(!sound); }}>{sound ? 'Sound on' : 'Sound off'}</button>
        <strong>{online && hud.turn === side ? 'Your turn' : `${PLAYERS[hud.turn].name}’s turn`}{mode !== 'practice' && `, ${hud.time}s`}</strong>
        <span>{PLAYERS[0].name} {hud.hp[0]} HP, {PLAYERS[1].name} {hud.hp[1]} HP</span>
        <span>Angle {hud.angle}°</span>
        <span>{hud.turn ? 'Teddy' : 'Bottle'}</span>
        <label>Power <meter max={100} value={hud.power} /></label>
        {away && room.status === 'playing' && <strong>Opponent reconnecting…</strong>}
      </div>}
      {hud && hud.winner === null && <div className="powers">
        {POWERS.map(k => <button key={k} className={hud.kind === k ? 'on' : ''} disabled={hud.used.includes(k) || (online && hud.turn !== side) || (mode === 'cpu' && hud.turn === 1)}
          onClick={() => scene.current!.choose(k)}>{{ mega: '💥 Mega', triple: '✨ Triple', pierce: '🗡️ Pierce', heal: '❤️ Heal' }[k]}</button>)}
      </div>}
      {hud && hud.winner !== null && <div className="panel result">
        <h2>{PLAYERS[hud.winner].name} wins!</h2>
        {online && !room?.players.every(p => p) ? <p>Your opponent left.</p> :
          <button onClick={onRematch}>{room?.players[side]?.rematch ? 'Waiting for opponent…' : 'Rematch'}</button>}
        {online && room?.players.every(p => p) && <button onClick={() => socket.emit('room:lobby')}>Return to lobby</button>}
        <button onClick={onLeave}>Main menu</button>
      </div>}
    </main>
  );
}

function App() {
  const [mode, setMode] = useState<Mode>(), [level, setLevel] = useState<Level>('medium');
  const [room, setRoom] = useState<Room>(), [side, setSide] = useState<Side>(0);
  const [code, setCode] = useState(invite), [error, setError] = useState('');
  const [online, setOnline] = useState(true), [round, setRound] = useState(0);
  const joined = useRef(invite);
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [sound, setSound] = useState(audio.on), [settings, setSettings] = useState(false);

  const reset = (message = '') => {
    joined.current = ''; setRoom(undefined); setMode(undefined); setError(message); setChat([]);
    history.replaceState(null, '', location.pathname); socket.disconnect(); setOnline(true);
  };
  const entered = (a: { error?: string; code: string; side: Side }) => {
    if (a.error) return reset(a.error);
    joined.current = a.code; setSide(a.side); setError('');
    history.replaceState(null, '', `?room=${a.code}`);
  };
  const join = (c: string) => {
    joined.current = c;
    if (socket.connected) socket.emit('room:join', c, token, entered); else socket.connect();
  };

  useEffect(() => {
    socket.on('connect', () => { setOnline(true); if (joined.current) socket.emit('room:join', joined.current, token, entered); });
    socket.on('disconnect', () => setOnline(false));
    socket.on('connect_error', () => setOnline(false));
    socket.on('room:update', setRoom);
    socket.on('room:closed', reset);
    socket.on('chat:history', setChat);
    socket.on('chat:message', (m: ChatMsg) => setChat(c => [...c.slice(-49), m]));
    if (invite) socket.connect();
    return () => { socket.removeAllListeners(); };
  }, []);

  const leave = () => { sfx('click'); socket.emit('room:leave'); reset(); };
  const play = (m: Mode) => { sfx('click'); setError(''); setMode(m); };
  const chatBox = room && <ChatBox messages={chat} side={side} onSend={t => socket.emit('chat:send', t)} />;
  const banner = !online && <div className="banner">Reconnecting to the server…</div>;

  if (room && room.status !== 'lobby') return <>{banner}<Arena key={room.matchId} mode="online" level={level} room={room} side={side}
    onLeave={leave} onRematch={() => socket.emit('rematch:request')} />{chatBox}</>;

  if (room) {
    const link = `${location.origin}${location.pathname}?room=${room.code}`;
    return <main className="menu"><Backdrop />{banner}<section className="card lobby">
      <h2>Room code</h2><div className="code">{room.code}</div>
      <input readOnly value={link} onFocus={e => e.target.select()} />
      <button onClick={() => navigator.clipboard?.writeText(link)}>Copy invitation link</button>
      {room.players.map((p, i) => <p key={i} className="player">
        <i style={{ background: i ? '#e8588a' : '#3478c6' }} />{PLAYERS[i].name}{i === side && ' (you)'}: {!p ? 'waiting…' : !p.online ? 'reconnecting…' : p.ready ? 'ready' : 'not ready'}</p>)}
      <button disabled={!room.players.every(p => p) || room.players[side]?.ready} onClick={() => socket.emit('player:ready')}>Ready</button>
      <button className="plain" onClick={leave}>{side === 0 ? 'Cancel room' : 'Leave room'}</button>
    </section>{chatBox}</main>;
  }

  if (mode && mode !== 'online') return <Arena key={round} mode={mode} level={level} side={0}
    onLeave={() => setMode(undefined)} onRematch={() => setRound(round + 1)} />;

  const create = () => { sfx('click'); setError(''); joined.current = ''; socket.connect(); socket.emit('room:create', token, entered); };
  return (
    <main className="menu"><Backdrop />{banner}
      <nav className="corner">
        <button className="icon" aria-label={sound ? 'Mute sound' : 'Turn sound on'} onClick={() => { audio.on = !sound; setSound(!sound); }}>{sound ? '🔊' : '🔇'}</button>
        <button className="icon" aria-label="Settings and help" aria-expanded={settings} onClick={() => setSettings(!settings)}>⚙️</button>
      </nav>
      {settings && <div className="card settings">
        <h2>Settings</h2>
        <label><input type="checkbox" checked={sound} onChange={() => { audio.on = !sound; setSound(!sound); }} /> Sound effects</label>
        <h3>How to play</h3>
        <p>Aim with your mouse or finger, hold to build power, then let go. Each power works once per match.</p>
        <button onClick={() => setSettings(false)}>Done</button>
      </div>}
      <header><h1>Fortress Duel</h1><p>Aim, charge and knock your rival down.</p></header>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="modes">
        <section className="card online">
          <h2><span>🌍</span> Online multiplayer</h2><p>Play a friend on another device.</p>
          <div className="row">
            <button onClick={create}>Create room</button>
            <form onSubmit={e => { e.preventDefault(); if (code.length === 6) join(code); }}>
              <input className="codebox" aria-label="Room code" placeholder="CODE" maxLength={6} autoComplete="off" value={code} onChange={e => setCode(e.target.value.toUpperCase())} />
              <button className="blue" disabled={code.length !== 6}>Join room</button>
            </form>
          </div>
        </section>
        <section className="card">
          <h2><span>👫</span> Local multiplayer</h2><p>Take turns on one device.</p>
          <button onClick={() => play('local')}>Start duel</button>
        </section>
        <section className="card">
          <h2><span>🎯</span> Practice</h2><p>Learn your aim with no timer.</p>
          <button onClick={() => play('practice')}>Practise</button>
        </section>
        <section className="card">
          <h2><span>🤖</span> Play computer</h2>
          <div className="levels" role="group" aria-label="Difficulty">
            {(['easy', 'medium', 'hard'] as Level[]).map(l => <button key={l} aria-pressed={level === l} onClick={() => setLevel(l)}>{l[0].toUpperCase() + l.slice(1)}</button>)}
          </div>
          <button onClick={() => play('cpu')}>Fight computer</button>
        </section>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
