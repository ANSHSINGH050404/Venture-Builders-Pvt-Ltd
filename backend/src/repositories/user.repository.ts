import { User, IUser } from '@models/User';
import { Types } from 'mongoose';

export class UserRepository {
  async create(data: { name: string; email: string; password: string }): Promise<IUser> {
    const user = await User.create(data);
    return user;
  }

  async findByEmail(email: string, includePassword = false): Promise<IUser | null> {
    const query = User.findOne({ email: email.toLowerCase() });
    if (includePassword) {
      query.select('+password');
    }
    return query.exec();
  }

  async findById(id: string | Types.ObjectId): Promise<IUser | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    return User.findById(id).exec();
  }

  async existsByEmail(email: string): Promise<boolean> {
    const count = await User.countDocuments({ email: email.toLowerCase() });
    return count > 0;
  }
}

export const userRepository = new UserRepository();
