import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { ProductController } from '../controllers/product.controller.js';
import { requireRoles } from '../middleware/rbac.js';
import { storageService } from '../services/storage.service.js';
import { ok, paginated } from '../lib/response.js';
import { ForbiddenError, NotFoundError } from '../lib/errors.js';

const imageSchema = z.object({
  url: z.string().url(),
  altText: z.string().optional(),
  sortOrder: z.number().int(),
  isPrimary: z.boolean(),
});

const variantSchema = z.object({
  type: z.enum(['SIZE', 'COLOUR', 'MATERIAL', 'WEIGHT', 'BUNDLE']),
  name: z.string(),
  value: z.string(),
  priceModifier: z.number().default(0),
  stock: z.number().int().min(0),
  sku: z.string(),
});

const createSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().min(3).max(200),
  description: z.string().min(10),
  price: z.number().positive(),
  compareAtPrice: z.number().positive().optional(),
  cost: z.number().positive().optional(),
  sku: z.string().min(2).max(50),
  barcode: z.string().optional(),
  stock: z.number().int().min(0).default(0),
  lowStockThreshold: z.number().int().min(0).default(5),
  weight: z.number().positive().optional(),
  dimensions: z.object({ length: z.number(), width: z.number(), height: z.number() }).optional(),
  isFeatured: z.boolean().default(false),
  tags: z.array(z.string()).max(10).default([]),
  images: z.array(imageSchema).min(1).max(8),
  variants: z.array(variantSchema).optional(),
});

const updateSchema = createSchema.partial();

export async function productRoutes(app: FastifyInstance) {
  const ctrl = new ProductController(app.prisma, app.redis);

  // GET /api/v1/products  [Public]
  app.get('/', async (request, reply) => {
    const q = request.query as Record<string, string>;
    const result = await ctrl.list({
      page: Number(q['page'] ?? 1),
      limit: Number(q['limit'] ?? 20),
      search: q['search'],
      categorySlug: q['categorySlug'],
      vendorId: q['vendorId'],
      minPrice: q['minPrice'] ? Number(q['minPrice']) : undefined,
      maxPrice: q['maxPrice'] ? Number(q['maxPrice']) : undefined,
      inStock: q['inStock'] === 'true' ? true : undefined,
      isFeatured: q['isFeatured'] === 'true' ? true : undefined,
      tags: q['tags'] ? String(q['tags']).split(',') : undefined,
      sortBy: q['sortBy'] as 'price_asc' | 'price_desc' | 'newest' | 'popular' | undefined,
      isPublished: true,
    });
    return reply.send(paginated(result.products, result.meta));
  });

  // GET /api/v1/products/vendor/inventory  [VENDOR] — must be before /:slug
  app.get('/vendor/inventory', { preHandler: [app.authenticate, requireRoles('VENDOR')] }, async (request, reply) => {
    if (!request.user.vendorId) throw new NotFoundError('Vendor store');
    const summary = await ctrl.getVendorInventorySummary(request.user.vendorId);
    return reply.send(ok(summary));
  });

  // GET /api/v1/products/:slug  [Public]
  app.get('/:slug', async (request, reply) => {
    const product = await ctrl.getBySlug((request.params as Record<string, string>)['slug']!);
    return reply.send(ok(product));
  });

  // POST /api/v1/products/upload-image  [VENDOR, SUPER_ADMIN]
  app.post('/upload-image', { preHandler: [app.authenticate, requireRoles('VENDOR', 'SUPER_ADMIN')] }, async (request, reply) => {
    const { image } = z.object({ image: z.string().startsWith('data:') }).parse(request.body);
    const folder = request.user.vendorId ?? request.user.id;
    const url = await storageService.uploadProductImage(image, folder);
    return reply.send(ok({ url }));
  });

  // POST /api/v1/products  [VENDOR]
  app.post('/', { preHandler: [app.authenticate, requireRoles('VENDOR')] }, async (request, reply) => {
    if (!request.user.vendorId) throw new NotFoundError('Vendor store');
    const input = createSchema.parse(request.body);
    const product = await ctrl.create(request.user.vendorId, request.user.id, input, request);
    return reply.status(201).send(ok(product));
  });

  // PATCH /api/v1/products/:id  [VENDOR owner or SUPER_ADMIN]
  app.patch('/:id', { preHandler: [app.authenticate] }, async (request, reply) => {
    const role = request.user.role;
    if (role !== 'VENDOR' && role !== 'SUPER_ADMIN') throw new ForbiddenError('Insufficient permissions');
    const vendorId = role === 'SUPER_ADMIN' ? null : (request.user.vendorId ?? null);
    const input = updateSchema.parse(request.body);
    const product = await ctrl.update((request.params as Record<string, string>)['id']!, vendorId, input, request);
    return reply.send(ok(product));
  });

  // PATCH /api/v1/products/:id/publish  [VENDOR owner]
  app.patch('/:id/publish', { preHandler: [app.authenticate, requireRoles('VENDOR')] }, async (request, reply) => {
    if (!request.user.vendorId) throw new NotFoundError('Vendor store');
    const product = await ctrl.togglePublish((request.params as Record<string, string>)['id']!, request.user.vendorId, request);
    return reply.send(ok(product));
  });

  // PATCH /api/v1/products/:id/stock  [VENDOR owner or SUPER_ADMIN]
  app.patch('/:id/stock', { preHandler: [app.authenticate] }, async (request, reply) => {
    const role = request.user.role;
    if (role !== 'VENDOR' && role !== 'SUPER_ADMIN') throw new ForbiddenError('Insufficient permissions');
    const { stock, reason } = z.object({ stock: z.number().int().min(0), reason: z.string().optional() }).parse(request.body);
    const vendorId = role === 'SUPER_ADMIN' ? null : (request.user.vendorId ?? null);
    const product = await ctrl.updateStock((request.params as Record<string, string>)['id']!, vendorId, stock, reason, request);
    return reply.send(ok(product));
  });

  // DELETE /api/v1/products/:id  [VENDOR owner or SUPER_ADMIN]
  app.delete('/:id', { preHandler: [app.authenticate] }, async (request, reply) => {
    const role = request.user.role;
    if (role !== 'VENDOR' && role !== 'SUPER_ADMIN') throw new ForbiddenError('Insufficient permissions');
    const vendorId = role === 'SUPER_ADMIN' ? null : (request.user.vendorId ?? null);
    await ctrl.softDelete((request.params as Record<string, string>)['id']!, vendorId, request);
    return reply.send(ok({ message: 'Product deleted' }));
  });
}
