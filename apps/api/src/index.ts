import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import { env } from './config/env.js';
import { initSentry, Sentry } from './lib/sentry.js';

initSentry();
import { prismaPlugin } from './plugins/prisma.plugin.js';
import { redisPlugin } from './plugins/redis.plugin.js';
import { jwtAuthPlugin } from './middleware/jwtAuth.js';
import { socketPlugin } from './plugins/socket.plugin.js';
import { authRoutes } from './views/auth.routes.js';
import { userRoutes } from './views/user.routes.js';
import { vendorRoutes } from './views/vendor.routes.js';
import { productRoutes } from './views/product.routes.js';
import { categoryRoutes } from './views/category.routes.js';
import { cartRoutes } from './views/cart.routes.js';
import { orderRoutes } from './views/order.routes.js';
import { paymentRoutes } from './views/payment.routes.js';
import { deliveryRoutes } from './views/delivery.routes.js';
import { reviewRoutes } from './views/review.routes.js';
import { vendorStatsRoutes } from './views/vendor-stats.routes.js';
import { customerRoutes } from './views/customer.routes.js';
import { adminStatsRoutes } from './views/admin/stats.routes.js';
import { adminAnalyticsRoutes } from './views/admin/analytics.routes.js';
import { adminPayoutRoutes } from './views/admin/payout.routes.js';

const app = Fastify({
  logger: {
    level: env.LOG_LEVEL,
    transport: env.NODE_ENV === 'development'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
  },
  genReqId: () => crypto.randomUUID(),
});

// Global error handler
app.setErrorHandler((error, request, reply) => {
  const statusCode = (error as { statusCode?: number }).statusCode ?? 500;
  const code = (error as { code?: string }).code ?? 'INTERNAL_ERROR';
  const details = (error as { details?: Record<string, string> }).details;
  if (statusCode >= 500) {
    app.log.error({ err: error, requestId: request.id }, 'Unhandled error');
    Sentry.captureException(error);
  }
  return reply.status(statusCode).send({
    success: false,
    error: statusCode >= 500 && env.NODE_ENV === 'production' ? 'Internal server error' : error.message,
    code,
    details,
  });
});

// Plugins
await app.register(helmet, { contentSecurityPolicy: env.NODE_ENV === 'production' });
await app.register(cors, { origin: env.CORS_ORIGINS.split(','), credentials: true });
await app.register(cookie, { secret: env.COOKIE_SECRET });
await app.register(rateLimit, { max: 100, timeWindow: '1 minute' });
await app.register(prismaPlugin);
await app.register(redisPlugin);
await app.register(jwtAuthPlugin);
await app.register(socketPlugin);

// Routes
await app.register(authRoutes,           { prefix: '/api/v1/auth' });
await app.register(userRoutes,           { prefix: '/api/v1/users' });
await app.register(vendorRoutes,         { prefix: '/api/v1/vendors' });
await app.register(vendorStatsRoutes,    { prefix: '/api/v1/vendors/my-store' });
await app.register(productRoutes,        { prefix: '/api/v1/products' });
await app.register(categoryRoutes,       { prefix: '/api/v1/categories' });
await app.register(cartRoutes,           { prefix: '/api/v1/cart' });
await app.register(orderRoutes,          { prefix: '/api/v1/orders' });
await app.register(paymentRoutes,        { prefix: '/api/v1/payments' });
await app.register(deliveryRoutes,       { prefix: '/api/v1/deliveries' });
await app.register(reviewRoutes,         { prefix: '/api/v1/reviews' });
await app.register(customerRoutes,       { prefix: '/api/v1/customers' });
await app.register(adminStatsRoutes,     { prefix: '/api/v1/admin/stats' });
await app.register(adminAnalyticsRoutes, { prefix: '/api/v1/admin/analytics' });
await app.register(adminPayoutRoutes,    { prefix: '/api/v1/admin/payouts' });

// Health check
app.get('/health', async () => {
  const [db, redis] = await Promise.allSettled([
    app.prisma.$queryRaw`SELECT 1`,
    app.redis.ping(),
  ]);
  return {
    ok: db.status === 'fulfilled' && redis.status === 'fulfilled',
    timestamp: new Date().toISOString(),
    services: {
      database: db.status === 'fulfilled' ? 'ok' : 'down',
      redis: redis.status === 'fulfilled' ? 'ok' : 'down',
    },
  };
});

await app.listen({ port: env.PORT, host: '0.0.0.0' });
app.log.info(`ShopNova API running on port ${env.PORT}`);
