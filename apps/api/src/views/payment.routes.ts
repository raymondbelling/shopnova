import type { FastifyInstance } from 'fastify';
import { PaymentController } from '../controllers/payment.controller.js';
import { ok } from '../lib/response.js';

export async function paymentRoutes(app: FastifyInstance) {
  const ctrl = new PaymentController(app.prisma, app.io);

  // POST /api/v1/payments/stripe/webhook — public, raw body, Stripe calls directly
  app.post('/stripe/webhook', async (request, reply) => {
    const sig = request.headers['stripe-signature'] as string;
    const payload = (request as unknown as { rawBody?: Buffer }).rawBody
      ?? Buffer.from(JSON.stringify(request.body));
    await ctrl.handleStripeWebhook(payload, sig);
    return reply.send({ received: true });
  });

  // POST /api/v1/payments/payfast/notify — public, PayFast ITN
  app.post('/payfast/notify', async (request, reply) => {
    await ctrl.handlePayfastItn(request.body as Record<string, string>);
    return reply.status(200).send('OK');
  });

  // GET /api/v1/payments/stripe/config — publishable key for frontend
  app.get('/stripe/config', async (_, reply) => {
    return reply.send(ok({ publishableKey: process.env['STRIPE_PUBLISHABLE_KEY'] ?? '' }));
  });
}
