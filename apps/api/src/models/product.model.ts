import type { PrismaClient, Prisma } from '@shopnova/db';
import { BaseRepository } from './_base.model.js';

const PRODUCT_LIST_SELECT = {
  id: true, name: true, slug: true, price: true, compareAtPrice: true,
  stock: true, isFeatured: true, isPublished: true, averageRating: true,
  reviewCount: true, totalSold: true, createdAt: true,
  images: { where: { isPrimary: true }, take: 1, select: { url: true, altText: true } },
  vendor: { select: { storeName: true, storeSlug: true } },
  category: { select: { name: true, slug: true } },
};

export interface ProductListOptions {
  page?: number;
  limit?: number;
  search?: string;
  categorySlug?: string;
  vendorSlug?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  isFeatured?: boolean;
  tags?: string[];
  sortBy?: 'price_asc'|'price_desc'|'newest'|'rating'|'popular';
  vendorId?: string;
  isPublished?: boolean;
  includeDeleted?: boolean;
}

export class ProductModel extends BaseRepository {
  constructor(db: PrismaClient) { super(db); }

  async findById(id: string) {
    return this.db.product.findFirst({
      where: { id, deletedAt: null },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { where: { isActive: true }, orderBy: { type: 'asc' } },
        vendor: { select: { id: true, storeName: true, storeSlug: true, logoUrl: true } },
        category: { select: { id: true, name: true, slug: true, parent: { select: { name: true, slug: true } } } },
      },
    });
  }

  async findBySlug(slug: string) {
    return this.db.product.findFirst({
      where: { slug, deletedAt: null },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { where: { isActive: true } },
        vendor: { select: { id: true, storeName: true, storeSlug: true, logoUrl: true } },
        category: true,
      },
    });
  }

  async findMany(opts: ProductListOptions = {}) {
    const { page = 1, limit = 20 } = opts;
    const { skip, take } = this.paginate(page, limit);

    const where: Prisma.ProductWhereInput = {
      deletedAt: opts.includeDeleted ? undefined : null,
      isPublished: opts.isPublished !== undefined ? opts.isPublished : (opts.vendorId ? undefined : true),
      ...(opts.vendorId && { vendorId: opts.vendorId }),
      ...(opts.isFeatured !== undefined && { isFeatured: opts.isFeatured }),
      ...(opts.inStock && { stock: { gt: 0 } }),
      ...(opts.minPrice !== undefined && { price: { gte: opts.minPrice } }),
      ...(opts.maxPrice !== undefined && opts.minPrice !== undefined && {
        price: { gte: opts.minPrice, lte: opts.maxPrice },
      }),
      ...(opts.maxPrice !== undefined && opts.minPrice === undefined && {
        price: { lte: opts.maxPrice },
      }),
      ...(opts.tags?.length && { tags: { hasSome: opts.tags } }),
      ...(opts.vendorSlug && { vendor: { storeSlug: opts.vendorSlug, isApproved: true } }),
      ...(opts.categorySlug && {
        OR: [
          { category: { slug: opts.categorySlug } },
          { category: { parent: { slug: opts.categorySlug } } },
        ],
      }),
    };

    const orderBy: Prisma.ProductOrderByWithRelationInput =
      opts.sortBy === 'price_asc'  ? { price: 'asc' }         :
      opts.sortBy === 'price_desc' ? { price: 'desc' }        :
      opts.sortBy === 'rating'     ? { averageRating: 'desc' } :
      opts.sortBy === 'popular'    ? { totalSold: 'desc' }     :
                                     { createdAt: 'desc' };

    const [products, total] = await Promise.all([
      this.db.product.findMany({ where, select: PRODUCT_LIST_SELECT as Prisma.ProductSelect, skip, take, orderBy }),
      this.db.product.count({ where }),
    ]);

    return { products, meta: this.buildMeta(total, page, limit) };
  }

  async searchByText(query: string, opts: ProductListOptions = {}) {
    const { page = 1, limit = 20 } = opts;
    const { skip, take } = this.paginate(page, limit);
    const results = await this.db.$queryRaw<Array<{ id: string; rank: number }>>`
      SELECT id, ts_rank("searchVector", plainto_tsquery('english', ${query})) as rank
      FROM products
      WHERE "searchVector" @@ plainto_tsquery('english', ${query})
        AND "deletedAt" IS NULL AND "isPublished" = true
      ORDER BY rank DESC
      LIMIT ${take} OFFSET ${skip}
    `;
    const totalResult = await this.db.$queryRaw<[{ count: bigint }]>`
      SELECT COUNT(*) FROM products
      WHERE "searchVector" @@ plainto_tsquery('english', ${query})
        AND "deletedAt" IS NULL AND "isPublished" = true
    `;
    const ids = results.map(r => r.id);
    const products = await this.db.product.findMany({ where: { id: { in: ids } }, select: PRODUCT_LIST_SELECT as Prisma.ProductSelect });
    const ordered = ids.map(id => products.find(p => p.id === id)!).filter(Boolean);
    return { products: ordered, meta: this.buildMeta(Number(totalResult[0]?.count ?? 0), page, limit) };
  }

  async create(data: Prisma.ProductCreateInput) {
    return this.db.product.create({ data, include: { images: true, variants: true } });
  }

  async update(id: string, data: Prisma.ProductUpdateInput) {
    return this.db.product.update({ where: { id }, data });
  }

  async softDelete(id: string) {
    return this.db.product.update({ where: { id }, data: { deletedAt: new Date(), isPublished: false } });
  }

  async decrementStock(id: string, qty: number) {
    return this.db.$executeRaw`
      UPDATE products SET stock = stock - ${qty}
      WHERE id = ${id}::uuid AND stock >= ${qty} AND "deletedAt" IS NULL
    `;
  }

  async incrementStock(id: string, qty: number) {
    return this.db.product.update({ where: { id }, data: { stock: { increment: qty } } });
  }

  async updateAverageRating(productId: string) {
    const result = await this.db.review.aggregate({
      where: { productId, isPublished: true },
      _avg: { rating: true },
      _count: { rating: true },
    });
    return this.db.product.update({
      where: { id: productId },
      data: {
        averageRating: result._avg.rating ?? 0,
        reviewCount: result._count.rating,
      },
    });
  }

  async slugExists(slug: string) {
    return (await this.db.product.count({ where: { slug } })) > 0;
  }
}
