import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { StatusCodes } from 'http-status-codes';
import { getRedisClient } from '@config/redis';
import { asyncHandler } from '@utils/asyncHandler';

export class HealthController {
  health = asyncHandler(async (_req: Request, res: Response) => {
    const mongoStatus = mongoose.connection.readyState === 1 ? 'up' : 'down';

    let redisStatus = 'down';
    try {
      const pong = await getRedisClient().ping();
      redisStatus = pong === 'PONG' ? 'up' : 'down';
    } catch {
      redisStatus = 'down';
    }

    const isHealthy = mongoStatus === 'up' && redisStatus === 'up';

    res.status(isHealthy ? StatusCodes.OK : StatusCodes.SERVICE_UNAVAILABLE).json({
      success: isHealthy,
      message: isHealthy ? 'Service healthy' : 'Service unhealthy',
      data: {
        status: isHealthy ? 'healthy' : 'unhealthy',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        checks: {
          mongodb: mongoStatus,
          redis: redisStatus,
        },
      },
    });
  });

  live = asyncHandler(async (_req: Request, res: Response) => {
    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Alive',
      data: { status: 'alive' },
    });
  });

  ready = asyncHandler(async (_req: Request, res: Response) => {
    const mongoReady = mongoose.connection.readyState === 1;
    let redisReady = false;

    try {
      redisReady = (await getRedisClient().ping()) === 'PONG';
    } catch {
      redisReady = false;
    }

    if (mongoReady && redisReady) {
      res.status(StatusCodes.OK).json({
        success: true,
        message: 'Ready',
        data: { status: 'ready' },
      });
      return;
    }

    res.status(StatusCodes.SERVICE_UNAVAILABLE).json({
      success: false,
      message: 'Not ready',
      data: { status: 'not_ready', mongo: mongoReady, redis: redisReady },
    });
  });
}

export const healthController = new HealthController();
