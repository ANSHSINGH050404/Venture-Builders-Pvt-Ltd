import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '@config/env';
import { getRedisSubscriber, REDIS_CHANNELS } from '@config/redis';
import { logger } from '@utils/logger';
import { JwtPayload, TaskEventPayload } from '@/types';

let io: Server | null = null;

export function initSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    path: '/socket.io',
  });

  io.use((socket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string | undefined) ||
        (socket.handshake.headers.authorization?.replace('Bearer ', '') as string | undefined);

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
      socket.data.userId = payload.userId;
      socket.data.email = payload.email;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const userId = socket.data.userId as string;
    const room = `user:${userId}`;
    void socket.join(room);

    logger.info({ userId, socketId: socket.id }, 'Socket client connected');

    socket.on('disconnect', (reason) => {
      logger.info({ userId, socketId: socket.id, reason }, 'Socket client disconnected');
    });
  });

  void setupRedisSubscription();

  logger.info('Socket.io initialized');
  return io;
}

async function setupRedisSubscription(): Promise<void> {
  const subscriber = getRedisSubscriber();

  await subscriber.subscribe(REDIS_CHANNELS.TASK_EVENTS);

  subscriber.on('message', (channel, message) => {
    if (channel !== REDIS_CHANNELS.TASK_EVENTS) {
      return;
    }

    try {
      const event = JSON.parse(message) as TaskEventPayload;
      emitTaskEvent(event);
    } catch (err) {
      logger.error({ err, message }, 'Failed to parse task event from Redis');
    }
  });

  logger.info({ channel: REDIS_CHANNELS.TASK_EVENTS }, 'Subscribed to Redis task events');
}

export function emitTaskEvent(event: TaskEventPayload): void {
  if (!io) {
    logger.warn('Socket.io not initialized, cannot emit event');
    return;
  }

  const room = `user:${event.userId}`;
  io.to(room).emit(event.type, event);
  io.to(room).emit('task:updated', event);

  logger.debug({ event }, 'Emitted task event to socket room');
}

export function getIO(): Server {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
}

export async function closeSocket(): Promise<void> {
  if (io) {
    await new Promise<void>((resolve) => {
      io!.close(() => resolve());
    });
    io = null;
    logger.info('Socket.io closed');
  }
}
