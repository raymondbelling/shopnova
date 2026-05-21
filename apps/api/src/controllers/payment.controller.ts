import type { PrismaClient } from '@shopnova/db';
import type { Server } from 'socket.io';
import { OrderController } from './order.controller.js';

export class PaymentController {
  private orderCtrl: OrderController;

  constructor(db: PrismaClient, io: Server) {
    this.orderCtrl = new OrderController(db, io);
  }

  async handleStripeWebhook(payload: Buffer, sig: string) {
    return this.orderCtrl.handleStripeWebhook(payload, sig);
  }

  async handlePayfastItn(params: Record<string, string>) {
    return this.orderCtrl.handlePayfastItn(params);
  }
}
