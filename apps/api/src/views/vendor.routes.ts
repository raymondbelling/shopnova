import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { VendorController } from '../controllers/vendor.controller.js';
import { requireRoles } from '../middleware/rbac.js';
import { ok, paginated } from '../lib/response.js';

const applySchema = z.object({
  storeName:   z.string().min(3).max(100),
  storeSlug:   z.string().regex(/^[a-z0-9][a-z0-9-]{1,60}[a-z0-9]$/).optional(),
  description: z.string().max(1000).optional(),
});

const updateStoreSchema = z.object({
  storeName:   z.string().min(3).max(100).optional(),
  description: z.string().max(1000).optional(),
  logoUrl:     z.string().url().optional(),
  bannerUrl:   z.string().url().optional(),
});

export async function vendorRoutes(app: FastifyInstance) {
  const ctrl = new VendorController(app.prisma);

  app.post('/apply', { preHandler: [app.authenticate, requireRoles('CUSTOMER')] }, async (request, reply) => {
    const data = applySchema.parse(request.body);
    const vendor = await ctrl.applyAsVendor(request.user.id, data, request);
    return reply.status(201).send(ok(vendor));
  });

  app.get('/my-store', { preHandler: [app.authenticate, requireRoles('VENDOR')] }, async (request, reply) => {
    const store = await ctrl.getMyStore(request.user.id);
    return reply.send(ok(store));
  });

  app.patch('/my-store', { preHandler: [app.authenticate, requireRoles('VENDOR')] }, async (request, reply) => {
    const data = updateStoreSchema.parse(request.body);
    const store = await ctrl.updateMyStore(request.user.id, data);
    return reply.send(ok(store));
  });

  app.get('/', async (request, reply) => {
    const q = request.query as Record<string, string>;
    const result = await ctrl.listVendors({ page: Number(q['page'] ?? 1), limit: Number(q['limit'] ?? 20), isApproved: true, search: q['search'] });
    return reply.send(paginated(result.vendors, result.meta));
  });

  app.get('/:slug', async (request, reply) => {
    const vendor = await ctrl.getVendorBySlug((request.params as Record<string, string>)['slug']!);
    return reply.send(ok(vendor));
  });

  app.patch('/:id/approve', { preHandler: [app.authenticate, requireRoles('SUPER_ADMIN')] }, async (request, reply) => {
    await ctrl.approveVendor((request.params as Record<string, string>)['id']!, request.user.id, request);
    return reply.send(ok({ message: 'Vendor approved' }));
  });

  app.patch('/:id/suspend', { preHandler: [app.authenticate, requireRoles('SUPER_ADMIN')] }, async (request, reply) => {
    const { reason } = z.object({ reason: z.string().min(10).max(500) }).parse(request.body);
    await ctrl.suspendVendor((request.params as Record<string, string>)['id']!, reason, request.user.id, request);
    return reply.send(ok({ message: 'Vendor suspended' }));
  });
}
