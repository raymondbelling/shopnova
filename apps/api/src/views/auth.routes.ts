import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { AuthController } from '../controllers/auth.controller.js';
import { ok } from '../lib/response.js';

const requestOtpSchema = z.object({ email: z.string().email().toLowerCase() });
const verifyOtpSchema  = z.object({ email: z.string().email().toLowerCase(), code: z.string().length(6).regex(/^\d+$/) });
const refreshSchema    = z.object({ refreshToken: z.string().min(40).optional() });

export async function authRoutes(app: FastifyInstance) {
  const ctrl = new AuthController(app.prisma, app.redis);

  app.post('/request-otp', async (request, reply) => {
    const { email } = requestOtpSchema.parse(request.body);
    const result = await ctrl.requestOtp(email);
    return reply.status(200).send(ok(result));
  });

  app.post('/verify-otp', async (request, reply) => {
    const { email, code } = verifyOtpSchema.parse(request.body);
    const tokenPair = await ctrl.verifyOtp(email, code, request);

    reply.setCookie('refresh_token', tokenPair.refreshToken, {
      httpOnly: true,
      secure: app.env?.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/api/v1/auth',
      maxAge: 7 * 24 * 60 * 60,
    });

    return reply.status(200).send(ok(tokenPair));
  });

  app.post('/refresh', async (request, reply) => {
    const body = refreshSchema.parse(request.body ?? {});
    const rawToken = request.cookies?.['refresh_token'] ?? body.refreshToken;
    if (!rawToken) throw new Error('No refresh token provided');
    const tokenPair = await ctrl.refresh(rawToken, request);
    reply.setCookie('refresh_token', tokenPair.refreshToken, {
      httpOnly: true, secure: true, sameSite: 'strict',
      path: '/api/v1/auth', maxAge: 7 * 24 * 60 * 60,
    });
    return reply.status(200).send(ok(tokenPair));
  });

  app.post('/logout', { preHandler: [app.authenticate] }, async (request, reply) => {
    const rawToken = request.cookies?.['refresh_token'] ?? (request.body as Record<string, unknown>)?.['refreshToken'] as string ?? '';
    await ctrl.logout(request.user.id, rawToken);
    reply.clearCookie('refresh_token', { path: '/api/v1/auth' });
    return reply.status(200).send(ok({ message: 'Logged out' }));
  });
}

// Augment env onto app for cookie check
declare module 'fastify' {
  interface FastifyInstance {
    env?: { NODE_ENV: string };
  }
}
