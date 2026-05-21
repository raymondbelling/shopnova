import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { UserController } from '../controllers/user.controller.js';
import { requireRoles } from '../middleware/rbac.js';
import { ok, paginated } from '../lib/response.js';

const updateMeSchema = z.object({
  name:           z.string().min(1).max(100).optional(),
  phone:          z.string().max(20).optional(),
  bio:            z.string().max(500).optional(),
  avatarUrl:      z.string().url().optional(),
  expoPushToken:  z.string().optional(),
});

const roleSchema = z.object({ role: z.enum(['SUPER_ADMIN','VENDOR','CUSTOMER','DELIVERY']) });

export async function userRoutes(app: FastifyInstance) {
  const ctrl = new UserController(app.prisma);

  app.get('/me', { preHandler: [app.authenticate] }, async (request, reply) => {
    const user = await ctrl.getMe(request.user.id);
    return reply.send(ok(user));
  });

  app.patch('/me', { preHandler: [app.authenticate] }, async (request, reply) => {
    const data = updateMeSchema.parse(request.body);
    const user = await ctrl.updateMe(request.user.id, data);
    return reply.send(ok(user));
  });

  app.get('/me/notifications', { preHandler: [app.authenticate] }, async (request, reply) => {
    const q = request.query as Record<string, string>;
    const result = await ctrl.getNotifications(request.user.id, Number(q['page'] ?? 1), Number(q['limit'] ?? 20), q['unreadOnly'] === 'true');
    return reply.send(ok(result));
  });

  app.patch('/me/notifications/read-all', { preHandler: [app.authenticate] }, async (request, reply) => {
    await ctrl.markAllNotificationsRead(request.user.id);
    return reply.send(ok({ message: 'All marked as read' }));
  });

  app.patch('/me/notifications/:id/read', { preHandler: [app.authenticate] }, async (request, reply) => {
    await ctrl.markNotificationRead((request.params as Record<string, string>)['id']!, request.user.id);
    return reply.send(ok({ message: 'Marked as read' }));
  });

  // SUPER_ADMIN routes
  app.get('/', { preHandler: [app.authenticate, requireRoles('SUPER_ADMIN')] }, async (request, reply) => {
    const q = request.query as Record<string, string>;
    const result = await ctrl.listUsers({
      page: Number(q['page'] ?? 1), limit: Number(q['limit'] ?? 20),
      search: q['search'], role: q['role'] as Parameters<typeof ctrl.listUsers>[0]['role'],
      isVerified: q['isVerified'] === 'true' ? true : q['isVerified'] === 'false' ? false : undefined,
    });
    return reply.send(paginated(result.users, result.meta));
  });

  app.get('/:id', { preHandler: [app.authenticate, requireRoles('SUPER_ADMIN')] }, async (request, reply) => {
    const user = await ctrl.getUserById((request.params as Record<string, string>)['id']!);
    return reply.send(ok(user));
  });

  app.patch('/:id/role', { preHandler: [app.authenticate, requireRoles('SUPER_ADMIN')] }, async (request, reply) => {
    const { role } = roleSchema.parse(request.body);
    const user = await ctrl.changeRole((request.params as Record<string, string>)['id']!, role, request.user.id, request);
    return reply.send(ok(user));
  });

  app.delete('/:id', { preHandler: [app.authenticate, requireRoles('SUPER_ADMIN')] }, async (request, reply) => {
    await ctrl.softDeleteUser((request.params as Record<string, string>)['id']!, request.user.id, request);
    return reply.status(200).send(ok({ message: 'User deleted' }));
  });

  app.post('/:id/restore', { preHandler: [app.authenticate, requireRoles('SUPER_ADMIN')] }, async (request, reply) => {
    await ctrl.restoreUser((request.params as Record<string, string>)['id']!, request.user.id, request);
    return reply.send(ok({ message: 'User restored' }));
  });
}
