import type { PrismaClient, Prisma } from '@shopnova/db';
import type { DeliveryStatus } from '@shopnova/types';
import { BaseRepository } from './_base.model.js';

export class DeliveryModel extends BaseRepository {
  constructor(db: PrismaClient) { super(db); }

  async findById(id: string) {
    return this.db.delivery.findUnique({
      where: { id },
      include: {
        order: { select: { orderNumber: true, total: true, deliveryAddressSnapshot: true } },
        agent: { include: { user: { select: { name: true, phone: true } } } },
      },
    });
  }

  async findByOrderId(orderId: string) {
    return this.db.delivery.findUnique({
      where: { orderId },
      include: { agent: { include: { user: { select: { name: true } } } } },
    });
  }

  async findByAgentId(agentId: string, opts: { page?: number; limit?: number; status?: DeliveryStatus } = {}) {
    const { page = 1, limit = 20 } = opts;
    const { skip, take } = this.paginate(page, limit);
    const where: Prisma.DeliveryWhereInput = {
      agentId,
      ...(opts.status && { status: opts.status }),
    };
    const [deliveries, total] = await Promise.all([
      this.db.delivery.findMany({ where, skip, take, include: { order: { select: { orderNumber: true, deliveryAddressSnapshot: true } } }, orderBy: { createdAt: 'desc' } }),
      this.db.delivery.count({ where }),
    ]);
    return { deliveries, meta: this.buildMeta(total, page, limit) };
  }

  async create(data: Prisma.DeliveryCreateInput) {
    return this.db.delivery.create({ data });
  }

  async updateStatus(id: string, status: DeliveryStatus) {
    const now = new Date();
    const timestamps: Prisma.DeliveryUpdateInput = {
      status,
      ...(status === 'PICKED_UP' && { pickedUpAt: now }),
      ...(status === 'IN_TRANSIT' && { inTransitAt: now }),
      ...(status === 'DELIVERED' && { deliveredAt: now }),
      ...(status === 'FAILED' && { failedAt: now }),
    };
    return this.db.delivery.update({ where: { id }, data: timestamps });
  }

  async updateAgentLocation(agentId: string, lat: number, lng: number) {
    return this.db.deliveryAgent.update({
      where: { id: agentId },
      data: { currentLat: lat, currentLng: lng },
    });
  }

  async assignAgent(id: string, agentId: string) {
    return this.db.delivery.update({
      where: { id },
      data: { agentId, assignedAt: new Date(), status: 'ASSIGNED' },
    });
  }
}
