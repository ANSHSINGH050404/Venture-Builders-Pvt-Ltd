import { Response } from 'express';
import { StatusCodes } from 'http-status-codes';

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  message = 'Success',
  statusCode: number = StatusCodes.OK,
): Response {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  } satisfies ApiSuccessResponse<T>);
}

export function sendCreated<T>(res: Response, data: T, message = 'Created'): Response {
  return sendSuccess(res, data, message, StatusCodes.CREATED);
}

export function sendNoContent(res: Response): Response {
  return res.status(StatusCodes.NO_CONTENT).send();
}
