import type { PrismaClient, Prisma } from '@shopnova/db';
import { BaseRepository } from './_base.model.js';

export class VendorModel extends BaseRepository {
  constructor(db: PrismaClient) { super(db); }

  async findById(id: string) {
    return this.db.vendor.findFirst({
      where: { id, deletedAt: null },
      include: { user: { select: { id: true, email: true, name: true } } },
    });
  }

  async findByUserId(userId: string) {
    return this.db.vendor.findFirst({ where: { userId, deletedAt: null } });
  }

  async findBySlug(slug: string) {
    return this.db.vendor.findFirst({ where: { storeSlug: slug, isApproved: true, deletedAt: null } });
  }

  async findMany(opts: { page?: number; limit?: number; isApproved?: boolean; search?: string; includeDeleted?: boolean } = {}) {
    const { page = 1, limit = 20 } = opts;
    const { skip, take } = this.paginate(page, limit);
    const where: Prisma.VendorWhereInput = {
      deletedAt: opts.includeDeleted ? undefined : null,
      ...(opts.isApproved !== undefined && { isApproved: opts.isApproved }),
      ...(opts.search && { storeName: { contains: opts.search, mode: 'insensitive' } }),
    };
    const [vendors, total] = await Promise.all([
      this.db.vendor.findMany({ where, skip, take, include: { user: { select: { email: true, name: true } } }, orderBy: { createdAt: 'desc' } }),
      this.db.vendor.count({ where }),
    ]);
    return { vendors, meta: this.buildMeta(total, page, limit) };
  }

  async create(data: { userId: string; storeName: string; storeSlug: string; description?: string }) {
    return this.db.vendor.create({ data });
  }

  async update(id: string, data: Prisma.VendorUpdateInput) {
    return this.db.vendor.update({ where: { id }, data });
  }

  async approve(id: string, approvedById: string) {
    return this.db.vendor.update({
      where: { id },
      data: { isApproved: true, approvedAt: new Date(), approvedById },
    });
  }

  async suspend(id: string, reason: string) {
    return this.db.vendor.update({
      where: { id },
      data: { suspendedAt: new Date(), suspendReason: reason, deletedAt: new Date() },
    });
  }

  async slugExists(slug: string) {
    const count = await this.db.vendor.count({ where: { storeSlug: slug } });
    return count > 0;
  }
}
