import crypto from 'crypto';
import { env } from '../config/env.js';

const PAYFAST_URL = env.PAYFAST_SANDBOX
  ? 'https://sandbox.payfast.co.za/eng/process'
  : 'https://www.payfast.co.za/eng/process';

function generateSignature(data: Record<string, string>, passphrase: string): string {
  const str = Object.entries(data)
    .filter(([, v]) => v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(v.trim()).replace(/%20/g, '+')}`)
    .join('&');
  const toSign = passphrase
    ? `${str}&passphrase=${encodeURIComponent(passphrase.trim()).replace(/%20/g, '+')}`
    : str;
  return crypto.createHash('md5').update(toSign).digest('hex');
}

export const payfastService = {
  buildPaymentParams(opts: {
    orderIds: string[];
    totalZAR: number;
    customerEmail: string;
    customerName: string;
    returnUrl: string;
    cancelUrl: string;
    notifyUrl: string;
  }) {
    const data: Record<string, string> = {
      merchant_id: env.PAYFAST_MERCHANT_ID,
      merchant_key: env.PAYFAST_MERCHANT_KEY,
      return_url: opts.returnUrl,
      cancel_url: opts.cancelUrl,
      notify_url: opts.notifyUrl,
      email_address: opts.customerEmail,
      name_first: opts.customerName.split(' ')[0] ?? opts.customerName,
      name_last: opts.customerName.split(' ').slice(1).join(' ') || '-',
      m_payment_id: opts.orderIds.join(','),
      amount: opts.totalZAR.toFixed(2),
      item_name: `ShopNova Order${opts.orderIds.length > 1 ? 's' : ''}`,
    };
    data['signature'] = generateSignature(data, env.PAYFAST_PASSPHRASE);
    return { url: PAYFAST_URL, params: data };
  },

  verifyItn(params: Record<string, string>): boolean {
    const { signature, ...rest } = params;
    const expected = generateSignature(rest, env.PAYFAST_PASSPHRASE);
    return expected === signature;
  },
};
