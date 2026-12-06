import { verifyToken } from './auth.js';
import * as store from './store.js';

const MAX_LENGTH = 500;
const ROOM_NAME = /^[a-z0-9-]{2,20}$/;

export function setupSockets(io) {
  // Reject the connection unless it carries a valid login token
  io.use((socket, next) => {
    try {
      const payload = verifyToken(socket.handshake.auth?.token);
      socket.data.user = { id: payload.sub, username: payload.username };
      next();
    } catch {
      next(new Error('AUTH'));
    }
  });

  const online = new Map(); // username -> number of open tabs
  const broadcastPresence = () => io.emit('presence', [...online.keys()].sort());

  io.on('connection', socket => {
    const { username } = socket.data.user;
    online.set(username, (online.get(username) || 0) + 1);
    broadcastPresence();
    socket.emit('rooms:list', store.getRooms());

    // Join one room at a time and receive its saved history
    socket.on('room:join', (roomId, ack = () => {}) => {
      if (typeof roomId !== 'string' || !store.roomExists(roomId)) {
        return ack({ ok: false, error: 'Room not found.' });
      }
      for (const r of socket.rooms) {
        if (r !== socket.id) {
          socket.leave(r);
          socket.to(r).emit('typing', { room: r, user: username, isTyping: false });
        }
      }
      socket.join(roomId);
      ack({ ok: true, history: store.getMessages(roomId) });
    });

    socket.on('message:send', (data, ack = () => {}) => {
      const room = data?.room;
      const text = typeof data?.text === 'string' ? data.text.trim() : '';
      if (!socket.rooms.has(room)) return ack({ ok: false, error: 'Join the room first.' });
      if (!text || text.length > MAX_LENGTH) {
        return ack({ ok: false, error: `Messages must be 1 to ${MAX_LENGTH} characters.` });
      }
      const msg = store.addMessage(room, username, text);
      io.to(room).emit('message:new', msg); // everyone in the room, including the sender
      ack({ ok: true });
    });

    // Typing indicator: tell everyone else in the room
    socket.on('typing', ({ room, isTyping } = {}) => {
      if (socket.rooms.has(room)) {
        socket.to(room).emit('typing', { room, user: username, isTyping: Boolean(isTyping) });
      }
    });

    socket.on('room:create', (name, ack = () => {}) => {
      const id = String(name || '').trim().toLowerCase().replace(/\s+/g, '-');
      if (!ROOM_NAME.test(id)) {
        return ack({ ok: false, error: 'Room name: 2 to 20 letters, numbers or dashes.' });
      }
      if (store.roomExists(id)) return ack({ ok: false, error: 'That room already exists.' });
      const room = store.createRoom(id);
      io.emit('room:created', room);
      ack({ ok: true, room });
    });

    socket.on('disconnecting', () => {
      for (const r of socket.rooms) {
        if (r !== socket.id) socket.to(r).emit('typing', { room: r, user: username, isTyping: false });
      }
    });

    socket.on('disconnect', () => {
      const left = (online.get(username) || 1) - 1;
      if (left <= 0) online.delete(username); else online.set(username, left);
      broadcastPresence();
    });
  });
}
