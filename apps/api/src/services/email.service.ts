import { Resend } from 'resend';
import { env } from '../config/env.js';

const resend = new Resend(env.RESEND_API_KEY);

function otpTemplate(name: string, code: string): string {
  return `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;margin:0;background:#f4f4f4">
<div style="max-width:480px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.1)">
  <div style="background:#1A1A2E;padding:24px;text-align:center">
    <h1 style="color:#E94560;margin:0;font-size:28px;letter-spacing:2px">ShopNova</h1>
  </div>
  <div style="padding:32px">
    <p style="color:#333;font-size:16px">Hi ${name},</p>
    <p style="color:#555">Your login verification code is:</p>
    <div style="background:#1A1A2E;border-radius:8px;padding:20px;text-align:center;margin:24px 0">
      <span style="color:#E94560;font-size:40px;font-weight:700;letter-spacing:16px;font-family:monospace">${code}</span>
    </div>
    <p style="color:#999;font-size:13px;text-align:center">Expires in <strong>5 minutes</strong>. Never share this code.</p>
    <p style="color:#999;font-size:12px;text-align:center;margin-top:24px">If you didn't request this, ignore this email.</p>
  </div>
  <div style="background:#f8f8f8;padding:16px;text-align:center">
    <p style="color:#bbb;font-size:11px;margin:0">© ${new Date().getFullYear()} ShopNova. All rights reserved.</p>
  </div>
</div></body></html>`;
}

export const emailService = {
  async sendOtp(to: string, name: string, code: string): Promise<void> {
    await resend.emails.send({
      from: env.FROM_EMAIL,
      to,
      subject: `${code} — Your ShopNova login code`,
      html: otpTemplate(name, code),
    });
  },

  async sendOrderConfirmation(to: string, name: string, orderNumber: string, total: string): Promise<void> {
    await resend.emails.send({
      from: env.FROM_EMAIL,
      to,
      subject: `Order confirmed — ${orderNumber}`,
      html: `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif"><div style="max-width:600px;margin:0 auto;padding:20px"><h2 style="color:#1A1A2E">Order Confirmed — ${orderNumber}</h2><p>Hi ${name}, your order has been placed successfully!</p><p><strong>Total:</strong> R${total}</p></div></body></html>`,
    });
  },

  async sendVendorApproval(to: string, storeName: string): Promise<void> {
    await resend.emails.send({
      from: env.FROM_EMAIL,
      to,
      subject: `Your ShopNova store "${storeName}" is approved!`,
      html: `<div style="font-family:Arial;padding:24px"><h2 style="color:#1A1A2E">🎉 Congratulations!</h2><p>Your store <strong>${storeName}</strong> is now live on ShopNova. Start adding products!</p></div>`,
    });
  },
};
