import type { PrismaClient, Prisma } from '@shopnova/db';
import { BaseRepository } from './_base.model.js';

export class ReviewModel extends BaseRepository {
  constructor(db: PrismaClient) { super(db); }

  async findByProduct(productId: string, opts: { page?: number; limit?: number; rating?: number } = {}) {
    const { page = 1, limit = 20 } = opts;
    const { skip, take } = this.paginate(page, limit);
    const where: Prisma.ReviewWhereInput = {
      productId,
      isPublished: true,
      ...(opts.rating && { rating: opts.rating }),
    };
    const [reviews, total] = await Promise.all([
      this.db.review.findMany({
        where, skip, take,
        include: { customer: { include: { user: { select: { name: true, avatarUrl: true } } } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.db.review.count({ where }),
    ]);
    return { reviews, meta: this.buildMeta(total, page, limit) };
  }

  async findByCustomer(customerId: string, opts: { page?: number; limit?: number } = {}) {
    const { page = 1, limit = 20 } = opts;
    const { skip, take } = this.paginate(page, limit);
    const [reviews, total] = await Promise.all([
      this.db.review.findMany({ where: { customerId }, skip, take, include: { product: { select: { name: true, slug: true, images: { where: { isPrimary: true }, take: 1 } } } }, orderBy: { createdAt: 'desc' } }),
      this.db.review.count({ where: { customerId } }),
    ]);
    return { reviews, meta: this.buildMeta(total, page, limit) };
  }

  async create(data: Prisma.ReviewCreateInput) {
    return this.db.review.create({ data });
  }

  async update(id: string, data: Prisma.ReviewUpdateInput) {
    return this.db.review.update({ where: { id }, data });
  }

  async updateVendorReply(id: string, reply: string) {
    return this.db.review.update({ where: { id }, data: { vendorReply: reply, vendorRepliedAt: new Date() } });
  }

  async publish(id: string) {
    return this.db.review.update({ where: { id }, data: { isPublished: true } });
  }

  async delete(id: string) {
    return this.db.review.delete({ where: { id } });
  }
}
