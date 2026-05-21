import type { FastifyInstance } from 'fastify';
import { requireRoles } from '../../middleware/rbac.js';
import { ok } from '../../lib/response.js';

export async function adminAnalyticsRoutes(app: FastifyInstance) {
  const pre = [app.authenticate, requireRoles('SUPER_ADMIN')];

  // GET /api/v1/admin/analytics/revenue?period=30d
  app.get('/revenue', { preHandler: pre }, async (request, reply) => {
    const q = request.query as Record<string, string>;
    const days = q['period'] === '7d' ? 7 : q['period'] === '90d' ? 90 : 30;
    const from = new Date();
    from.setDate(from.getDate() - days);

    const rows = await app.prisma.$queryRaw<Array<{ date: Date; revenue: number }>>`
      SELECT DATE_TRUNC('day', "createdAt") AS date,
             COALESCE(SUM(total)::float, 0) AS revenue
      FROM orders
      WHERE "paymentStatus" = 'PAID' AND "createdAt" >= ${from}
      GROUP BY DATE_TRUNC('day', "createdAt")
      ORDER BY date ASC
    `;

    return reply.send(ok(rows.map(r => ({ date: r.date.toISOString().split('T')[0], revenue: r.revenue }))));
  });

  // GET /api/v1/admin/analytics/top-products?limit=10
  app.get('/top-products', { preHandler: pre }, async (request, reply) => {
    const limit = Number((request.query as Record<string, string>)['limit'] ?? 10);

    const rows = await app.prisma.$queryRaw<Array<{ productId: string; name: string; totalSold: number; revenue: number }>>`
      SELECT oi."productId",
             p.name,
             COALESCE(SUM(oi.quantity), 0)::int AS "totalSold",
             COALESCE(SUM(oi.total)::float, 0) AS revenue
      FROM order_items oi
      JOIN products p ON p.id = oi."productId"
      JOIN orders o ON o.id = oi."orderId"
      WHERE o."paymentStatus" = 'PAID'
      GROUP BY oi."productId", p.name
      ORDER BY revenue DESC
      LIMIT ${limit}
    `;

    return reply.send(ok(rows));
  });

  // GET /api/v1/admin/analytics/top-vendors?limit=5
  app.get('/top-vendors', { preHandler: pre }, async (request, reply) => {
    const limit = Number((request.query as Record<string, string>)['limit'] ?? 5);

    const rows = await app.prisma.$queryRaw<Array<{ vendorId: string; storeName: string; orderCount: number; revenue: number }>>`
      SELECT o."vendorId",
             v."storeName",
             COUNT(o.id)::int AS "orderCount",
             COALESCE(SUM(o.total)::float, 0) AS revenue
      FROM orders o
      JOIN vendors v ON v.id = o."vendorId"
      WHERE o."paymentStatus" = 'PAID'
      GROUP BY o."vendorId", v."storeName"
      ORDER BY revenue DESC
      LIMIT ${limit}
    `;

    return reply.send(ok(rows));
  });

  // GET /api/v1/admin/analytics/order-status
  app.get('/order-status', { preHandler: pre }, async (_, reply) => {
    const rows = await app.prisma.$queryRaw<Array<{ status: string; count: number }>>`
      SELECT status, COUNT(id)::int AS count
      FROM orders
      GROUP BY status
    `;
    return reply.send(ok(rows));
  });
}
