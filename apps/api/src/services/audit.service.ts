import type { PrismaClient } from '@shopnova/db';
import type { FastifyRequest } from 'fastify';

export async function logAudit(
  db: PrismaClient,
  opts: {
    userId?: string;
    action: string;
    resource: string;
    resourceId: string;
    before?: object;
    after?: object;
    request?: FastifyRequest;
  },
) {
  db.auditLog.create({
    data: {
      userId: opts.userId,
      action: opts.action,
      resource: opts.resource,
      resourceId: opts.resourceId,
      before: opts.before ? (opts.before as object) : undefined,
      after: opts.after ? (opts.after as object) : undefined,
      ipAddress: opts.request?.ip,
      userAgent: opts.request?.headers['user-agent'],
    },
  }).catch(() => {});
}
