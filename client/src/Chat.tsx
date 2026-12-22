import { useEffect, useRef, useState } from 'react';
import { PLAYERS, Side } from '../../shared/game';

export interface ChatMsg { id: number; side: Side; text: string }
const QUICK = ['👋', '😂', '👏', '😡', 'GG!'];

export default function ChatBox({ messages, side, onSend }: { messages: ChatMsg[]; side: Side; onSend: (t: string) => void }) {
  const [open, setOpen] = useState(false), [text, setText] = useState(''), [seen, setSeen] = useState(0);
  const log = useRef<HTMLDivElement>(null);
  const unread = open ? 0 : messages.filter(m => m.id > seen && m.side !== side).length;
  useEffect(() => {
    if (!open) return;
    setSeen(messages.length ? messages[messages.length - 1].id : 0);
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [open, messages]);
  const send = (t: string) => { if (t.trim()) onSend(t.trim()); };
  return (
    <div className="chat">
      {open && <section className="chat-panel" aria-label="Chat">
        <div className="chat-log" ref={log} aria-live="polite">
          {messages.length === 0 && <p className="hint">Say hello to your friend!</p>}
          {messages.map(m => <p key={m.id} className={`msg${m.side === side ? ' me' : ''}`}>
            <b>{m.side === side ? 'You' : PLAYERS[m.side].name}</b>{m.text}</p>)}
        </div>
        <div className="chat-quick">{QUICK.map(q => <button key={q} onClick={() => send(q)}>{q}</button>)}</div>
        <form className="chat-form" onSubmit={e => { e.preventDefault(); send(text); setText(''); }}>
          <input value={text} maxLength={200} placeholder="Type a message" aria-label="Message" onChange={e => setText(e.target.value)} />
          <button disabled={!text.trim()}>Send</button>
        </form>
      </section>}
      <button className="chat-toggle blue" aria-label={open ? 'Close chat' : 'Open chat'} onClick={() => setOpen(!open)}>
        {open ? '✖' : '💬'}{unread > 0 && <span className="badge">{unread}</span>}
      </button>
    </div>
  );
}
