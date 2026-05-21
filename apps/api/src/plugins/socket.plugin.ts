import fp from 'fastify-plugin';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

declare module 'fastify' {
  interface FastifyInstance { io: Server; }
}

export const socketPlugin = fp(async (app) => {
  const io = new Server(app.server, {
    cors: { origin: env.CORS_ORIGINS.split(','), credentials: true },
    transports: ['websocket', 'polling'],
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth['token'] as string | undefined;
    if (!token) return next(new Error('Authentication required'));
    try {
      const payload = jwt.verify(token, env.JWT_SECRET) as { sub: string; role: string };
      socket.data['userId'] = payload.sub;
      socket.data['role'] = payload.role;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data['userId'] as string;
    socket.join(`user:${userId}`);
    if (socket.data['role'] === 'DELIVERY') socket.join('delivery:pool');
    socket.on('disconnect', () => {});
  });

  app.decorate('io', io);
  app.addHook('onClose', async () => { io.close(); });
});
