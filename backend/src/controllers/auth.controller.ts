import { Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authService } from '@services/auth.service';
import { asyncHandler } from '@utils/asyncHandler';
import { sendSuccess, sendCreated } from '@utils/response';
import { AuthenticatedRequest } from '@/types';

export class AuthController {
  register = asyncHandler(async (req, res: Response) => {
    const result = await authService.register(req.body);

    return sendCreated(
      res,
      {
        user: {
          id: result.user._id.toString(),
          name: result.user.name,
          email: result.user.email,
          createdAt: result.user.createdAt,
          updatedAt: result.user.updatedAt,
        },
        token: result.token,
      },
      'Registration successful',
    );
  });

  login = asyncHandler(async (req, res: Response) => {
    const result = await authService.login(req.body);

    return sendSuccess(
      res,
      {
        user: {
          id: result.user._id.toString(),
          name: result.user.name,
          email: result.user.email,
          createdAt: result.user.createdAt,
          updatedAt: result.user.updatedAt,
        },
        token: result.token,
      },
      'Login successful',
    );
  });

  me = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = await authService.getProfile(req.user!.id);

    return sendSuccess(
      res,
      {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      'Profile retrieved',
      StatusCodes.OK,
    );
  });
}

export const authController = new AuthController();
