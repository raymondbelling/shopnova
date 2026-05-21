import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { CategoryController } from '../controllers/category.controller.js';
import { requireRoles } from '../middleware/rbac.js';
import { ok } from '../lib/response.js';

const createSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  description: z.string().max(500).optional(),
  imageUrl: z.string().url().optional(),
  parentId: z.string().uuid().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

const updateSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional(),
  imageUrl: z.string().url().optional(),
  sortOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export async function categoryRoutes(app: FastifyInstance) {
  const ctrl = new CategoryController(app.prisma, app.redis);

  app.get('/', async (_, reply) => {
    return reply.send(ok(await ctrl.getTree()));
  });

  app.get('/:slug', async (request, reply) => {
    const cat = await ctrl.getBySlug((request.params as Record<string, string>)['slug']!);
    return reply.send(ok(cat));
  });

  app.post('/', { preHandler: [app.authenticate, requireRoles('SUPER_ADMIN')] }, async (request, reply) => {
    const data = createSchema.parse(request.body);
    const cat = await ctrl.create(data);
    return reply.status(201).send(ok(cat));
  });

  app.patch('/:id', { preHandler: [app.authenticate, requireRoles('SUPER_ADMIN')] }, async (request, reply) => {
    const data = updateSchema.parse(request.body);
    const cat = await ctrl.update((request.params as Record<string, string>)['id']!, data);
    return reply.send(ok(cat));
  });

  app.delete('/:id', { preHandler: [app.authenticate, requireRoles('SUPER_ADMIN')] }, async (request, reply) => {
    await ctrl.delete((request.params as Record<string, string>)['id']!);
    return reply.send(ok({ message: 'Category deleted' }));
  });
}
