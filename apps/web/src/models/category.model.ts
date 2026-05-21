import { serverFetch } from './api';

export interface CategoryNode {
  id: string; name: string; slug: string; imageUrl: string | null;
  _count?: { products: number };
  children: CategoryNode[];
}

export async function fetchCategoryTree(): Promise<CategoryNode[]> {
  return serverFetch<CategoryNode[]>('/api/v1/categories');
}

export async function fetchCategory(slug: string) {
  return serverFetch<CategoryNode & { parent: { name: string; slug: string } | null }>(`/api/v1/categories/${slug}`);
}
