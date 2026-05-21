import type { FastifyInstance } from 'fastify';
import { requireRoles } from '../../middleware/rbac.js';
import { ok } from '../../lib/response.js';

export async function adminStatsRoutes(app: FastifyInstance) {
  const pre = [app.authenticate, requireRoles('SUPER_ADMIN')];

  // GET /api/v1/admin/stats
  app.get('/', { preHandler: pre }, async (request, reply) => {
    const db = app.prisma;
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [totalUsers, activeVendors, pendingVendors, ordersToday, revenueMonth, lowStockCount] = await Promise.all([
      db.user.count({ where: { deletedAt: null } }),
      db.vendor.count({ where: { isApproved: true, deletedAt: null } }),
      db.vendor.count({ where: { isApproved: false, deletedAt: null, suspendedAt: null } }),
      db.order.count({ where: { createdAt: { gte: startOfDay } } }),
      db.order.aggregate({
        where: { paymentStatus: 'PAID', createdAt: { gte: startOfMonth } },
        _sum: { total: true },
      }),
      db.product.count({ where: { deletedAt: null, isPublished: true, stock: { lte: 5 } } }),
    ]);

    return reply.send(ok({
      totalUsers,
      activeVendors,
      pendingVendors,
      ordersToday,
      revenueMonth: Number(revenueMonth._sum.total ?? 0),
      lowStockCount,
    }));
  });

  // GET /api/v1/admin/stats/site-settings
  app.get('/site-settings', { preHandler: pre }, async (_, reply) => {
    const settings = await app.prisma.siteSettings.findUnique({ where: { id: 'singleton' } });
    return reply.send(ok(settings));
  });

  // PATCH /api/v1/admin/stats/site-settings
  app.patch('/site-settings', { preHandler: pre }, async (request, reply) => {
    const data = request.body as Record<string, unknown>;
    const settings = await app.prisma.siteSettings.upsert({
      where: { id: 'singleton' },
      create: { id: 'singleton', updatedById: request.user.id, ...data },
      update: { updatedById: request.user.id, ...data },
    });
    return reply.send(ok(settings));
  });
}
