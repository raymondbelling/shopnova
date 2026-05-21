import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { CartController } from '../controllers/cart.controller.js';
import { requireRoles } from '../middleware/rbac.js';
import { ok } from '../lib/response.js';
import { NotFoundError } from '../lib/errors.js';

export async function cartRoutes(app: FastifyInstance) {
  const ctrl = new CartController(app.prisma);
  const pre = [app.authenticate, requireRoles('CUSTOMER')];

  function cid(request: { user: { customerId?: string } }) {
    if (!request.user.customerId) throw new NotFoundError('Customer profile');
    return request.user.customerId;
  }

  // GET /api/v1/cart
  app.get('/', { preHandler: pre }, async (request, reply) => {
    return reply.send(ok(await ctrl.getCart(cid(request))));
  });

  // GET /api/v1/cart/count
  app.get('/count', { preHandler: pre }, async (request, reply) => {
    const cart = await ctrl.getCart(cid(request));
    return reply.send(ok(cart.itemCount ?? 0));
  });

  // GET /api/v1/cart/validate
  app.get('/validate', { preHandler: pre }, async (request, reply) => {
    return reply.send(ok(await ctrl.validate(cid(request))));
  });

  // POST /api/v1/cart/items
  app.post('/items', { preHandler: pre }, async (request, reply) => {
    const { productId, variantId, quantity } = z.object({
      productId: z.string().uuid(),
      variantId: z.string().uuid().nullable().optional(),
      quantity: z.number().int().min(1).max(100),
    }).parse(request.body);
    const item = await ctrl.addItem(cid(request), productId, variantId ?? null, quantity);
    return reply.status(201).send(ok(item));
  });

  // PATCH /api/v1/cart/items/:id
  app.patch('/items/:id', { preHandler: pre }, async (request, reply) => {
    const { quantity } = z.object({ quantity: z.number().int().min(0) }).parse(request.body);
    const item = await ctrl.updateItem(
      cid(request),
      (request.params as Record<string, string>)['id']!,
      quantity,
    );
    return reply.send(ok(item));
  });

  // DELETE /api/v1/cart/items/:id
  app.delete('/items/:id', { preHandler: pre }, async (request, reply) => {
    await ctrl.removeItem(cid(request), (request.params as Record<string, string>)['id']!);
    return reply.send(ok({ message: 'Item removed' }));
  });

  // DELETE /api/v1/cart
  app.delete('/', { preHandler: pre }, async (request, reply) => {
    await ctrl.clear(cid(request));
    return reply.send(ok({ message: 'Cart cleared' }));
  });
}
