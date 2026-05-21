import type { PrismaClient } from '@shopnova/db';
import type { NotificationType } from '@shopnova/types';
import { pushService } from './push.service.js';

export async function createNotification(
  db: PrismaClient,
  opts: { userId: string; type: NotificationType; title: string; body: string; data?: Record<string, unknown> },
) {
  const notification = await db.notification.create({ data: opts });
  const user = await db.user.findUnique({ where: { id: opts.userId }, select: { expoPushToken: true } });
  if (user?.expoPushToken) {
    await pushService.send(user.expoPushToken, opts.title, opts.body, opts.data).catch(() => {});
  }
  return notification;
}

export async function notifyAllSuperAdmins(
  db: PrismaClient,
  opts: Omit<Parameters<typeof createNotification>[1], 'userId'>,
) {
  const admins = await db.user.findMany({ where: { role: 'SUPER_ADMIN', deletedAt: null }, select: { id: true } });
  await Promise.all(admins.map(a => createNotification(db, { ...opts, userId: a.id })));
}
