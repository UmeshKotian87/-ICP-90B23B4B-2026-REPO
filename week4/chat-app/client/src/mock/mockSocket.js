// Demo only: a fake socket with the same on/off/emit interface as socket.io-client.
// It stands in for the server so the hosted demo works without a backend.
// Two simulated users (Aria, Dev) reply with typing indicators. Messages persist in localStorage.
const BOTS = ['Aria', 'Dev'];
const MSG_KEY = 'chatdemo.messages';
const ROOM_KEY = 'chatdemo.rooms';
const DEFAULT_ROOMS = ['general', 'tech', 'random'].map(n => ({ id: n, name: n }));

const REPLIES = {
  general: ['Welcome! Glad you stopped by.', 'Nice to see someone new here.', 'How is your day going?', 'Tell us what you are building.'],
  tech: ['Have you tried Socket.io rooms? They make this kind of chat simple.', 'I would debounce the typing event, so it does not fire on every key.', 'JWT in the handshake keeps the socket authenticated.', 'Which part are you working on right now?'],
  random: ['Coffee or tea?', 'Best snack for a long coding session?', 'That made me smile.', 'Ask me anything, I will answer slowly.'],
  other: ['Interesting point.', 'Tell me more.', 'I agree with that.', 'Good question, let me think.'],
};

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function createMockSocket(user) {
  const handlers = {};
  const timers = [];
  let room = null;
  let replyCount = 0;

  const fire = (ev, ...args) => (handlers[ev] || []).forEach(fn => fn(...args));
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const saved = r => read(MSG_KEY, {})[r] || [];

  function save(msg) {
    const all = read(MSG_KEY, {});
    all[msg.room] = [...(all[msg.room] || []), msg].slice(-200);
    write(MSG_KEY, all);
  }

  function deliver(msg) {
    save(msg);
    if (room === msg.room) fire('message:new', msg); // like the server, only the joined room hears it
  }

  function botReply(r, text) {
    const bot = BOTS[replyCount % BOTS.length];
    const pool = REPLIES[r] || REPLIES.other;
    const reply = /\b(hi|hello|hey)\b/i.test(text) ? `Hello ${user.username}!` : pool[replyCount % pool.length];
    replyCount += 1;
    later(() => room === r && fire('typing', { room: r, user: bot, isTyping: true }), 700);
    later(() => {
      if (room === r) fire('typing', { room: r, user: bot, isTyping: false });
      deliver({ id: id(), room: r, user: bot, text: reply, ts: Date.now() });
    }, 2200);
  }

  const socket = {
    connected: false,
    on(ev, fn) { (handlers[ev] = handlers[ev] || []).push(fn); return socket; },
    off(ev, fn) { handlers[ev] = (handlers[ev] || []).filter(f => f !== fn); return socket; },
    disconnect() { timers.forEach(clearTimeout); socket.connected = false; },
    emit(ev, payload, ack = () => {}) {
      if (ev === 'room:join') {
        room = payload;
        ack({ ok: true, history: saved(payload) });
      } else if (ev === 'message:send') {
        const text = String(payload.text || '').trim();
        if (!text || text.length > 500) return ack({ ok: false, error: 'Messages must be 1 to 500 characters.' });
        later(() => deliver({ id: id(), room: payload.room, user: user.username, text, ts: Date.now() }), 0);
        botReply(payload.room, text);
        ack({ ok: true });
      } else if (ev === 'room:create') {
        const rid = String(payload || '').trim().toLowerCase().replace(/\s+/g, '-');
        const rooms = read(ROOM_KEY, DEFAULT_ROOMS);
        if (!/^[a-z0-9-]{2,20}$/.test(rid)) return ack({ ok: false, error: 'Room name: 2 to 20 letters, numbers or dashes.' });
        if (rooms.some(r => r.id === rid)) return ack({ ok: false, error: 'That room already exists.' });
        const newRoom = { id: rid, name: rid };
        write(ROOM_KEY, [...rooms, newRoom]);
        later(() => fire('room:created', newRoom), 0);
        ack({ ok: true, room: newRoom });
      }
      // 'typing' events from the user are ignored: nobody else is really here
    },
  };

  // Seed a welcome message on first visit, then "connect"
  if (!saved('general').length) {
    save({ id: id(), room: 'general', user: 'Aria', text: 'Welcome to Gold Chat! Say hello and watch for the typing indicator.', ts: Date.now() - 60000 });
  }
  later(() => {
    socket.connected = true;
    fire('connect');
    fire('rooms:list', read(ROOM_KEY, DEFAULT_ROOMS));
    fire('presence', [...BOTS, user.username].sort());
  }, 150);

  return socket;
}
