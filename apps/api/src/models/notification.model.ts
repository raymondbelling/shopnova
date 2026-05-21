import type { PrismaClient } from '@shopnova/db';
import type { NotificationType } from '@shopnova/types';
import { BaseRepository } from './_base.model.js';

export class NotificationModel extends BaseRepository {
  constructor(db: PrismaClient) { super(db); }

  async create(data: { userId: string; type: NotificationType; title: string; body: string; data?: object }) {
    return this.db.notification.create({ data });
  }

  async findByUser(userId: string, opts: { page?: number; limit?: number; unreadOnly?: boolean } = {}) {
    const { page = 1, limit = 20 } = opts;
    const { skip, take } = this.paginate(page, limit);
    const where = { userId, ...(opts.unreadOnly && { readAt: null }) };
    const [notifications, total] = await Promise.all([
      this.db.notification.findMany({ where, skip, take, orderBy: { createdAt: 'desc' } }),
      this.db.notification.count({ where }),
    ]);
    return { notifications, meta: this.buildMeta(total, page, limit) };
  }

  async markRead(id: string, userId: string) {
    return this.db.notification.updateMany({ where: { id, userId }, data: { readAt: new Date() } });
  }

  async markAllRead(userId: string) {
    return this.db.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
  }

  async countUnread(userId: string) {
    return this.db.notification.count({ where: { userId, readAt: null } });
  }
}
