import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '@config/env';
import { userRepository } from '@repositories/user.repository';
import { ApiError } from '@utils/ApiError';
import { logger } from '@utils/logger';
import { JwtPayload } from '@/types';
import { LoginInput, RegisterInput } from '@validators/auth.validator';
import { IUser } from '@models/User';

export class AuthService {
  async register(input: RegisterInput): Promise<{ user: IUser; token: string }> {
    const exists = await userRepository.existsByEmail(input.email);
    if (exists) {
      throw ApiError.conflict('Email is already registered');
    }

    const hashedPassword = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS);

    const user = await userRepository.create({
      name: input.name,
      email: input.email,
      password: hashedPassword,
    });

    const token = this.generateToken(user);

    logger.info({ userId: user._id.toString() }, 'User registered');

    return { user, token };
  }

  async login(input: LoginInput): Promise<{ user: IUser; token: string }> {
    const user = await userRepository.findByEmail(input.email, true);

    if (!user) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(input.password, user.password);

    if (!isMatch) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    const token = this.generateToken(user);

    logger.info({ userId: user._id.toString() }, 'User logged in');

    // Remove password before returning
    user.password = undefined as unknown as string;

    return { user, token };
  }

  async getProfile(userId: string): Promise<IUser> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw ApiError.notFound('User not found');
    }
    return user;
  }

  private generateToken(user: IUser): string {
    const payload: JwtPayload = {
      userId: user._id.toString(),
      email: user.email,
    };

    return jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    });
  }
}

export const authService = new AuthService();
