import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Phaser from 'phaser';
import { io } from 'socket.io-client';
import { ArenaScene, Hud, Mode } from './game/ArenaScene';
import { audio, sfx } from './game/sfx';
import { CFG, PLAYERS, POWERS, Power, Level, Match, Side } from '../../shared/game';
import bg from './assets/menu-bg.jpg';
import Hero from './Hero';
import { PowerIcon } from './PowerIcon';
import ChatBox from './Chat';
import type { ChatMsg } from '../../shared/chat';
import './styles.css';
import { enterLandscape, LandscapePrompt } from './Landscape';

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
      scale: { mode: matchMedia('(pointer: coarse)').matches ? Phaser.Scale.FIT : Phaser.Scale.ENVELOP, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: s });
    const arenaGame = game.current;
    const resize = new ResizeObserver(([entry]) => {
      if (!arenaGame.isBooted) return;
      const { width, height } = entry.contentRect;
      if (width && height) arenaGame.scale.setParentSize(width, height);
    });
    resize.observe(host.current!);
    const thrown = (t: { angle: number; power: number; kind: Power }) => s.fire(t.angle, t.power, t.kind);
    const speak = (m: ChatMsg) => s.onTriggerFloatingBubble?.(m.side, m.text, m.type);
    if (mode === 'online') socket.on('chat:message', speak);
    socket.on('throw:accepted', thrown);
    return () => { resize.disconnect(); socket.off('chat:message', speak); socket.off('throw:accepted', thrown); game.current!.destroy(true); };
  }, []);
  useEffect(() => { if (room) scene.current!.sync(room.match, room.timeLeft, away); }, [room]);

  const pause = () => { paused ? game.current!.loop.wake() : game.current!.loop.sleep(); setPaused(!paused); };
  const online = mode === 'online';
  return (
    <main className="arena">
      <div ref={host} className="canvas" />
      {hud && <div className="hud2">
        <div className="hl">
          <button className="ink" onClick={onLeave}>⬅ Leave</button>
          {!online && <button onClick={pause}>{paused ? '▶ Resume' : '⏸ Pause'}</button>}
          <button className="ink icon" aria-label="Toggle sound" onClick={() => { audio.on = !sound; setSound(!sound); }}>{sound ? '🔊' : '🔇'}</button>
        </div>
        <div className="hm">
          {[0, 1].map(i => <div key={i} className="pl" style={{ order: i * 2 }}>
            <div className="portrait"><Hero side={i as Side} /></div>
            <div><b>{PLAYERS[i].name} • {hud.hp[i]} HP</b><div className="hp"><i style={{ width: `${hud.hp[i]}%`, background: hud.hp[i] > 45 ? '#4E9A4E' : '#d63838' }} /></div></div>
          </div>)}
          <span className="turn" style={{ order: 1 }}>{online && hud.turn === side ? 'Your turn' : `${PLAYERS[hud.turn].name}’s turn`}{mode !== 'practice' && ` • ${hud.time}s`}</span>
        </div>
        <div className="hr"><span>Angle {hud.angle}°</span><span>{hud.turn ? 'Teddy' : 'Bottle'}</span><label>Power <meter max={100} value={hud.power} /></label></div>
        {away && room.status === 'playing' && <strong className="turn warn">Opponent reconnecting…</strong>}
      </div>}
      {hud && hud.winner === null && <div className="powers" role="group" aria-label="Power-ups">
        {POWERS.map(k => <button key={k} data-kind={k} aria-pressed={hud.kind === k} disabled={paused || hud.used.includes(k) || (online && hud.turn !== side) || (mode === 'cpu' && hud.turn === 1)}
          onClick={() => scene.current!.choose(k)}><span className="power-symbol"><PowerIcon kind={k} /></span><span>{k}</span></button>)}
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
    void enterLandscape();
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
  const play = (m: Mode) => { void enterLandscape(); sfx('click'); setError(''); setMode(m); };
  const chatBox = room && <ChatBox key={room.code} roomCode={room.code} messages={chat} side={side}
    inMatch={room.status === 'playing'} connected={online && socket.connected}
    onSend={text => socket.timeout(3500).emitWithAck('chat:send', text)} />;
  const banner = !online && <div className="banner">Reconnecting to the server…</div>;

  if (room && room.status !== 'lobby') return <>{banner}<Arena key={room.matchId} mode="online" level={level} room={room} side={side}
    onLeave={leave} onRematch={() => socket.emit('rematch:request')} />{chatBox}</>;

  if (room) {
    const link = `${location.origin}${location.pathname}?room=${room.code}`;
    const state = (i: number) => { const p = room.players[i]; return !p ? 'Waiting to join…' : !p.online ? 'Reconnecting…' : p.ready ? 'Ready!' : 'Not ready'; };
    return <main className="menu"><img className="backdrop" src={bg} alt="" />{banner}
      <button className="ink back" onClick={leave}>⬅ Back to menu</button>
      <span className="pill live-pill">● Online room open</span>
      <section className="card lobby">
        <span className="pill">Room code</span>
        <div className="code">{room.code}</div>
        <label className="lbl">Invitation link</label>
        <input readOnly value={link} onFocus={e => e.target.select()} />
        <button onClick={() => navigator.clipboard?.writeText(link)}>📋 Copy invitation link</button>
        <div className="plist">{[0, 1].map(i => <div key={i} className={`ptile${room.players[i]?.ready ? ' ok' : ''}`}>
          <div className="portrait"><Hero side={i as Side} /></div>
          <div><b>{PLAYERS[i].name}{i === side && ' (You)'}</b><small>{state(i)}</small></div></div>)}</div>
        <div className="row">
          <button className="crimson" disabled={!room.players.every(p => p) || room.players[side]?.ready} onClick={() => { void enterLandscape(); socket.emit('player:ready'); }}>✔ Ready</button>
          <button className="ink" onClick={leave}>{side === 0 ? 'Cancel room' : 'Leave room'}</button>
        </div>
      </section>{chatBox}</main>;
  }

  if (mode && mode !== 'online') return <Arena key={round} mode={mode} level={level} side={0}
    onLeave={() => setMode(undefined)} onRematch={() => setRound(round + 1)} />;

  const create = () => { void enterLandscape(); sfx('click'); setError(''); joined.current = ''; socket.connect(); socket.emit('room:create', token, entered); };
  return (
    <main className="menu"><img className="backdrop" src={bg} alt="" />{banner}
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
      <header className="heroes">
        <div className="who"><div className="portrait big"><Hero side={0} /></div><span className="pill">Boy (P1)</span></div>
        <div className="titlebox"><h1>Bastion Brawl</h1><p>Aim, charge, and knock your rival down.</p></div>
        <div className="who"><div className="portrait big"><Hero side={1} /></div><span className="pill">Girl (P2)</span></div>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="modes">
        <section className="card">
          <div className="chead"><span className="tile">🌍</span><div><h2>Online Multiplayer <em className="live">Live</em></h2><p>Play a friend on another device with a quick room code.</p></div></div>
          <div className="actions">
            <button onClick={create}>⊕ Create Room</button>
            <form onSubmit={e => { e.preventDefault(); if (code.length === 6) join(code); }}>
              <input className="codebox" aria-label="Room code" placeholder="CODE" maxLength={6} autoComplete="off" value={code} onChange={e => setCode(e.target.value.toUpperCase())} />
              <button className="blue" disabled={code.length !== 6}>Join</button>
            </form>
          </div>
        </section>
        <section className="card">
          <div className="chead"><span className="tile">👫</span><div><h2>Local Duel</h2><p>Take turns on one device and settle the score face-to-face.</p></div></div>
          <div className="actions"><button className="crimson" onClick={() => play('local')}>⚔ Start Duel</button></div>
        </section>
        <section className="card">
          <div className="chead"><span className="tile">🎯</span><div><h2>Target Practice</h2><p>Dial in your aim, arc and power with no turn timer.</p></div></div>
          <div className="actions"><button onClick={() => play('practice')}>◎ Start Practice</button></div>
        </section>
        <section className="card">
          <div className="chead"><span className="tile">🤖</span><div><h2>Play Computer</h2><p>Challenge an AI rival and pick your difficulty.</p></div></div>
          <div className="actions">
            <div className="levels" role="group" aria-label="Difficulty">
              {(['easy', 'medium', 'hard'] as Level[]).map(l => <button key={l} aria-pressed={level === l} onClick={() => setLevel(l)}>{l[0].toUpperCase() + l.slice(1)}</button>)}
            </div>
            <button className="crimson" onClick={() => play('cpu')}>Fight Bot</button>
          </div>
        </section>
      </div>
      <p className="hint-pill">Aim with mouse or finger • Hold to charge • Release to throw • First to 0 HP loses</p>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<><LandscapePrompt /><App /></>);
