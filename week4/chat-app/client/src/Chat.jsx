import { useEffect, useRef, useState } from 'react';
import { connect } from './socket.js';
import { DEMO } from './api.js';

const time = ts => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function typingText(names) {
  if (names.length === 0) return '';
  if (names.length === 1) return `${names[0]} is typing...`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing...`;
  return 'Several people are typing...';
}

export default function Chat({ session, onLogout }) {
  const me = session.user.username;
  const socketRef = useRef(null);
  const activeRef = useRef(null);
  const typingRef = useRef(false);
  const typingTimer = useRef(null);
  const bottomRef = useRef(null);

  const [connected, setConnected] = useState(false);
  const [rooms, setRooms] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState({}); // { roomId: [message, ...] }
  const [typing, setTyping] = useState({}); // { roomId: Set of usernames }
  const [online, setOnline] = useState([]);
  const [draft, setDraft] = useState('');
  const [newRoom, setNewRoom] = useState('');
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  function joinRoom(roomId) {
    stopTyping();
    activeRef.current = roomId;
    setActive(roomId);
    setMenuOpen(false);
    socketRef.current.emit('room:join', roomId, res => {
      if (res.ok) setMessages(prev => ({ ...prev, [roomId]: res.history }));
      else setError(res.error);
    });
  }

  useEffect(() => {
    const socket = connect(session);
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      if (activeRef.current) joinRoom(activeRef.current); // re-join after a reconnect
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', err => {
      if (err.message === 'AUTH') onLogout(); // token expired or invalid
      else setConnected(false);
    });
    socket.on('rooms:list', list => {
      setRooms(list);
      if (!activeRef.current && list.length) joinRoom(list[0].id);
    });
    socket.on('room:created', room => setRooms(prev => (prev.some(r => r.id === room.id) ? prev : [...prev, room])));
    socket.on('presence', setOnline);
    socket.on('message:new', msg => {
      setMessages(prev => ({ ...prev, [msg.room]: [...(prev[msg.room] || []), msg] }));
      setTyping(prev => { // a new message means that person stopped typing
        const set = new Set(prev[msg.room] || []);
        set.delete(msg.user);
        return { ...prev, [msg.room]: set };
      });
    });
    socket.on('typing', ({ room, user, isTyping }) => {
      setTyping(prev => {
        const set = new Set(prev[room] || []);
        if (isTyping) set.add(user); else set.delete(user);
        return { ...prev, [room]: set };
      });
    });

    return () => { clearTimeout(typingTimer.current); socket.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.token]);

  const list = messages[active] || [];
  useEffect(() => { bottomRef.current?.scrollIntoView({ block: 'end' }); }, [list.length, active]);

  // Typing indicator: send "typing" once, then "stopped" after 1.5s of no keystrokes
  function stopTyping() {
    clearTimeout(typingTimer.current);
    if (typingRef.current && activeRef.current) {
      socketRef.current?.emit('typing', { room: activeRef.current, isTyping: false });
    }
    typingRef.current = false;
  }
  function handleChange(e) {
    setDraft(e.target.value);
    if (!typingRef.current) {
      typingRef.current = true;
      socketRef.current.emit('typing', { room: active, isTyping: true });
    }
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(stopTyping, 1500);
  }

  function sendMessage(e) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setError('');
    stopTyping();
    socketRef.current.emit('message:send', { room: active, text }, res => {
      if (!res.ok) setError(res.error);
    });
    setDraft('');
  }

  function createRoom(e) {
    e.preventDefault();
    if (!newRoom.trim()) return;
    socketRef.current.emit('room:create', newRoom, res => {
      if (res.ok) { setNewRoom(''); setError(''); joinRoom(res.room.id); }
      else setError(res.error);
    });
  }

  const typers = [...(typing[active] || [])].filter(n => n !== me);

  return (
    <div className="chat">
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="side-head">
          <strong>Gold Chat</strong>
          <button className="link" onClick={onLogout}>Log out</button>
        </div>
        <p className="me">Signed in as <strong>{me}</strong></p>

        <h2>Rooms</h2>
        <ul className="room-list">
          {rooms.map(r => (
            <li key={r.id}>
              <button className={r.id === active ? 'active' : ''} onClick={() => joinRoom(r.id)}># {r.name}</button>
            </li>
          ))}
        </ul>
        <form className="new-room" onSubmit={createRoom}>
          <input value={newRoom} onChange={e => setNewRoom(e.target.value)} placeholder="New room name" aria-label="New room name" />
          <button className="btn small">Add</button>
        </form>

        <h2>Online ({online.length})</h2>
        <ul className="online-list">
          {online.map(n => <li key={n}><span className="dot" />{n}{n === me && ' (you)'}</li>)}
        </ul>
      </aside>

      <section className="panel">
        <header className="panel-head">
          <button className="menu-btn" onClick={() => setMenuOpen(o => !o)} aria-label="Toggle rooms menu" aria-expanded={menuOpen}>Rooms</button>
          <h1># {active || '...'}</h1>
          <span className={`status ${connected ? 'on' : 'off'}`}>{connected ? 'Connected' : 'Reconnecting...'}</span>
        </header>

        {DEMO && <p className="notice">Demo mode: Aria and Dev are simulated and messages are saved in your browser. The source code runs a real Node.js and Socket.io server.</p>}

        <div className="messages" aria-live="polite">
          {list.length === 0 && <p className="empty">No messages yet. Say hello.</p>}
          {list.map(m => (
            <div key={m.id} className={`msg ${m.user === me ? 'mine' : ''}`}>
              <span className="msg-meta">{m.user === me ? 'You' : m.user} · {time(m.ts)}</span>
              <p>{m.text}</p>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <p className="typing" aria-live="polite">{typingText(typers)}</p>
        {error && <p className="error" role="alert">{error}</p>}
        <form className="composer" onSubmit={sendMessage}>
          <input value={draft} onChange={handleChange} placeholder={`Message #${active || ''}`} maxLength={500} aria-label="Message" disabled={!active} />
          <button className="btn" disabled={!draft.trim() || !connected}>Send</button>
        </form>
      </section>
    </div>
  );
}
