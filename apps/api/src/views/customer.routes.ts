import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireRoles } from '../middleware/rbac.js';
import { ok } from '../lib/response.js';

const addressSchema = z.object({
  label:      z.string().max(50).optional(),
  street:     z.string().min(1).max(200),
  suburb:     z.string().max(100).optional(),
  city:       z.string().min(1).max(100),
  province:   z.enum(['GP','WC','KZN','EC','LP','MP','NW','FS','NC']),
  postalCode: z.string().min(4).max(10),
  country:    z.string().length(2).optional(),
  isDefault:  z.boolean().optional(),
  lat:        z.number().optional(),
  lng:        z.number().optional(),
});

const notificationPrefSchema = z.object({
  email: z.boolean().optional(),
  push:  z.boolean().optional(),
  sms:   z.boolean().optional(),
});

export async function customerRoutes(app: FastifyInstance) {
  // All routes require auth
  app.addHook('preHandler', app.authenticate);

  // ── Addresses ───────────────────────────────────────────────

  app.get('/me/addresses', async (request, reply) => {
    const customer = await app.prisma.customer.findUnique({
      where: { userId: request.user.id },
    });
    if (!customer) return reply.status(404).send({ success: false, error: 'Customer profile not found' });

    const addresses = await app.prisma.address.findMany({
      where: { customerId: customer.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    return reply.send(ok(addresses));
  });

  app.post('/me/addresses', async (request, reply) => {
    const data = addressSchema.parse(request.body);

    const customer = await app.prisma.customer.findUnique({
      where: { userId: request.user.id },
    });
    if (!customer) return reply.status(404).send({ success: false, error: 'Customer profile not found' });

    const address = await app.prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.address.updateMany({
          where: { customerId: customer.id },
          data: { isDefault: false },
        });
      }
      return tx.address.create({
        data: {
          customerId: customer.id,
          label:      data.label ?? 'Home',
          street:     data.street,
          suburb:     data.suburb ?? '',
          city:       data.city,
          province:   data.province,
          postalCode: data.postalCode,
          country:    data.country ?? 'ZA',
          isDefault:  data.isDefault ?? false,
          lat:        data.lat ?? null,
          lng:        data.lng ?? null,
        },
      });
    });
    return reply.status(201).send(ok(address));
  });

  app.patch('/me/addresses/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const data = addressSchema.partial().parse(request.body);

    const customer = await app.prisma.customer.findUnique({
      where: { userId: request.user.id },
    });
    if (!customer) return reply.status(404).send({ success: false, error: 'Customer profile not found' });

    const existing = await app.prisma.address.findFirst({
      where: { id, customerId: customer.id },
    });
    if (!existing) return reply.status(404).send({ success: false, error: 'Address not found' });

    const address = await app.prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.address.updateMany({
          where: { customerId: customer.id, id: { not: id } },
          data: { isDefault: false },
        });
      }
      return tx.address.update({ where: { id }, data });
    });
    return reply.send(ok(address));
  });

  app.delete('/me/addresses/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const customer = await app.prisma.customer.findUnique({
      where: { userId: request.user.id },
    });
    if (!customer) return reply.status(404).send({ success: false, error: 'Customer profile not found' });

    const existing = await app.prisma.address.findFirst({
      where: { id, customerId: customer.id },
    });
    if (!existing) return reply.status(404).send({ success: false, error: 'Address not found' });

    await app.prisma.address.delete({ where: { id } });
    return reply.send(ok({ message: 'Address deleted' }));
  });

  // ── Notification preferences ─────────────────────────────────

  app.get('/me/notification-preferences', async (request, reply) => {
    const pref = await app.prisma.notificationPreference.upsert({
      where:  { userId: request.user.id },
      create: { userId: request.user.id },
      update: {},
    });
    return reply.send(ok(pref));
  });

  app.patch('/me/notification-preferences', async (request, reply) => {
    const data = notificationPrefSchema.parse(request.body);
    const pref = await app.prisma.notificationPreference.upsert({
      where:  { userId: request.user.id },
      create: { userId: request.user.id, ...data },
      update: data,
    });
    return reply.send(ok(pref));
  });

  // ── Wishlist ─────────────────────────────────────────────────

  app.get('/me/wishlist', async (request, reply) => {
    const customer = await app.prisma.customer.findUnique({
      where: { userId: request.user.id },
    });
    if (!customer) return reply.send(ok({ items: [] }));

    const wishlist = await app.prisma.wishlist.findUnique({
      where: { customerId: customer.id },
      include: {
        items: {
          include: {
            product: {
              include: { images: { where: { isPrimary: true }, take: 1 } },
            },
          },
        },
      },
    });
    return reply.send(ok(wishlist?.items ?? []));
  });

  app.post('/me/wishlist/:productId', async (request, reply) => {
    const { productId } = request.params as { productId: string };
    const customer = await app.prisma.customer.findUnique({
      where: { userId: request.user.id },
    });
    if (!customer) return reply.status(404).send({ success: false, error: 'Customer profile not found' });

    const wishlist = await app.prisma.wishlist.upsert({
      where:  { customerId: customer.id },
      create: { customerId: customer.id },
      update: {},
    });
    await app.prisma.wishlistItem.upsert({
      where:  { wishlistId_productId: { wishlistId: wishlist.id, productId } },
      create: { wishlistId: wishlist.id, productId },
      update: {},
    });
    return reply.status(201).send(ok({ message: 'Added to wishlist' }));
  });

  app.delete('/me/wishlist/:productId', async (request, reply) => {
    const { productId } = request.params as { productId: string };
    const customer = await app.prisma.customer.findUnique({
      where: { userId: request.user.id },
    });
    if (!customer) return reply.send(ok({ message: 'Removed' }));

    const wishlist = await app.prisma.wishlist.findUnique({ where: { customerId: customer.id } });
    if (wishlist) {
      await app.prisma.wishlistItem.deleteMany({
        where: { wishlistId: wishlist.id, productId },
      });
    }
    return reply.send(ok({ message: 'Removed from wishlist' }));
  });

  // ── Cart item count ──────────────────────────────────────────

  app.get('/cart/count', async (request, reply) => {
    const customer = await app.prisma.customer.findUnique({
      where: { userId: request.user.id },
      include: { cart: { include: { _count: { select: { items: true } } } } },
    });
    return reply.send(ok(customer?.cart?._count?.items ?? 0));
  });
}
