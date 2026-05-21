import type { Server } from 'socket.io';

export const socketService = {
  emitToUser(io: Server, userId: string, event: string, data: unknown) {
    io.to(`user:${userId}`).emit(event, data);
  },

  emitOrderUpdate(io: Server, customerId: string, vendorUserId: string, event: string, data: unknown) {
    io.to(`user:${customerId}`).emit(event, data);
    io.to(`user:${vendorUserId}`).emit(event, data);
  },

  emitDeliveryLocation(io: Server, customerId: string, lat: number, lng: number, orderId: string) {
    io.to(`user:${customerId}`).emit('delivery:location_update', { lat, lng, orderId });
  },
};
