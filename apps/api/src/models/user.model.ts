import type { PrismaClient, Prisma } from '@shopnova/db';
import type { Role } from '@shopnova/types';
import { BaseRepository } from './_base.model.js';

export interface FindUsersOptions {
  page?: number;
  limit?: number;
  search?: string;
  role?: Role;
  isVerified?: boolean;
  includeDeleted?: boolean;
}

export class UserModel extends BaseRepository {
  constructor(db: PrismaClient) { super(db); }

  async findById(id: string) {
    return this.db.user.findFirst({
      where: { id, deletedAt: null },
      include: {
        vendor: { select: { id: true, storeName: true, storeSlug: true, isApproved: true, totalEarnings: true } },
        customer: { select: { id: true, loyaltyPoints: true, loyaltyTier: true } },
        deliveryAgent: { select: { id: true, isAvailable: true, rating: true, totalDeliveries: true } },
      },
    });
  }

  async findByEmail(email: string) {
    return this.db.user.findUnique({ where: { email } });
  }

  async findMany(opts: FindUsersOptions = {}) {
    const { page = 1, limit = 20 } = opts;
    const { skip, take } = this.paginate(page, limit);

    const where: Prisma.UserWhereInput = {
      deletedAt: opts.includeDeleted ? undefined : null,
      ...(opts.role && { role: opts.role }),
      ...(opts.isVerified !== undefined && { isVerified: opts.isVerified }),
      ...(opts.search && {
        OR: [
          { name: { contains: opts.search, mode: 'insensitive' } },
          { email: { contains: opts.search, mode: 'insensitive' } },
        ],
      }),
    };

    const [users, total] = await Promise.all([
      this.db.user.findMany({ where, skip, take, orderBy: { createdAt: 'desc' } }),
      this.db.user.count({ where }),
    ]);

    return { users, meta: this.buildMeta(total, page, limit) };
  }

  async create(data: Prisma.UserCreateInput) {
    return this.db.user.create({ data });
  }

  async update(id: string, data: Prisma.UserUpdateInput) {
    return this.db.user.update({ where: { id }, data });
  }

  async softDelete(id: string) {
    return this.db.user.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async restore(id: string) {
    return this.db.user.update({ where: { id }, data: { deletedAt: null } });
  }

  async upsertByEmail(email: string, defaults: { name: string }) {
    return this.db.user.upsert({
      where: { email },
      update: {},
      create: { email, name: defaults.name, role: 'CUSTOMER' },
    });
  }
}
