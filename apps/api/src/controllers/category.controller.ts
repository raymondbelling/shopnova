import type { PrismaClient } from '@shopnova/db';
import type { Redis } from 'ioredis';
import { NotFoundError, ConflictError } from '../lib/errors.js';
import { slugify } from '../lib/slugify.js';

const CATEGORY_CACHE_KEY = 'categories:tree';
const CACHE_TTL = 600;

export class CategoryController {
  constructor(private readonly db: PrismaClient, private readonly redis: Redis) {}

  async getTree() {
    const cached = await this.redis.get(CATEGORY_CACHE_KEY);
    if (cached) return JSON.parse(cached) as object;

    const categories = await this.db.category.findMany({
      where: { parentId: null, isActive: true },
      include: {
        children: {
          where: { isActive: true },
          include: { children: { where: { isActive: true } } },
          orderBy: { sortOrder: 'asc' },
        },
        _count: { select: { products: { where: { isPublished: true, deletedAt: null } } } },
      },
      orderBy: { sortOrder: 'asc' },
    });

    await this.redis.setex(CATEGORY_CACHE_KEY, CACHE_TTL, JSON.stringify(categories));
    return categories;
  }

  async getBySlug(slug: string) {
    const cat = await this.db.category.findUnique({
      where: { slug },
      include: {
        parent: { select: { name: true, slug: true } },
        children: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
        _count: { select: { products: { where: { isPublished: true, deletedAt: null } } } },
      },
    });
    if (!cat) throw new NotFoundError('Category');
    return cat;
  }

  async create(data: { name: string; slug?: string; description?: string; imageUrl?: string; parentId?: string; sortOrder?: number }) {
    const slug = data.slug ?? slugify(data.name);
    const exists = await this.db.category.count({ where: { slug } });
    if (exists) throw new ConflictError(`Slug "${slug}" already exists`);
    const cat = await this.db.category.create({ data: { ...data, slug } });
    await this.redis.del(CATEGORY_CACHE_KEY);
    return cat;
  }

  async update(id: string, data: Partial<{ name: string; description: string; imageUrl: string; sortOrder: number; isActive: boolean }>) {
    const cat = await this.db.category.update({ where: { id }, data });
    await this.redis.del(CATEGORY_CACHE_KEY);
    return cat;
  }

  async delete(id: string) {
    const [productCount, childCount] = await Promise.all([
      this.db.product.count({ where: { categoryId: id, deletedAt: null } }),
      this.db.category.count({ where: { parentId: id, isActive: true } }),
    ]);
    if (productCount > 0) throw new ConflictError('Category has active products');
    if (childCount > 0) throw new ConflictError('Category has active subcategories');
    await this.db.category.update({ where: { id }, data: { isActive: false } });
    await this.redis.del(CATEGORY_CACHE_KEY);
  }
}
