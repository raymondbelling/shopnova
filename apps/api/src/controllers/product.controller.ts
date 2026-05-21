import type { PrismaClient } from '@shopnova/db';
import type { Redis } from 'ioredis';
import { ProductModel, type ProductListOptions } from '../models/product.model.js';
import { NotFoundError, ForbiddenError, ConflictError } from '../lib/errors.js';
import { uniqueSlug } from '../lib/slugify.js';
import { createNotification } from '../services/notification.service.js';
import { logAudit } from '../services/audit.service.js';
import type { FastifyRequest } from 'fastify';

export interface CreateProductInput {
  categoryId: string;
  name: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  cost?: number;
  sku: string;
  barcode?: string;
  stock: number;
  lowStockThreshold?: number;
  weight?: number;
  dimensions?: { length: number; width: number; height: number };
  isFeatured?: boolean;
  tags?: string[];
  images: Array<{ url: string; altText?: string; sortOrder: number; isPrimary: boolean }>;
  variants?: Array<{ type: string; name: string; value: string; priceModifier?: number; stock: number; sku: string }>;
}

export class ProductController {
  private productModel: ProductModel;

  constructor(private readonly db: PrismaClient, private readonly redis: Redis) {
    this.productModel = new ProductModel(db);
  }

  async list(opts: ProductListOptions & { search?: string }) {
    if (opts.search?.trim()) return this.productModel.searchByText(opts.search.trim(), opts);
    return this.productModel.findMany(opts);
  }

  async getBySlug(slug: string) {
    const product = await this.productModel.findBySlug(slug);
    if (!product) throw new NotFoundError('Product');
    this.redis.zincrby('product:views', 1, product.id).catch(() => {});
    const related = await this.productModel.findMany({ categorySlug: product.category.slug, isPublished: true, limit: 8 });
    return { ...product, related: related.products.filter(p => p.id !== product.id).slice(0, 4) };
  }

  async create(vendorId: string, vendorUserId: string, input: CreateProductInput, request: FastifyRequest) {
    const skuExists = await this.db.product.count({ where: { sku: input.sku } });
    if (skuExists) throw new ConflictError(`SKU "${input.sku}" already exists`);

    const slug = await uniqueSlug(input.name, (s) => this.productModel.slugExists(s), vendorId.slice(0, 4));

    const product = await this.db.$transaction(async (tx) => {
      return tx.product.create({
        data: {
          vendorId, categoryId: input.categoryId, name: input.name, slug,
          description: input.description, price: input.price,
          compareAtPrice: input.compareAtPrice, cost: input.cost,
          sku: input.sku, barcode: input.barcode, stock: input.stock,
          lowStockThreshold: input.lowStockThreshold ?? 5,
          weight: input.weight, dimensions: input.dimensions,
          isPublished: false,
          isFeatured: input.isFeatured ?? false,
          tags: input.tags ?? [],
          images: { create: input.images },
          variants: input.variants ? { create: input.variants } : undefined,
        },
        include: { images: true, variants: true },
      });
    });

    await logAudit(this.db, { userId: vendorUserId, action: 'PRODUCT_CREATED', resource: 'Product', resourceId: product.id, after: { name: product.name, sku: product.sku }, request });
    return product;
  }

  async update(productId: string, vendorId: string | null, input: Partial<CreateProductInput>, request: FastifyRequest) {
    const product = await this.productModel.findById(productId);
    if (!product) throw new NotFoundError('Product');
    if (vendorId && product.vendorId !== vendorId) throw new ForbiddenError('You do not own this product');

    return this.db.$transaction(async (tx) => {
      if (input.images) {
        await tx.productImage.deleteMany({ where: { productId } });
        await tx.productImage.createMany({ data: input.images.map(img => ({ ...img, productId })) });
      }
      if (input.variants) {
        await tx.productVariant.deleteMany({ where: { productId } });
        await tx.productVariant.createMany({ data: input.variants.map(v => ({ ...v, productId })) });
      }
      const { images: _i, variants: _v, ...rest } = input;
      return tx.product.update({ where: { id: productId }, data: rest, include: { images: true, variants: true } });
    });
  }

  async togglePublish(productId: string, vendorId: string, request: FastifyRequest) {
    const product = await this.productModel.findById(productId);
    if (!product) throw new NotFoundError('Product');
    if (product.vendorId !== vendorId) throw new ForbiddenError('Not your product');
    if (!product.isPublished && (product.images.length === 0 || product.stock < 1)) {
      throw new ConflictError('Product must have at least 1 image and stock > 0 before publishing');
    }
    return this.productModel.update(productId, { isPublished: !product.isPublished });
  }

  async updateStock(productId: string, vendorId: string | null, qty: number, reason: string | undefined, request: FastifyRequest) {
    const product = await this.productModel.findById(productId);
    if (!product) throw new NotFoundError('Product');
    if (vendorId && product.vendorId !== vendorId) throw new ForbiddenError('Not your product');
    if (qty < 0) throw new ConflictError('Stock cannot be negative');

    const before = { stock: product.stock };
    await this.productModel.update(productId, { stock: qty });

    await logAudit(this.db, { userId: request.user?.id, action: 'STOCK_UPDATED', resource: 'Product', resourceId: productId, before, after: { stock: qty }, request });

    if (qty <= product.lowStockThreshold) {
      const vendor = await this.db.vendor.findUnique({ where: { id: product.vendorId }, select: { userId: true } });
      if (vendor) {
        await createNotification(this.db, {
          userId: vendor.userId,
          type: 'LOW_STOCK',
          title: 'Low Stock Alert',
          body: `"${product.name}" has only ${qty} units remaining`,
          data: { productId },
        });
      }
    }
    return this.productModel.findById(productId);
  }

  async softDelete(productId: string, vendorId: string | null, request: FastifyRequest) {
    const product = await this.productModel.findById(productId);
    if (!product) throw new NotFoundError('Product');
    if (vendorId && product.vendorId !== vendorId) throw new ForbiddenError('Not your product');

    const activeOrders = await this.db.order.count({
      where: { items: { some: { productId } }, status: { notIn: ['DELIVERED', 'CANCELLED', 'REFUNDED'] } },
    });
    if (activeOrders > 0) throw new ConflictError('Cannot delete product with active orders');

    await this.productModel.softDelete(productId);
    await logAudit(this.db, { userId: request.user?.id, action: 'PRODUCT_DELETED', resource: 'Product', resourceId: productId, request });
  }

  async getVendorInventorySummary(vendorId: string) {
    const [total, published, outOfStock] = await Promise.all([
      this.db.product.count({ where: { vendorId, deletedAt: null } }),
      this.db.product.count({ where: { vendorId, isPublished: true, deletedAt: null } }),
      this.db.product.count({ where: { vendorId, stock: 0, deletedAt: null } }),
    ]);
    return { total, published, draft: total - published, outOfStock };
  }
}
