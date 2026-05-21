import Stripe from 'stripe';
import { env } from '../config/env.js';

const stripe = new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: '2024-04-10' });

export const stripeService = {
  async createPaymentIntent(amountZAR: number, metadata: Record<string, string>) {
    return stripe.paymentIntents.create({
      amount: Math.round(amountZAR * 100),
      currency: 'zar',
      automatic_payment_methods: { enabled: true },
      metadata,
    });
  },

  async retrievePaymentIntent(id: string) {
    return stripe.paymentIntents.retrieve(id);
  },

  async refund(paymentIntentId: string, amountZAR?: number) {
    return stripe.refunds.create({
      payment_intent: paymentIntentId,
      ...(amountZAR && { amount: Math.round(amountZAR * 100) }),
    });
  },

  constructWebhookEvent(payload: Buffer, sig: string) {
    return stripe.webhooks.constructEvent(payload, sig, env.STRIPE_WEBHOOK_SECRET);
  },
};
