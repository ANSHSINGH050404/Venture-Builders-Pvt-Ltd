import { FilterQuery, Types } from 'mongoose';
import { Task, ITask } from '@models/Task';
import { PaginatedResult, PaginationQuery, TaskStatus } from '@/types';

export class TaskRepository {
  async create(data: {
    title: string;
    inputText: string;
    operation: string;
    user: Types.ObjectId | string;
  }): Promise<ITask> {
    return Task.create({
      ...data,
      status: TaskStatus.PENDING,
      logs: [`[${new Date().toISOString()}] Task created`],
    });
  }

  async findById(id: string): Promise<ITask | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    return Task.findById(id).exec();
  }

  async findByIdAndUser(id: string, userId: string): Promise<ITask | null> {
    if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(userId)) {
      return null;
    }
    return Task.findOne({ _id: id, user: userId }).exec();
  }

  async findByUser(
    userId: string,
    query: PaginationQuery,
  ): Promise<PaginatedResult<ITask>> {
    const {
      page,
      limit,
      search,
      status,
      operation,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const filter: FilterQuery<ITask> = { user: userId };

    if (status) {
      filter.status = status;
    }

    if (operation) {
      filter.operation = operation;
    }

    if (search && search.trim()) {
      filter.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { inputText: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    const allowedSortFields = ['createdAt', 'updatedAt', 'title', 'status', 'operation'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const sortDirection = sortOrder === 'asc' ? 1 : -1;

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Task.find(filter)
        .sort({ [sortField]: sortDirection })
        .skip(skip)
        .limit(limit)
        .exec(),
      Task.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  async updateById(
    id: string,
    update: Partial<{
      status: TaskStatus;
      result: unknown;
      error: string | null;
      logs: string[];
      attempts: number;
    }>,
  ): Promise<ITask | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    return Task.findByIdAndUpdate(id, { $set: update }, { new: true }).exec();
  }

  async appendLog(id: string, log: string): Promise<ITask | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    return Task.findByIdAndUpdate(
      id,
      { $push: { logs: log } },
      { new: true },
    ).exec();
  }

  async deleteByIdAndUser(id: string, userId: string): Promise<ITask | null> {
    if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(userId)) {
      return null;
    }
    return Task.findOneAndDelete({ _id: id, user: userId }).exec();
  }

  async resetForRetry(id: string): Promise<ITask | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    const log = `[${new Date().toISOString()}] Task retry requested`;
    return Task.findByIdAndUpdate(
      id,
      {
        $set: {
          status: TaskStatus.PENDING,
          result: null,
          error: null,
        },
        $push: { logs: log },
        $inc: { attempts: 1 },
      },
      { new: true },
    ).exec();
  }
}

export const taskRepository = new TaskRepository();
