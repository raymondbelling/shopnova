import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { ReviewController } from '../controllers/review.controller.js';
import { requireRoles } from '../middleware/rbac.js';
import { ok, paginated } from '../lib/response.js';
import { NotFoundError } from '../lib/errors.js';

const createSchema = z.object({
  productId: z.string().uuid(),
  orderId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(200).optional(),
  body: z.string().max(2000).optional(),
  images: z.array(z.string().url()).max(5).optional(),
});

const updateSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  title: z.string().max(200).optional(),
  body: z.string().max(2000).optional(),
  images: z.array(z.string().url()).max(5).optional(),
});

export async function reviewRoutes(app: FastifyInstance) {
  const ctrl = new ReviewController(app.prisma);

  // GET /api/v1/reviews?productId=xxx  [Public]
  app.get('/', async (request, reply) => {
    const q = request.query as Record<string, string>;
    if (!q['productId']) throw new NotFoundError('productId query param required');
    const result = await ctrl.listByProduct(q['productId'], {
      page: Number(q['page'] ?? 1),
      limit: Number(q['limit'] ?? 20),
      rating: q['rating'] ? Number(q['rating']) : undefined,
    });
    return reply.send(paginated(result.reviews, result.meta));
  });

  // GET /api/v1/reviews/my  [CUSTOMER]
  app.get('/my', { preHandler: [app.authenticate, requireRoles('CUSTOMER')] }, async (request, reply) => {
    const q = request.query as Record<string, string>;
    const customer = await app.prisma.customer.findUnique({ where: { userId: request.user.id } });
    if (!customer) throw new NotFoundError('Customer profile');
    const result = await ctrl.myReviews(customer.id, {
      page: Number(q['page'] ?? 1),
      limit: Number(q['limit'] ?? 20),
    });
    return reply.send(paginated(result.reviews, result.meta));
  });

  // POST /api/v1/reviews  [CUSTOMER]
  app.post('/', { preHandler: [app.authenticate, requireRoles('CUSTOMER')] }, async (request, reply) => {
    const input = createSchema.parse(request.body);
    const customer = await app.prisma.customer.findUnique({ where: { userId: request.user.id } });
    if (!customer) throw new NotFoundError('Customer profile');
    const review = await ctrl.create(customer.id, input, request);
    return reply.status(201).send(ok(review));
  });

  // PATCH /api/v1/reviews/:id  [CUSTOMER owner]
  app.patch('/:id', { preHandler: [app.authenticate, requireRoles('CUSTOMER')] }, async (request, reply) => {
    const input = updateSchema.parse(request.body);
    const customer = await app.prisma.customer.findUnique({ where: { userId: request.user.id } });
    if (!customer) throw new NotFoundError('Customer profile');
    const review = await ctrl.update((request.params as Record<string, string>)['id']!, customer.id, input);
    return reply.send(ok(review));
  });

  // POST /api/v1/reviews/:id/reply  [VENDOR]
  app.post('/:id/reply', { preHandler: [app.authenticate, requireRoles('VENDOR')] }, async (request, reply) => {
    const { reply: replyText } = z.object({ reply: z.string().min(1).max(1000) }).parse(request.body);
    if (!request.user.vendorId) throw new NotFoundError('Vendor store');
    const review = await ctrl.vendorReply((request.params as Record<string, string>)['id']!, request.user.vendorId, replyText);
    return reply.send(ok(review));
  });

  // POST /api/v1/reviews/:id/helpful  [Authenticated]
  app.post('/:id/helpful', { preHandler: [app.authenticate] }, async (request, reply) => {
    const review = await ctrl.markHelpful((request.params as Record<string, string>)['id']!);
    return reply.send(ok(review));
  });

  // DELETE /api/v1/reviews/:id  [CUSTOMER owner or SUPER_ADMIN]
  app.delete('/:id', { preHandler: [app.authenticate] }, async (request, reply) => {
    const isAdmin = request.user.role === 'SUPER_ADMIN';
    await ctrl.delete((request.params as Record<string, string>)['id']!, request.user.id, isAdmin);
    return reply.send(ok({ message: 'Review deleted' }));
  });
}
