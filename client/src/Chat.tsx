import { useEffect, useRef, useState } from 'react';
import { PLAYERS, type Side } from '../../shared/game';
import { CHAT_LIMIT, CHAT_COOLDOWN, EMOTES, QUICK_CHAT, type ChatMsg } from '../../shared/chat';
import { sfx } from './game/sfx';
import './chat.css';

interface ChatProps {
  roomCode: string;
  messages: ChatMsg[];
  side: Side;
  connected: boolean;
  inMatch: boolean;
  onSend: (text: string) => Promise<boolean>;
}

function SpeechIcon() {
  return <svg viewBox="0 0 32 32" aria-hidden="true" fill="none">
    <path d="M5 5h22a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H15l-8 6v-6H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" fill="currentColor"/>
    <path d="M9 11h14M9 16h9" stroke="#ffe7a5" strokeWidth="2.6" strokeLinecap="round"/>
  </svg>;
}

const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
function MessageTime({ sentAt }: { sentAt: unknown }) {
  if (typeof sentAt !== 'number' && typeof sentAt !== 'string') return null;
  const date = new Date(sentAt);
  if (!Number.isFinite(date.getTime())) return null;
  return <time dateTime={date.toISOString()}>{clock.format(date)}</time>;
}

const emoteNames = ['Laugh', 'Applause', 'Angry', 'Wave', 'Cool', 'Mind blown'];

export default function ChatBox({ roomCode, messages, side, connected, inMatch, onSend }: ChatProps) {
  const seenKey = 'chat-seen-' + roomCode;
  const [seen, setSeen] = useState(() => Number(sessionStorage.getItem(seenKey)) || 0);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const [draft, setDraft] = useState('');
  const [cooling, setCooling] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const timer = useRef<number>();
  const log = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const unread = messages.filter(m => m.side !== side && m.id > seen).length;
  const blocked = !connected || cooling || pending;
  const presets = tab === 0 ? EMOTES : QUICK_CHAT;

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    const latest = messages.at(-1)?.id ?? 0;
    setSeen(latest);
    sessionStorage.setItem(seenKey, String(latest));
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [open, messages, seenKey]);

  async function send(content: string, typed = false) {
    const value = content.trim();
    if (!value || blocked || lock.current) return;
    lock.current = true;
    setPending(true);
    setError('');
    const accepted = await onSend(value).catch(() => false);
    setPending(false);
    if (!accepted) {
      lock.current = false;
      setError('Couldn’t send. Try again.');
      return;
    }
    if (typed) setDraft(current => current === content ? '' : current);
    setCooling(true);
    timer.current = window.setTimeout(() => { lock.current = false; setCooling(false); }, CHAT_COOLDOWN);
    sfx('pop');
  }

  function close() { setOpen(false); toggle.current?.focus(); }

  return <aside className={'yard-chat' + (inMatch ? ' in-match' : '')}
    onKeyDown={e => { e.stopPropagation(); if (open && e.key === 'Escape') close(); }}
    onKeyUp={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()} onPointerUp={e => e.stopPropagation()}>
    {open && <div className="yard-dismiss" aria-hidden="true" onClick={close} />}
    <section id="yard-drawer" className="yard-drawer" data-open={open} aria-hidden={!open}
      ref={node => { node?.toggleAttribute('inert', !open); }} aria-label="Schoolyard chat">
      <header className="yard-head"><SpeechIcon/><h2>Schoolyard chat</h2>
        <button type="button" onClick={close} aria-label="Close chat">×</button></header>
      <div className="yard-history" ref={log} role="log" aria-label="Message history" aria-live={open ? 'polite' : 'off'}>
        {!messages.length && <div className="yard-empty"><span aria-hidden="true">👋</span>Wave to your friend!</div>}
        {messages.map(m => <div className="yard-entry" data-mine={m.side === side} key={m.id}>
          <small>{PLAYERS[m.side].name}{m.side === side && ' · You'} <MessageTime sentAt={m.sentAt} /></small>
          <span className="yard-message" data-emote={m.type === 'emote'}>{m.text}</span>
        </div>)}
      </div>
      <div className="yard-tools">
        <div className="yard-tabs" role="tablist" aria-label="Quick replies">{['Emotes', 'Quick Chat'].map((name, i) =>
          <button role="tab" id={'yard-tab-' + i} aria-selected={i === tab} aria-controls="yard-presets" tabIndex={i === tab ? 0 : -1}
            ref={node => { tabs.current[i] = node; }} key={name} onClick={() => setTab(i)}
            onKeyDown={e => { if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
              e.preventDefault(); const next = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : 1 - i;
              setTab(next); tabs.current[next]?.focus();
            } }}>{name}</button>)}</div>
        <div id="yard-presets" className="yard-presets" data-emotes={tab === 0} role="tabpanel" aria-labelledby={'yard-tab-' + tab}>
          {presets.map((p, i) => <button disabled={blocked} key={p} onClick={() => void send(p)} aria-label={tab === 0 ? emoteNames[i] : p}><span>{p}</span></button>)}
        </div>
        <div className="yard-meter" aria-hidden="true">{cooling && <i/>}</div>
        <form className="yard-compose" onSubmit={e => { e.preventDefault(); void send(draft, true); }}>
          <input value={draft} aria-label="Chat message" placeholder="Pass a note…" maxLength={CHAT_LIMIT}
            onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.nativeEvent.isComposing && e.key === 'Enter') e.preventDefault(); }}/>
          <span>{draft.length}/{CHAT_LIMIT}</span><button disabled={blocked || !draft.trim()}>Send</button>
        </form>
        <footer><small role="status">{!connected ? 'Offline' : error || (cooling ? 'Cooling down…' : '')}</small></footer>
      </div>
    </section>
    <button className="yard-toggle" ref={toggle} aria-controls="yard-drawer" aria-expanded={open}
      aria-label={open ? 'Close schoolyard chat' : 'Open chat' + (unread ? ', ' + unread + ' unread' : '')} onClick={() => setOpen(!open)}>
      <SpeechIcon/>{!open && unread > 0 && <b>{unread}</b>}
    </button>
  </aside>;
}
