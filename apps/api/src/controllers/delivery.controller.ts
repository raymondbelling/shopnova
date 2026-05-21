import type { PrismaClient } from '@shopnova/db';
import type { Server } from 'socket.io';
import { DeliveryModel } from '../models/delivery.model.js';
import { OrderModel } from '../models/order.model.js';
import { NotFoundError, ForbiddenError, ConflictError } from '../lib/errors.js';
import { createNotification } from '../services/notification.service.js';
import { socketService } from '../services/socket.service.js';
import type { DeliveryStatus } from '@shopnova/types';

export class DeliveryController {
  private deliveryModel: DeliveryModel;
  private orderModel: OrderModel;

  constructor(private readonly db: PrismaClient, private readonly io: Server) {
    this.deliveryModel = new DeliveryModel(db);
    this.orderModel = new OrderModel(db);
  }

  async myDeliveries(agentId: string, opts: { page?: number; limit?: number; status?: DeliveryStatus }) {
    return this.deliveryModel.findByAgentId(agentId, opts);
  }

  async getById(deliveryId: string, agentId: string) {
    const delivery = await this.deliveryModel.findById(deliveryId);
    if (!delivery) throw new NotFoundError('Delivery');
    if (delivery.agentId !== agentId) throw new ForbiddenError('Not your delivery');
    return delivery;
  }

  async updateStatus(deliveryId: string, agentId: string, status: DeliveryStatus, proofImageUrl?: string, failReason?: string) {
    const delivery = await this.deliveryModel.findById(deliveryId);
    if (!delivery) throw new NotFoundError('Delivery');
    if (delivery.agentId !== agentId) throw new ForbiddenError('Not your delivery');

    const validTransitions: Record<DeliveryStatus, DeliveryStatus[]> = {
      ASSIGNED:   ['PICKED_UP'],
      PICKED_UP:  ['IN_TRANSIT'],
      IN_TRANSIT: ['DELIVERED', 'FAILED'],
      DELIVERED:  [],
      FAILED:     [],
    };

    if (!validTransitions[delivery.status as DeliveryStatus]?.includes(status)) {
      throw new ConflictError(`Cannot transition from ${delivery.status} to ${status}`);
    }

    const updateData: Parameters<DeliveryModel['updateStatus']>[1] = status;
    await this.deliveryModel.updateStatus(deliveryId, updateData);

    if (proofImageUrl || failReason) {
      await this.db.delivery.update({
        where: { id: deliveryId },
        data: { ...(proofImageUrl && { proofImageUrl }), ...(failReason && { failReason }) },
      });
    }

    const order = await this.orderModel.findById(delivery.orderId);
    if (order) {
      if (status === 'DELIVERED') {
        await this.orderModel.updateStatus(delivery.orderId, 'DELIVERED', agentId);
        socketService.emitToUser(this.io, order.customer.user.id, 'order:status_changed', {
          orderId: delivery.orderId, status: 'DELIVERED',
        });
        await createNotification(this.db, {
          userId: order.customer.user.id,
          type: 'ORDER_DELIVERED',
          title: 'Order delivered!',
          body: `Your order ${order.orderNumber} has been delivered`,
          data: { orderId: delivery.orderId },
        });
      }

      socketService.emitToUser(this.io, order.customer.user.id, 'delivery:status_changed', {
        deliveryId, orderId: delivery.orderId, status,
      });
    }

    return this.deliveryModel.findById(deliveryId);
  }

  async updateLocation(agentId: string, lat: number, lng: number, orderId?: string) {
    await this.deliveryModel.updateAgentLocation(agentId, lat, lng);

    if (orderId) {
      const order = await this.orderModel.findById(orderId);
      if (order) {
        socketService.emitDeliveryLocation(this.io, order.customer.user.id, lat, lng, orderId);
      }
    }
  }

  async getAvailableOrders() {
    return this.db.order.findMany({
      where: { status: 'CONFIRMED', delivery: null, deletedAt: null },
      include: {
        vendor: { select: { storeName: true } },
        customer: { select: { user: { select: { name: true } } } },
        items: { take: 3, select: { quantity: true, productSnapshot: true } },
      },
      orderBy: { createdAt: 'asc' },
      take: 30,
    });
  }

  async selfAssign(orderId: string, agentId: string) {
    const order = await this.orderModel.findById(orderId);
    if (!order) throw new NotFoundError('Order');
    if (order.status !== 'CONFIRMED') throw new ConflictError('Order is not available for pickup');
    const existing = await this.deliveryModel.findByOrderId(orderId);
    if (existing) throw new ConflictError('Order already has a delivery assignment');

    const agent = await this.db.deliveryAgent.findFirst({ where: { id: agentId, deletedAt: null } });
    if (!agent) throw new NotFoundError('Delivery agent profile');

    const delivery = await this.deliveryModel.create({
      order: { connect: { id: orderId } },
      agent: { connect: { id: agentId } },
      status: 'ASSIGNED',
      assignedAt: new Date(),
    });

    await this.orderModel.updateStatus(orderId, 'PROCESSING', agentId);
    socketService.emitToUser(this.io, order.customer.user.id, 'order:status_changed', {
      orderId, status: 'PROCESSING',
    });
    await createNotification(this.db, {
      userId: agent.userId,
      type: 'NEW_DELIVERY',
      title: 'Delivery assigned',
      body: `You have accepted order ${order.orderNumber}`,
      data: { orderId, deliveryId: delivery.id },
    });
    return delivery;
  }

  async assignAgent(orderId: string, agentId: string, vendorId: string | null) {
    const order = await this.orderModel.findById(orderId);
    if (!order) throw new NotFoundError('Order');
    if (vendorId && order.vendorId !== vendorId) throw new ForbiddenError('Not your order');
    if (!['CONFIRMED', 'PROCESSING'].includes(order.status)) {
      throw new ConflictError('Order must be CONFIRMED or PROCESSING to assign a delivery agent');
    }

    const agent = await this.db.deliveryAgent.findFirst({ where: { id: agentId, deletedAt: null } });
    if (!agent) throw new NotFoundError('Delivery agent');

    const existing = await this.deliveryModel.findByOrderId(orderId);
    let delivery;
    if (existing) {
      delivery = await this.deliveryModel.assignAgent(existing.id, agentId);
    } else {
      delivery = await this.deliveryModel.create({
        order: { connect: { id: orderId } },
        agent: { connect: { id: agentId } },
        status: 'ASSIGNED',
        assignedAt: new Date(),
      });
    }

    await createNotification(this.db, {
      userId: agent.userId,
      type: 'NEW_DELIVERY',
      title: 'New delivery assigned',
      body: `Order ${order.orderNumber} has been assigned to you`,
      data: { orderId, deliveryId: delivery.id },
    });

    socketService.emitToUser(this.io, agent.userId, 'delivery:assigned', {
      deliveryId: delivery.id, orderId, orderNumber: order.orderNumber,
    });

    return delivery;
  }
}
