import type { PrismaClient } from '@shopnova/db';
import { BaseRepository } from './_base.model.js';

export class AuditModel extends BaseRepository {
  constructor(db: PrismaClient) { super(db); }

  async create(data: {
    userId?: string;
    action: string;
    resource: string;
    resourceId: string;
    before?: object;
    after?: object;
    ipAddress?: string;
    userAgent?: string;
  }) {
    return this.db.auditLog.create({
      data: {
        ...data,
        before: data.before ? (data.before as object) : undefined,
        after: data.after ? (data.after as object) : undefined,
      },
    });
  }

  async findMany(opts: { page?: number; limit?: number; resource?: string; userId?: string } = {}) {
    const { page = 1, limit = 50 } = opts;
    const { skip, take } = this.paginate(page, limit);
    const where = {
      ...(opts.resource && { resource: opts.resource }),
      ...(opts.userId && { userId: opts.userId }),
    };
    const [logs, total] = await Promise.all([
      this.db.auditLog.findMany({ where, skip, take, orderBy: { createdAt: 'desc' }, include: { user: { select: { name: true, email: true } } } }),
      this.db.auditLog.count({ where }),
    ]);
    return { logs, meta: this.buildMeta(total, page, limit) };
  }
}
