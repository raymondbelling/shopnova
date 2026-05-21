import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { PrismaClient } from '@shopnova/db';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OTP_DEBUG_FILE = path.resolve(__dirname, '../../../../otp.txt');
import type { Redis } from 'ioredis';
import type { FastifyRequest } from 'fastify';
import { AuthModel } from '../models/auth.model.js';
import { UserModel } from '../models/user.model.js';
import { emailService } from '../services/email.service.js';
import { env } from '../config/env.js';
import { UnauthorizedError, RateLimitError } from '../lib/errors.js';
import type { TokenPair, AuthUser } from '@shopnova/types';

const BCRYPT_ROUNDS = 10;
const OTP_RATE_KEY = (email: string) => `otp:rate:${email}`;
const OTP_MAX_PER_WINDOW = 5;
const OTP_WINDOW_SECONDS = 600;

export class AuthController {
  private authModel: AuthModel;
  private userModel: UserModel;

  constructor(
    private readonly db: PrismaClient,
    private readonly redis: Redis,
  ) {
    this.authModel = new AuthModel(db);
    this.userModel = new UserModel(db);
  }

  async requestOtp(email: string): Promise<{ message: string; expiresIn: number }> {
    const rateKey = OTP_RATE_KEY(email);
    const attempts = await this.redis.incr(rateKey);
    if (attempts === 1) await this.redis.expire(rateKey, OTP_WINDOW_SECONDS);
    if (attempts > OTP_MAX_PER_WINDOW) throw new RateLimitError();

    const user = await this.userModel.upsertByEmail(email, {
      name: email.split('@')[0]!.replace(/[._-]/g, ' '),
    });

    await this.authModel.invalidatePreviousOtps(user.id);

    const plainCode = String(crypto.randomInt(100000, 999999));
    const hashedCode = await bcrypt.hash(plainCode, BCRYPT_ROUNDS);

    await this.authModel.createOtp(user.id, hashedCode);
    if (process.env['NODE_ENV'] !== 'production') {
      process.stdout.write(`[DEV OTP] ${email} → ${plainCode}\n`);
      try {
        fs.writeFileSync(OTP_DEBUG_FILE, `Email: ${email}\nCode:  ${plainCode}\nTime:  ${new Date().toLocaleTimeString()}\n`);
      } catch { /* non-fatal */ }
    }
    await emailService.sendOtp(email, user.name, plainCode);

    return { message: 'Verification code sent to your email', expiresIn: 300 };
  }

  async verifyOtp(email: string, code: string, request: FastifyRequest): Promise<TokenPair> {
    const user = await this.userModel.findByEmail(email);
    if (!user || user.deletedAt) throw new UnauthorizedError('Invalid credentials');

    const otpRecord = await this.authModel.findActiveOtp(user.id);
    if (!otpRecord) throw new UnauthorizedError('Invalid or expired code');

    const isValid = await bcrypt.compare(code, otpRecord.code);
    if (!isValid) throw new UnauthorizedError('Invalid or expired code');

    await this.authModel.markOtpUsed(otpRecord.id);

    if (!user.isVerified) {
      await this.userModel.update(user.id, { isVerified: true });
      if (user.role === 'CUSTOMER') {
        await this.db.customer.upsert({
          where: { userId: user.id },
          create: { userId: user.id },
          update: {},
        });
      }
    }

    return this._issueTokenPair(user, request);
  }

  async refresh(rawToken: string, request: FastifyRequest): Promise<TokenPair> {
    // Scan active tokens and compare with bcrypt (MVP approach)
    const activeTokens = await this.db.refreshToken.findMany({
      where: { revokedAt: null, expiresAt: { gt: new Date() } },
      take: 200,
      include: { user: true },
    });

    let matchedToken = null;
    for (const t of activeTokens) {
      if (await bcrypt.compare(rawToken, t.token)) {
        matchedToken = t;
        break;
      }
    }

    if (!matchedToken) throw new UnauthorizedError('Invalid refresh token');
    if (matchedToken.user.deletedAt) throw new UnauthorizedError('Account not found');

    await this.authModel.revokeRefreshToken(matchedToken.id);
    return this._issueTokenPair(matchedToken.user, request);
  }

  async logout(userId: string, rawToken: string): Promise<void> {
    const activeTokens = await this.db.refreshToken.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    });
    for (const t of activeTokens) {
      if (await bcrypt.compare(rawToken, t.token)) {
        await this.authModel.revokeRefreshToken(t.id);
        break;
      }
    }
  }

  private async _issueTokenPair(
    user: { id: string; email: string; name: string; role: string; avatarUrl: string | null; isVerified: boolean },
    request: FastifyRequest,
  ): Promise<TokenPair> {
    const accessToken = jwt.sign(
      { sub: user.id, role: user.role, email: user.email },
      env.JWT_SECRET,
      { expiresIn: env.JWT_ACCESS_EXPIRES as jwt.SignOptions['expiresIn'] },
    );

    const rawRefreshToken = crypto.randomBytes(40).toString('hex');
    const hashedRefresh = await bcrypt.hash(rawRefreshToken, BCRYPT_ROUNDS);

    await this.authModel.createRefreshToken({
      userId: user.id,
      hashedToken: hashedRefresh,
      ipAddress: request.ip,
      userAgent: request.headers['user-agent'],
    });

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as AuthUser['role'],
      avatarUrl: user.avatarUrl,
      isVerified: user.isVerified,
    };

    return { accessToken, refreshToken: rawRefreshToken, expiresIn: 900, user: authUser };
  }
}
