import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireRoles } from '../../middleware/rbac.js';
import { ok } from '../../lib/response.js';
import { NotFoundError } from '../../lib/errors.js';
import { logAudit } from '../../services/audit.service.js';

export async function adminPayoutRoutes(app: FastifyInstance) {
  const pre = [app.authenticate, requireRoles('SUPER_ADMIN')];

  // GET /api/v1/admin/payouts
  app.get('/', { preHandler: pre }, async (request, reply) => {
    const q = request.query as Record<string, string>;
    const page = Number(q['page'] ?? 1);
    const limit = Number(q['limit'] ?? 20);
    const skip = (page - 1) * limit;

    const where = q['status'] ? { status: q['status'] as 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED' } : {};

    const [payouts, total] = await Promise.all([
      app.prisma.payout.findMany({
        where, skip, take: limit,
        include: { vendor: { select: { storeName: true, storeSlug: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      app.prisma.payout.count({ where }),
    ]);

    return reply.send({ success: true, data: payouts, meta: { total, page, limit, totalPages: Math.ceil(total / limit), hasMore: skip + limit < total } });
  });

  // PATCH /api/v1/admin/payouts/:id/process
  app.patch('/:id/process', { preHandler: pre }, async (request, reply) => {
    const { reference, notes } = z.object({
      reference: z.string().min(3).max(100),
      notes: z.string().max(500).optional(),
    }).parse(request.body);

    const payout = await app.prisma.payout.findUnique({ where: { id: (request.params as Record<string, string>)['id']! } });
    if (!payout) throw new NotFoundError('Payout');

    const updated = await app.prisma.payout.update({
      where: { id: payout.id },
      data: { status: 'PAID', reference, notes, processedAt: new Date(), processedBy: request.user.id },
    });

    await logAudit(app.prisma, {
      userId: request.user.id,
      action: 'PAYOUT_PROCESSED',
      resource: 'Payout',
      resourceId: payout.id,
      before: { status: payout.status },
      after: { status: 'PAID', reference },
      request,
    });

    return reply.send(ok(updated));
  });

  // POST /api/v1/admin/payouts — create payout request for a vendor
  app.post('/', { preHandler: pre }, async (request, reply) => {
    const { vendorId, amount, notes } = z.object({
      vendorId: z.string().uuid(),
      amount: z.number().positive(),
      notes: z.string().max(500).optional(),
    }).parse(request.body);

    const payout = await app.prisma.payout.create({
      data: { vendorId, amount, notes, status: 'PENDING' },
    });

    return reply.status(201).send(ok(payout));
  });
}
