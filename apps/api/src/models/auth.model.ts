import type { PrismaClient } from '@shopnova/db';
import { BaseRepository } from './_base.model.js';

export class AuthModel extends BaseRepository {
  constructor(db: PrismaClient) { super(db); }

  async invalidatePreviousOtps(userId: string) {
    await this.db.otpCode.updateMany({
      where: { userId, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
  }

  async createOtp(userId: string, hashedCode: string) {
    return this.db.otpCode.create({
      data: {
        userId,
        code: hashedCode,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
    });
  }

  async findActiveOtp(userId: string) {
    return this.db.otpCode.findFirst({
      where: {
        userId,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async markOtpUsed(id: string) {
    return this.db.otpCode.update({
      where: { id },
      data: { usedAt: new Date() },
    });
  }

  async createRefreshToken(data: {
    userId: string;
    hashedToken: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    return this.db.refreshToken.create({
      data: {
        userId: data.userId,
        token: data.hashedToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      },
    });
  }

  async findActiveRefreshToken(hashedToken: string) {
    return this.db.refreshToken.findFirst({
      where: {
        token: hashedToken,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });
  }

  async revokeRefreshToken(id: string) {
    return this.db.refreshToken.update({
      where: { id },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllUserTokens(userId: string) {
    return this.db.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async cleanupExpiredOtps() {
    return this.db.otpCode.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
  }
}
