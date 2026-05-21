import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { OrderController } from '../controllers/order.controller.js';
import { DeliveryController } from '../controllers/delivery.controller.js';
import { requireRoles } from '../middleware/rbac.js';
import { ok, paginated } from '../lib/response.js';
import { ForbiddenError, NotFoundError } from '../lib/errors.js';
import type { OrderStatus } from '@shopnova/types';

const checkoutSchema = z.object({
  addressId: z.string().uuid(),
  paymentMethod: z.enum(['STRIPE', 'PAYFAST']),
  customerNote: z.string().max(500).optional(),
  appBaseUrl: z.string().url().optional(),
});

export async function orderRoutes(app: FastifyInstance) {
  const ctrl = new OrderController(app.prisma, app.io);
  const deliveryCtrl = new DeliveryController(app.prisma, app.io);

  // POST /api/v1/orders — checkout
  app.post('/', { preHandler: [app.authenticate, requireRoles('CUSTOMER')] }, async (request, reply) => {
    if (!request.user.customerId) throw new NotFoundError('Customer profile');
    const body = checkoutSchema.parse(request.body);
    const result = await ctrl.checkout(request.user.customerId, request.user.id, {
      addressId: body.addressId,
      paymentMethod: body.paymentMethod,
      customerNote: body.customerNote,
      appBaseUrl: body.appBaseUrl ?? 'http://localhost:3000',
    });
    return reply.status(201).send(ok(result));
  });

  // GET /api/v1/orders
  app.get('/', { preHandler: [app.authenticate] }, async (request, reply) => {
    const q = request.query as Record<string, string>;
    const role = request.user.role;
    const base = {
      page: Number(q['page'] ?? 1),
      limit: Number(q['limit'] ?? 20),
      status: q['status'] as OrderStatus | undefined,
    };
    const opts =
      role === 'CUSTOMER' ? { ...base, customerId: request.user.customerId } :
      role === 'VENDOR'   ? { ...base, vendorId: request.user.vendorId } :
      base;
    const _r = await ctrl.list(opts);
    return reply.send(paginated(_r.orders, _r.meta));
  });

  // GET /api/v1/orders/:id
  app.get('/:id', { preHandler: [app.authenticate] }, async (request, reply) => {
    const order = await ctrl.getById(
      (request.params as Record<string, string>)['id']!,
      request.user.id,
      request.user.role,
      request.user.customerId,
      request.user.vendorId,
    );
    return reply.send(ok(order));
  });

  // PATCH /api/v1/orders/:id/status — VENDOR or SUPER_ADMIN
  app.patch('/:id/status', { preHandler: [app.authenticate] }, async (request, reply) => {
    const role = request.user.role;
    if (role !== 'VENDOR' && role !== 'SUPER_ADMIN') throw new ForbiddenError('Insufficient permissions');
    const { status, note } = z.object({
      status: z.enum(['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED']),
      note: z.string().max(500).optional(),
    }).parse(request.body);
    await ctrl.updateStatus(
      (request.params as Record<string, string>)['id']!,
      status as OrderStatus,
      request.user.id,
      role,
      request.user.vendorId,
      note,
    );
    return reply.send(ok({ message: 'Status updated' }));
  });

  // POST /api/v1/orders/:id/cancel — CUSTOMER
  app.post('/:id/cancel', { preHandler: [app.authenticate, requireRoles('CUSTOMER')] }, async (request, reply) => {
    if (!request.user.customerId) throw new NotFoundError('Customer profile');
    await ctrl.cancel((request.params as Record<string, string>)['id']!, request.user.customerId);
    return reply.send(ok({ message: 'Order cancelled' }));
  });

  // POST /api/v1/orders/:orderId/assign-delivery — VENDOR or SUPER_ADMIN
  app.post('/:orderId/assign-delivery', { preHandler: [app.authenticate] }, async (request, reply) => {
    const role = request.user.role;
    if (role !== 'VENDOR' && role !== 'SUPER_ADMIN') throw new ForbiddenError('Insufficient permissions');
    const { agentId } = z.object({ agentId: z.string().uuid() }).parse(request.body);
    const delivery = await deliveryCtrl.assignAgent(
      (request.params as Record<string, string>)['orderId']!,
      agentId,
      role === 'SUPER_ADMIN' ? null : (request.user.vendorId ?? null),
    );
    return reply.status(201).send(ok(delivery));
  });
}
