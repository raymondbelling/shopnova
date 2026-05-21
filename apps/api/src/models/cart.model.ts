import type { PrismaClient } from '@shopnova/db';
import { BaseRepository } from './_base.model.js';

export class CartModel extends BaseRepository {
  constructor(db: PrismaClient) { super(db); }

  async findByCustomerId(customerId: string) {
    return this.db.cart.findUnique({
      where: { customerId },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true, name: true, slug: true, price: true, stock: true,
                isPublished: true, deletedAt: true,
                images: { where: { isPrimary: true }, take: 1 },
                vendor: { select: { storeName: true, storeSlug: true } },
              },
            },
            variant: { select: { id: true, name: true, value: true, priceModifier: true, stock: true } },
          },
          orderBy: { addedAt: 'asc' },
        },
      },
    });
  }

  async upsert(customerId: string) {
    return this.db.cart.upsert({
      where: { customerId },
      create: { customerId },
      update: {},
    });
  }

  async addItem(cartId: string, productId: string, variantId: string | null, quantity: number) {
    return this.db.cartItem.upsert({
      where: { cartId_productId_variantId: { cartId, productId, variantId: variantId ?? '' } },
      create: { cartId, productId, variantId, quantity },
      update: { quantity: { increment: quantity } },
    });
  }

  async updateItem(itemId: string, quantity: number) {
    if (quantity <= 0) return this.db.cartItem.delete({ where: { id: itemId } });
    return this.db.cartItem.update({ where: { id: itemId }, data: { quantity } });
  }

  async removeItem(itemId: string) {
    return this.db.cartItem.delete({ where: { id: itemId } });
  }

  async clearCart(cartId: string) {
    return this.db.cartItem.deleteMany({ where: { cartId } });
  }
}
