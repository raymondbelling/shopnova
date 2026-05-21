import type { PrismaClient } from '@shopnova/db';
import type { Server } from 'socket.io';
import { OrderModel } from '../models/order.model.js';
import { NotFoundError, ConflictError, ForbiddenError } from '../lib/errors.js';
import { createNotification } from '../services/notification.service.js';
import { socketService } from '../services/socket.service.js';
import { stripeService } from '../services/stripe.service.js';
import { payfastService } from '../services/payfast.service.js';
import type { OrderStatus, PaymentMethod } from '@shopnova/types';

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING:    ['CONFIRMED', 'CANCELLED'],
  CONFIRMED:  ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED:    ['DELIVERED'],
  DELIVERED:  ['REFUNDED'],
  CANCELLED:  [],
  REFUNDED:   [],
};

export class OrderController {
  private orderModel: OrderModel;

  constructor(private readonly db: PrismaClient, private readonly io: Server) {
    this.orderModel = new OrderModel(db);
  }

  async checkout(customerId: string, userId: string, opts: {
    addressId: string;
    paymentMethod: PaymentMethod;
    customerNote?: string;
    appBaseUrl: string;
  }) {
    const cart = await this.db.cart.findUnique({
      where: { customerId },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true, name: true, price: true, stock: true, vendorId: true,
                isPublished: true, deletedAt: true, sku: true,
                images: { where: { isPrimary: true }, take: 1 },
              },
            },
            variant: { select: { id: true, priceModifier: true, stock: true } },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) throw new ConflictError('Cart is empty');

    const address = await this.db.address.findFirst({ where: { id: opts.addressId, customerId } });
    if (!address) throw new NotFoundError('Address');

    const settings = await this.db.siteSettings.findUnique({ where: { id: 'singleton' } });
    const deliveryFee = Number(settings?.defaultDeliveryFee ?? 60);

    // Group items by vendor
    const vendorGroups = cart.items.reduce<Record<string, typeof cart.items>>((acc, item) => {
      const vId = item.product.vendorId;
      if (!acc[vId]) acc[vId] = [];
      acc[vId]!.push(item);
      return acc;
    }, {});

    const orders: Array<{ id: string; orderNumber: string; total: number }> = [];

    await this.db.$transaction(async (tx) => {
      for (const [vendorId, items] of Object.entries(vendorGroups)) {
        // Atomic stock reservation
        for (const item of items) {
          const updated = await tx.$executeRaw`
            UPDATE products SET stock = stock - ${item.quantity}
            WHERE id = ${item.productId}::uuid AND stock >= ${item.quantity}
          `;
          if (updated === 0) throw new ConflictError(`Insufficient stock for "${item.product.name}"`);
        }

        const subtotal = items.reduce(
          (s, i) => s + (Number(i.product.price) + Number(i.variant?.priceModifier ?? 0)) * i.quantity,
          0,
        );
        const total = subtotal + deliveryFee;
        const orderNumber = await this.orderModel.generateOrderNumber();

        const addressSnapshot = {
          street: address.street, suburb: address.suburb, city: address.city,
          province: address.province, postalCode: address.postalCode, country: address.country,
        };

        const order = await tx.order.create({
          data: {
            orderNumber, customerId, vendorId,
            subtotal, deliveryFee, total,
            deliveryAddressSnapshot: addressSnapshot,
            paymentMethod: opts.paymentMethod,
            customerNote: opts.customerNote,
            status: 'PENDING',
            paymentStatus: 'UNPAID',
            items: {
              create: items.map(item => ({
                productId: item.productId,
                variantId: item.variantId,
                quantity: item.quantity,
                unitPrice: Number(item.product.price) + Number(item.variant?.priceModifier ?? 0),
                total: (Number(item.product.price) + Number(item.variant?.priceModifier ?? 0)) * item.quantity,
                productSnapshot: {
                  name: item.product.name,
                  price: Number(item.product.price),
                  sku: item.product.sku,
                  image: item.product.images[0]?.url ?? null,
                },
              })),
            },
            statusHistory: { create: { status: 'PENDING', changedById: userId } },
          },
        });

        orders.push({ id: order.id, orderNumber, total });

        const vendor = await tx.vendor.findUnique({ where: { id: vendorId }, select: { userId: true } });
        if (vendor) {
          await tx.notification.create({
            data: {
              userId: vendor.userId, type: 'ORDER_PLACED',
              title: 'New Order!',
              body: `Order ${orderNumber} — R${total.toFixed(2)}`,
              data: { orderId: order.id },
            },
          });
          socketService.emitToUser(this.io, vendor.userId, 'order:new', { orderId: order.id, orderNumber, total });
        }
      }

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    });

    const grandTotal = orders.reduce((s, o) => s + o.total, 0);

