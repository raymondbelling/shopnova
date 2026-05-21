import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { DeliveryController } from '../controllers/delivery.controller.js';
import { requireRoles } from '../middleware/rbac.js';
import { ok, paginated } from '../lib/response.js';
import { NotFoundError } from '../lib/errors.js';
import type { DeliveryStatus } from '@shopnova/types';

export async function deliveryRoutes(app: FastifyInstance) {
  const ctrl = new DeliveryController(app.prisma, app.io);
  const pre = [app.authenticate, requireRoles('DELIVERY')];

  function agentId(request: { user: { deliveryAgentId?: string } }) {
    if (!request.user.deliveryAgentId) throw new NotFoundError('Delivery agent profile');
    return request.user.deliveryAgentId;
  }

  // GET /api/v1/deliveries/available — orders ready for pickup
  app.get('/available', { preHandler: pre }, async (request, reply) => {
    const orders = await ctrl.getAvailableOrders();
    return reply.send(ok(orders));
  });

  // POST /api/v1/deliveries/accept — agent self-assigns an order
  app.post('/accept', { preHandler: pre }, async (request, reply) => {
    const { orderId } = z.object({ orderId: z.string().uuid() }).parse(request.body);
    const delivery = await ctrl.selfAssign(orderId, agentId(request));
    return reply.status(201).send(ok(delivery));
  });

  // GET /api/v1/deliveries/my-deliveries
  app.get('/my-deliveries', { preHandler: pre }, async (request, reply) => {
    const q = request.query as Record<string, string>;
    const result = await ctrl.myDeliveries(agentId(request), {
      page: Number(q['page'] ?? 1),
      limit: Number(q['limit'] ?? 20),
      status: q['status'] as DeliveryStatus | undefined,
    });
    return reply.send(paginated(result.deliveries, result.meta));
  });

  // GET /api/v1/deliveries/:id
  app.get('/:id', { preHandler: pre }, async (request, reply) => {
    const delivery = await ctrl.getById(
      (request.params as Record<string, string>)['id']!,
      agentId(request),
    );
    return reply.send(ok(delivery));
  });

  // PATCH /api/v1/deliveries/:id/status
  app.patch('/:id/status', { preHandler: pre }, async (request, reply) => {
    const { status, proofImageUrl, failReason } = z.object({
      status: z.enum(['PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'FAILED']),
      proofImageUrl: z.string().url().optional(),
      failReason: z.string().max(500).optional(),
    }).parse(request.body);
    const delivery = await ctrl.updateStatus(
      (request.params as Record<string, string>)['id']!,
      agentId(request),
      status as DeliveryStatus,
      proofImageUrl,
      failReason,
    );
    return reply.send(ok(delivery));
  });

  // PATCH /api/v1/deliveries/:id/location — GPS update → Socket.io emit
  app.patch('/:id/location', { preHandler: pre }, async (request, reply) => {
    const { lat, lng, orderId } = z.object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
      orderId: z.string().uuid().optional(),
    }).parse(request.body);
    await ctrl.updateLocation(agentId(request), lat, lng, orderId);
    return reply.send(ok({ message: 'Location updated' }));
  });
}
