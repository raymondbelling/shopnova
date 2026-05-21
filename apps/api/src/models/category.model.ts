import type { PrismaClient, Prisma } from '@shopnova/db';
import { BaseRepository } from './_base.model.js';

export class CategoryModel extends BaseRepository {
  constructor(db: PrismaClient) { super(db); }

  async findTree() {
    return this.db.category.findMany({
      where: { parentId: null, isActive: true },
      include: {
        children: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async findBySlug(slug: string) {
    return this.db.category.findFirst({
      where: { slug, isActive: true },
      include: { parent: { select: { name: true, slug: true } }, children: { where: { isActive: true } } },
    });
  }

  async findById(id: string) {
    return this.db.category.findUnique({ where: { id } });
  }

  async findMany(opts: { page?: number; limit?: number; parentId?: string | null } = {}) {
    const { page = 1, limit = 50 } = opts;
    const { skip, take } = this.paginate(page, limit);
    const where: Prisma.CategoryWhereInput = {
      isActive: true,
      ...(opts.parentId !== undefined && { parentId: opts.parentId }),
    };
    const [categories, total] = await Promise.all([
      this.db.category.findMany({ where, skip, take, orderBy: { sortOrder: 'asc' } }),
      this.db.category.count({ where }),
    ]);
    return { categories, meta: this.buildMeta(total, page, limit) };
  }

  async create(data: Prisma.CategoryCreateInput) {
    return this.db.category.create({ data });
  }

  async update(id: string, data: Prisma.CategoryUpdateInput) {
    return this.db.category.update({ where: { id }, data });
  }

  async delete(id: string) {
    return this.db.category.update({ where: { id }, data: { isActive: false } });
  }

  async slugExists(slug: string) {
    return (await this.db.category.count({ where: { slug } })) > 0;
  }
}
