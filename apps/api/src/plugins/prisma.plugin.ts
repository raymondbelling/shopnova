import fp from 'fastify-plugin';
import { createRequire } from 'module';
import type { PrismaClient as PrismaClientType } from '@shopnova/db';

const _require = createRequire(import.meta.url);
const { PrismaClient } = _require('@prisma/client') as { PrismaClient: typeof PrismaClientType };

declare module 'fastify' { interface FastifyInstance { prisma: PrismaClientType; } }

export const prismaPlugin = fp(async (app) => {
  const prisma = new PrismaClient({
    log: app.log.level === 'debug' ? ['query', 'warn', 'error'] : ['warn', 'error'],
  });
  await prisma.$connect();
  app.decorate('prisma', prisma);
  app.addHook('onClose', async () => prisma.$disconnect());
});
