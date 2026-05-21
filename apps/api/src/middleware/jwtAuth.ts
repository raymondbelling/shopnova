import jwt from 'jsonwebtoken';
import fp from 'fastify-plugin';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { env } from '../config/env.js';
import { UnauthorizedError } from '../lib/errors.js';
import type { RequestUser } from '@shopnova/types';

declare module 'fastify' {
  interface FastifyRequest { user: RequestUser; }
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

export const jwtAuthPlugin = fp(async (app) => {
  app.decorate('authenticate', async (request: FastifyRequest, _reply: FastifyReply) => {
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedError();

    const token = header.slice(7);
    let payload: { sub: string; role: string; email: string };
    try {
      payload = jwt.verify(token, env.JWT_SECRET) as typeof payload;
    } catch {
      throw new UnauthorizedError('Token expired or invalid');
    }

    const cacheKey = `user:${payload.sub}`;
    let user: { id: string; email: string; name: string; role: string; avatarUrl: string | null; isVerified: boolean; vendor?: { id: string } | null; customer?: { id: string } | null; deliveryAgent?: { id: string } | null } | null = null;

    const cached = await app.redis.get(cacheKey);
    if (cached) {
      user = JSON.parse(cached);
    } else {
      user = await app.prisma.user.findFirst({
        where: { id: payload.sub, deletedAt: null },
        include: {
          vendor: { select: { id: true } },
          customer: { select: { id: true } },
          deliveryAgent: { select: { id: true } },
        },
      });
      if (!user) throw new UnauthorizedError('Account not found');
      await app.redis.setex(cacheKey, 60, JSON.stringify(user));
    }

    if (!user) throw new UnauthorizedError('Account not found');

    request.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as RequestUser['role'],
      avatarUrl: user.avatarUrl,
      isVerified: user.isVerified,
      vendorId: user.vendor?.id,
      customerId: user.customer?.id,
      deliveryAgentId: user.deliveryAgent?.id,
    };
  });
});
