import type { FastifyRequest, FastifyReply, preHandlerHookHandler } from 'fastify';
import type { Role } from '@shopnova/types';
import { UnauthorizedError, ForbiddenError } from '../lib/errors.js';

export function requireAuth(): preHandlerHookHandler {
  return async (request: FastifyRequest) => {
    if (!request.user) throw new UnauthorizedError();
  };
}

export function requireRoles(...roles: Role[]): preHandlerHookHandler {
  return async (request: FastifyRequest, _reply: FastifyReply) => {
    if (!request.user) throw new UnauthorizedError();
    if (!roles.includes(request.user.role)) {
      throw new ForbiddenError(`Requires role: ${roles.join(' or ')}`);
    }
  };
}

export function requireOwnerOrRoles(
  getResourceOwnerId: (req: FastifyRequest) => Promise<string | null>,
  ...adminRoles: Role[]
): preHandlerHookHandler {
  return async (request: FastifyRequest, _reply: FastifyReply) => {
    if (!request.user) throw new UnauthorizedError();
    if (adminRoles.includes(request.user.role)) return;
    const ownerId = await getResourceOwnerId(request);
    if (!ownerId || ownerId !== request.user.id) {
      throw new ForbiddenError('You do not own this resource');
    }
  };
}