    if (opts.paymentMethod === 'STRIPE') {
      const pi = await stripeService.createPaymentIntent(grandTotal, {
        orderIds: orders.map(o => o.id).join(','),
      });
      return { orders, paymentIntent: { clientSecret: pi.client_secret } };
    } else {
      const user = await this.db.user.findUnique({
        where: { id: userId },
        select: { email: true, name: true },
      });
      const pf = payfastService.buildPaymentParams({
        orderIds: orders.map(o => o.id),
        totalZAR: grandTotal,
        customerEmail: user?.email ?? '',
        customerName: user?.name ?? '',
        returnUrl: `${opts.appBaseUrl}/checkout/success`,
        cancelUrl: `${opts.appBaseUrl}/cart`,
        notifyUrl: `${opts.appBaseUrl}/api/v1/payments/payfast/notify`,
      });
      return { orders, payfastParams: pf };
    }
  }

  async list(opts: {
    page?: number; limit?: number; status?: OrderStatus;
    customerId?: string; vendorId?: string;
  }) {
    return this.orderModel.findMany(opts);
  }

  async getById(orderId: string, userId: string, role: string, customerId?: string, vendorId?: string) {
    const order = await this.orderModel.findById(orderId);
    if (!order) throw new NotFoundError('Order');

    if (role === 'CUSTOMER' && order.customerId !== customerId) throw new ForbiddenError('Not your order');
    if (role === 'VENDOR' && order.vendorId !== vendorId) throw new ForbiddenError('Not your order');

    return order;
  }

  async updateStatus(orderId: string, newStatus: OrderStatus, changedById: string, role: string, vendorId?: string, note?: string) {
    const order = await this.orderModel.findById(orderId);
    if (!order) throw new NotFoundError('Order');
    if (role === 'VENDOR' && order.vendorId !== vendorId) throw new ForbiddenError('Not your order');

    const allowed = VALID_TRANSITIONS[order.status as OrderStatus];
    if (!allowed.includes(newStatus)) {
      throw new ConflictError(`Cannot transition from ${order.status} to ${newStatus}`);
    }

    await this.orderModel.updateStatus(orderId, newStatus, changedById, note);

    socketService.emitToUser(this.io, order.customer.user.id, 'order:status_changed', { orderId, status: newStatus });

    await createNotification(this.db, {
      userId: order.customer.user.id,
      type: `ORDER_${newStatus}` as Parameters<typeof createNotification>[1]['type'],
      title: `Order ${order.orderNumber} ${newStatus.toLowerCase()}`,
      body: note ?? `Your order status has been updated to ${newStatus}`,
      data: { orderId },
    });
  }

  async cancel(orderId: string, customerId: string) {
    const order = await this.orderModel.findById(orderId);
    if (!order) throw new NotFoundError('Order');
    if (order.customerId !== customerId) throw new ForbiddenError('Not your order');
    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw new ConflictError('Order can only be cancelled when PENDING or CONFIRMED');
    }
    await this.orderModel.updateStatus(orderId, 'CANCELLED', customerId);
  }

  async handleStripeWebhook(payload: Buffer, sig: string) {
    const event = stripeService.constructWebhookEvent(payload, sig);

    if (event.type === 'payment_intent.succeeded') {
      const pi = event.data.object as { id: string; metadata: Record<string, string> };
      const orderIds = pi.metadata['orderIds']?.split(',') ?? [];
      for (const orderId of orderIds) {
        await this.orderModel.updatePaymentStatus(orderId, { paymentStatus: 'PAID', stripePaymentIntentId: pi.id });
        const order = await this.orderModel.findById(orderId);
        if (order) {
          await createNotification(this.db, {
            userId: order.customer.user.id,
            type: 'ORDER_CONFIRMED',
            title: 'Payment received!',
            body: `Order ${order.orderNumber} is confirmed`,
            data: { orderId },
          });
        }
      }
    }

    if (event.type === 'payment_intent.payment_failed') {
      const pi = event.data.object as { metadata: Record<string, string> };
      const orderIds = pi.metadata['orderIds']?.split(',') ?? [];
      for (const orderId of orderIds) {
        await this.orderModel.updatePaymentStatus(orderId, { paymentStatus: 'FAILED' });
      }
    }
  }

  async handlePayfastItn(params: Record<string, string>) {
    const { payfastService: pf } = await import('../services/payfast.service.js');
    if (!pf.verifyItn(params)) return;

    const orderIds = params['m_payment_id']?.split(',') ?? [];
    for (const orderId of orderIds) {
      if (params['payment_status'] === 'COMPLETE') {
        await this.orderModel.updatePaymentStatus(orderId, {
          paymentStatus: 'PAID',
          payfastPaymentId: params['pf_payment_id'],
        });
        const order = await this.orderModel.findById(orderId);
        if (order) {
          await createNotification(this.db, {
            userId: order.customer.user.id,
            type: 'ORDER_CONFIRMED',
            title: 'Payment received!',
            body: `Order ${order.orderNumber} is confirmed`,
            data: { orderId },
          });
        }
      }
    }
  }
}
