import { io } from 'socket.io-client';
import { DEMO } from './api.js';
import { createMockSocket } from './mock/mockSocket.js';

// One place that opens the connection. The token proves who the user is.
export function connect(session) {
  if (DEMO) return createMockSocket(session.user);
  return io(import.meta.env.VITE_API_URL || undefined, { auth: { token: session.token } });
}
