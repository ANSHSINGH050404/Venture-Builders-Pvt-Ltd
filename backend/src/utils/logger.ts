import pino from 'pino';
import { env } from '@config/env';

export const logger = pino({
  level: env.LOG_LEVEL,
  transport:
    env.NODE_ENV === 'development'
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
          },
        }
      : undefined,
  base: {
    service: 'ai-task-backend',
  },
  redact: {
    paths: ['req.headers.authorization', 'password', 'body.password'],
    remove: true,
  },
});
