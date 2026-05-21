import { z } from 'zod';

const isDev = process.env['NODE_ENV'] !== 'production';

const schema = z.object({
  NODE_ENV:              z.enum(['development','test','production']).default('development'),
  PORT:                  z.coerce.number().default(3001),
  DATABASE_URL:          z.string().url(),
  REDIS_URL:             z.string().url(),
  JWT_SECRET:            z.string().min(32),
  JWT_REFRESH_SECRET:    z.string().min(32),
  COOKIE_SECRET:         z.string().min(32),
  JWT_ACCESS_EXPIRES:    z.string().default('15m'),
  JWT_REFRESH_EXPIRES:   z.string().default('7d'),
  // External services — optional in development, required in production
  RESEND_API_KEY:        isDev ? z.string().default('re_dev_placeholder') : z.string().startsWith('re_'),
  FROM_EMAIL:            z.string().email().default('noreply@shopnova.co.za'),
  CLOUDINARY_URL:        isDev ? z.string().default('cloudinary://dev:dev@dev') : z.string().startsWith('cloudinary://'),
  STRIPE_SECRET_KEY:     isDev ? z.string().default('sk_test_dev_placeholder') : z.string().startsWith('sk_'),
  STRIPE_WEBHOOK_SECRET: isDev ? z.string().default('whsec_dev_placeholder') : z.string().startsWith('whsec_'),
  PAYFAST_MERCHANT_ID:   z.string().default('10000100'),
  PAYFAST_MERCHANT_KEY:  z.string().default('46f0cd694581a'),
  PAYFAST_PASSPHRASE:    z.string().default(''),
  PAYFAST_SANDBOX:       z.coerce.boolean().default(true),
  CORS_ORIGINS:          z.string().default('http://localhost:3000,http://localhost:8081'),
  LOG_LEVEL:             z.string().default('info'),
});

const result = schema.safeParse(process.env);
if (!result.success) {
  console.error('❌ Missing/invalid environment variables:');
  result.error.issues.forEach(i => console.error(`  ${i.path.join('.')}: ${i.message}`));
  process.exit(1);
}

export const env = result.data;
export type Env = typeof env;
