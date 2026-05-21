import type { PrismaClient } from '@shopnova/db';
import { CartModel } from '../models/cart.model.js';
import { NotFoundError, ConflictError } from '../lib/errors.js';

export class CartController {
  private cartModel: CartModel;

  constructor(private readonly db: PrismaClient) {
    this.cartModel = new CartModel(db);
  }

  async getCart(customerId: string) {
    await this.cartModel.upsert(customerId);
    const cart = await this.cartModel.findByCustomerId(customerId);
    if (!cart) throw new NotFoundError('Cart');

    let subtotal = 0;
    const items = cart.items.map(item => {
      const linePrice = (Number(item.product.price) + Number(item.variant?.priceModifier ?? 0)) * item.quantity;
      subtotal += linePrice;
      return { ...item, lineTotal: linePrice };
    });

    return { ...cart, items, subtotal, itemCount: items.reduce((sum, i) => sum + i.quantity, 0) };
  }

  async addItem(customerId: string, productId: string, variantId: string | null, quantity: number) {
    const product = await this.db.product.findFirst({ where: { id: productId, isPublished: true, deletedAt: null } });
    if (!product) throw new NotFoundError('Product');

    const variant = variantId
      ? await this.db.productVariant.findFirst({ where: { id: variantId, productId, isActive: true } })
      : null;
    if (variantId && !variant) throw new NotFoundError('Variant');

    const availableStock = variant ? variant.stock : product.stock;
    if (availableStock < quantity) throw new ConflictError(`Only ${availableStock} units available`);

    const cart = await this.cartModel.upsert(customerId);
    return this.cartModel.addItem(cart.id, productId, variantId, quantity);
  }

  async updateItem(customerId: string, itemId: string, quantity: number) {
    const cart = await this.db.cart.findUnique({
      where: { customerId },
      include: { items: { where: { id: itemId } } },
    });
    if (!cart || !cart.items[0]) throw new NotFoundError('Cart item');
    return this.cartModel.updateItem(itemId, quantity);
  }

  async removeItem(customerId: string, itemId: string) {
    const cart = await this.db.cart.findUnique({ where: { customerId } });
    if (!cart) throw new NotFoundError('Cart');
    return this.cartModel.removeItem(itemId);
  }

  async clear(customerId: string) {
    const cart = await this.db.cart.findUnique({ where: { customerId } });
    if (!cart) throw new NotFoundError('Cart');
    return this.cartModel.clearCart(cart.id);
  }

  async validate(customerId: string) {
    const cart = await this.cartModel.findByCustomerId(customerId);
    if (!cart || cart.items.length === 0) return { valid: false, issues: ['Cart is empty'], items: [] };

    const issues: string[] = [];
    for (const item of cart.items) {
      if (!item.product.isPublished || item.product.deletedAt) {
        issues.push(`"${item.product.name}" is no longer available`);
      } else if (item.product.stock < item.quantity) {
        issues.push(`"${item.product.name}" has only ${item.product.stock} units in stock`);
      }
    }
    return { valid: issues.length === 0, issues, itemCount: cart.items.length };
  }
}
