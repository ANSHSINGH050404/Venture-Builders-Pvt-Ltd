import { io, Socket } from 'socket.io-client';
import { env } from '@/lib/env';
import { getToken } from '@/lib/api';
import type { TaskEventPayload } from '@/types';

let socket: Socket | null = null;

export function getSocket(): Socket | null {
  return socket;
}

export function connectSocket(): Socket {
  if (socket?.connected) {
    return socket;
  }

  const token = getToken();
  if (!token) {
    throw new Error('Cannot connect socket without auth token');
  }

  if (socket) {
    socket.auth = { token };
    socket.connect();
    return socket;
  }

  socket = io(env.socketUrl, {
    path: '/socket.io',
    auth: { token },
    autoConnect: true,
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });

  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export type TaskEventHandler = (event: TaskEventPayload) => void;

export function subscribeTaskEvents(handler: TaskEventHandler): () => void {
  const s = connectSocket();

  const events = ['task:started', 'task:completed', 'task:failed', 'task:updated'] as const;

  events.forEach((event) => {
    s.on(event, handler);
  });

  return () => {
    events.forEach((event) => {
      s.off(event, handler);
    });
  };
}
