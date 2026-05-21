import type { FastifyInstance } from 'fastify';
import { requireRoles } from '../middleware/rbac.js';
import { ok } from '../lib/response.js';
import { NotFoundError } from '../lib/errors.js';

export async function vendorStatsRoutes(app: FastifyInstance) {
  const pre = [app.authenticate, requireRoles('VENDOR')];

  function getVendorId(request: { user: { vendorId?: string } }) {
    if (!request.user.vendorId) throw new NotFoundError('Vendor store');
    return request.user.vendorId;
  }

  // GET /api/v1/vendors/my-store/stats
  app.get('/stats', { preHandler: pre }, async (request, reply) => {
    const vendorId = getVendorId(request);
    const db = app.prisma;

    const [totalOrders, revenue, pendingOrders, vendor, productCount] = await Promise.all([
      db.order.count({ where: { vendorId } }),
      db.order.aggregate({ where: { vendorId, paymentStatus: 'PAID' }, _sum: { total: true } }),
      db.order.count({ where: { vendorId, status: 'PENDING' } }),
      db.vendor.findUnique({ where: { id: vendorId }, select: { totalEarnings: true } }),
      db.product.count({ where: { vendorId, deletedAt: null } }),
    ]);

    return reply.send(ok({
      totalOrders,
      totalRevenue: Number(revenue._sum.total ?? 0),
      pendingOrders,
      totalEarnings: Number(vendor?.totalEarnings ?? 0),
      productCount,
    }));
  });

  // GET /api/v1/vendors/my-store/analytics/revenue?period=30d
  app.get('/analytics/revenue', { preHandler: pre }, async (request, reply) => {
    const vendorId = getVendorId(request);
    const q = request.query as Record<string, string>;
    const days = q['period'] === '7d' ? 7 : q['period'] === '90d' ? 90 : 30;
    const from = new Date();
    from.setDate(from.getDate() - days);

    const rows = await app.prisma.$queryRaw<Array<{ date: Date; revenue: number }>>`
      SELECT DATE_TRUNC('day', "createdAt") AS date,
             COALESCE(SUM(total)::float, 0) AS revenue
      FROM orders
      WHERE "vendorId" = ${vendorId}::uuid
        AND "paymentStatus" = 'PAID'
        AND "createdAt" >= ${from}
      GROUP BY DATE_TRUNC('day', "createdAt")
      ORDER BY date ASC
    `;

    return reply.send(ok(rows.map(r => ({ date: r.date.toISOString().split('T')[0], revenue: r.revenue }))));
  });

  // GET /api/v1/vendors/my-store/analytics/top-products?limit=10
  app.get('/analytics/top-products', { preHandler: pre }, async (request, reply) => {
    const vendorId = getVendorId(request);
    const limit = Number((request.query as Record<string, string>)['limit'] ?? 10);

    const rows = await app.prisma.$queryRaw<Array<{ productId: string; name: string; totalSold: number; revenue: number }>>`
      SELECT oi."productId",
             p.name,
             COALESCE(SUM(oi.quantity), 0)::int AS "totalSold",
             COALESCE(SUM(oi.total)::float, 0) AS revenue
      FROM order_items oi
      JOIN products p ON p.id = oi."productId"
      JOIN orders o ON o.id = oi."orderId"
      WHERE o."vendorId" = ${vendorId}::uuid
        AND o."paymentStatus" = 'PAID'
      GROUP BY oi."productId", p.name
      ORDER BY revenue DESC
      LIMIT ${limit}
    `;

    return reply.send(ok(rows));
  });
}
