import http from 'http';
import { createApp } from './app';
import { env } from '@config/env';
import { connectDatabase, disconnectDatabase } from '@config/database';
import { closeRedis, getRedisClient } from '@config/redis';
import { taskQueueService } from '@queues/task.queue';
import { initSocket, closeSocket } from '@socket/index';
import { logger } from '@utils/logger';

async function bootstrap(): Promise<void> {
  logger.info('Starting AI Task Platform backend...');

  await connectDatabase();
  getRedisClient();
  taskQueueService.getQueue();
  taskQueueService.getQueueEvents();

  const app = createApp();
  const server = http.createServer(app);

  initSocket(server);

  server.listen(env.PORT, () => {
    logger.info(
      {
        port: env.PORT,
        env: env.NODE_ENV,
        docs: `http://localhost:${env.PORT}/api/docs`,
      },
      'Server listening',
    );
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutdown signal received');

    server.close(async () => {
      try {
        await closeSocket();
        await taskQueueService.close();
        await closeRedis();
        await disconnectDatabase();
        logger.info('Graceful shutdown complete');
        process.exit(0);
      } catch (err) {
        logger.error({ err }, 'Error during shutdown');
        process.exit(1);
      }
    });

    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 30000).unref();
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    logger.error({ reason }, 'Unhandled rejection');
  });

  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'Uncaught exception');
    void shutdown('uncaughtException');
  });
}

bootstrap().catch((err) => {
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});
