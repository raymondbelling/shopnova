import type { PrismaClient } from '@shopnova/db';
import { UserModel } from '../models/user.model.js';
import { NotFoundError, ForbiddenError } from '../lib/errors.js';
import { logAudit } from '../services/audit.service.js';
import { createNotification } from '../services/notification.service.js';
import type { FastifyRequest } from 'fastify';
import type { Role } from '@shopnova/types';

export class UserController {
  private userModel: UserModel;

  constructor(private readonly db: PrismaClient) {
    this.userModel = new UserModel(db);
  }

  async getMe(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundError('User');
    return user;
  }

  async updateMe(userId: string, data: { name?: string; phone?: string; bio?: string; avatarUrl?: string; expoPushToken?: string }) {
    const allowed = {
      ...(data.name && { name: data.name }),
      ...(data.phone !== undefined && { phone: data.phone }),
      ...(data.bio !== undefined && { bio: data.bio }),
      ...(data.avatarUrl && { avatarUrl: data.avatarUrl }),
      ...(data.expoPushToken !== undefined && { expoPushToken: data.expoPushToken }),
    };
    return this.userModel.update(userId, allowed);
  }

  async listUsers(opts: Parameters<UserModel['findMany']>[0]) {
    return this.userModel.findMany(opts);
  }

  async getUserById(id: string) {
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundError('User');
    return user;
  }

  async changeRole(targetId: string, newRole: Role, requestingUserId: string, request: FastifyRequest) {
    const target = await this.userModel.findById(targetId);
    if (!target) throw new NotFoundError('User');
    if (targetId === requestingUserId) throw new ForbiddenError('Cannot change your own role');
    if (target.role === 'SUPER_ADMIN') throw new ForbiddenError('Cannot change a Super Admin role');

    const before = { role: target.role };
    await this.userModel.update(targetId, { role: newRole });

    await logAudit(this.db, { userId: requestingUserId, action: 'USER_ROLE_CHANGED', resource: 'User', resourceId: targetId, before, after: { role: newRole }, request });
    await createNotification(this.db, { userId: targetId, type: 'VENDOR_APPROVED', title: 'Account Updated', body: `Your account role has been changed to ${newRole}` });

    return this.userModel.findById(targetId);
  }

  async softDeleteUser(targetId: string, requestingUserId: string, request: FastifyRequest) {
    const target = await this.userModel.findById(targetId);
    if (!target) throw new NotFoundError('User');
    if (targetId === requestingUserId) throw new ForbiddenError('Cannot delete your own account');
    if (target.role === 'SUPER_ADMIN') throw new ForbiddenError('Cannot delete a Super Admin');

    await this.db.refreshToken.updateMany({ where: { userId: targetId }, data: { revokedAt: new Date() } });
    await this.userModel.softDelete(targetId);
    await logAudit(this.db, { userId: requestingUserId, action: 'USER_DELETED', resource: 'User', resourceId: targetId, request });
  }

  async restoreUser(targetId: string, requestingUserId: string, request: FastifyRequest) {
    await this.userModel.restore(targetId);
    await logAudit(this.db, { userId: requestingUserId, action: 'USER_RESTORED', resource: 'User', resourceId: targetId, request });
  }

  async getNotifications(userId: string, page: number, limit: number, unreadOnly: boolean) {
    const where = { userId, ...(unreadOnly && { readAt: null }) };
    const [notifications, total, unreadCount] = await Promise.all([
      this.db.notification.findMany({ where, skip: (page-1)*limit, take: limit, orderBy: { createdAt: 'desc' } }),
      this.db.notification.count({ where }),
      this.db.notification.count({ where: { userId, readAt: null } }),
    ]);
    return { notifications, total, unreadCount };
  }

  async markNotificationRead(notificationId: string, userId: string) {
    return this.db.notification.updateMany({ where: { id: notificationId, userId }, data: { readAt: new Date() } });
  }

  async markAllNotificationsRead(userId: string) {
    return this.db.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
  }
}
