import type { PrismaClient, Prisma } from '@shopnova/db';
import type { Role, OrderStatus } from '@shopnova/types';
import { BaseRepository } from './_base.model.js';

export class OrderModel extends BaseRepository {
  constructor(db: PrismaClient) { super(db); }

  async findById(id: string) {
    return this.db.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, slug: true, images: { where: { isPrimary: true }, take: 1 } } },
            variant: true,
          },
        },
        delivery: { include: { agent: { include: { user: { select: { name: true, phone: true } } } } } },
        statusHistory: { include: { changedBy: { select: { name: true, role: true } } }, orderBy: { createdAt: 'asc' } },
        customer: { include: { user: { select: { name: true, email: true } } } },
        vendor: { select: { storeName: true, storeSlug: true } },
      },
    });
  }

  async findMany(opts: {
    page?: number; limit?: number; status?: OrderStatus;
    customerId?: string; vendorId?: string; agentId?: string;
    role?: Role; from?: Date; to?: Date;
  } = {}) {
    const { page = 1, limit = 20 } = opts;
    const { skip, take } = this.paginate(page, limit);

    const where: Prisma.OrderWhereInput = {
      ...(opts.customerId && { customerId: opts.customerId }),
      ...(opts.vendorId && { vendorId: opts.vendorId }),
      ...(opts.agentId && { delivery: { agentId: opts.agentId } }),
      ...(opts.status && { status: opts.status }),
      ...(opts.from && { createdAt: { gte: opts.from } }),
      ...(opts.to && { createdAt: { lte: opts.to } }),
    };

    const [orders, total] = await Promise.all([
      this.db.order.findMany({
        where, skip, take,
        include: {
          items: { take: 3, include: { product: { select: { name: true, images: { where: { isPrimary: true }, take: 1 } } } } },
          delivery: { select: { status: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.db.order.count({ where }),
    ]);

    return { orders, meta: this.buildMeta(total, page, limit) };
  }

  async generateOrderNumber() {
    const year = new Date().getFullYear();
    const result = await this.db.$queryRaw<[{ nextval: bigint }]>`SELECT nextval('order_number_seq')`;
    const seq = result[0]?.nextval ?? BigInt(1);
    return `SN-${year}-${String(seq).padStart(6, '0')}`;
  }

  async create(data: Prisma.OrderCreateInput) {
    return this.db.order.create({ data });
  }

  async updateStatus(id: string, status: OrderStatus, changedById: string, note?: string) {
    return this.db.$transaction([
      this.db.order.update({ where: { id }, data: { status } }),
      this.db.orderStatusHistory.create({ data: { orderId: id, status, changedById, note } }),
    ]);
  }

  async updatePaymentStatus(id: string, data: Prisma.OrderUpdateInput) {
    return this.db.order.update({ where: { id }, data });
  }
}
