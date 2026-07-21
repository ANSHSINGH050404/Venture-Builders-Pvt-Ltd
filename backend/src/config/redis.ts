import Redis from 'ioredis';
import { env } from '@config/env';
import { logger } from '@utils/logger';

let redisClient: Redis | null = null;
let redisSubscriber: Redis | null = null;

function createRedisConnection(label: string): Redis {
  const options = {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    password: env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: null as null,
    enableReadyCheck: true,
    retryStrategy(times: number) {
      const delay = Math.min(times * 200, 5000);
      logger.warn({ times, delay, label }, 'Redis reconnecting');
      return delay;
    },
  };

  const client = new Redis(options);

  client.on('connect', () => logger.info({ label }, 'Redis connecting'));
  client.on('ready', () => logger.info({ label }, 'Redis ready'));
  client.on('error', (err) => logger.error({ err, label }, 'Redis error'));
  client.on('close', () => logger.warn({ label }, 'Redis connection closed'));

  return client;
}

export function getRedisClient(): Redis {
  if (!redisClient) {
    redisClient = createRedisConnection('client');
  }
  return redisClient;
}

export function getRedisSubscriber(): Redis {
  if (!redisSubscriber) {
    redisSubscriber = createRedisConnection('subscriber');
  }
  return redisSubscriber;
}

export async function closeRedis(): Promise<void> {
  const closes: Promise<'OK'>[] = [];
  if (redisClient) {
    closes.push(redisClient.quit());
    redisClient = null;
  }
  if (redisSubscriber) {
    closes.push(redisSubscriber.quit());
    redisSubscriber = null;
  }
  await Promise.all(closes);
  logger.info('Redis connections closed');
}

export const REDIS_CHANNELS = {
  TASK_EVENTS: 'task:events',
} as const;
