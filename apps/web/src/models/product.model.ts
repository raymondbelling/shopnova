import { serverFetch, serverFetchPaginated } from './api';

export interface ProductRecord {
  id: string; name: string; slug: string; description: string;
  price: string; compareAtPrice: string | null; sku: string;
  stock: number; lowStockThreshold: number; isPublished: boolean;
  isFeatured: boolean; tags: string[];
  category: { id: string; name: string; slug: string };
  images: Array<{ id: string; url: string; altText: string | null; sortOrder: number; isPrimary: boolean }>;
  variants: Array<{ id: string; type: string; name: string; value: string; priceModifier: string; stock: number; sku: string; isActive: boolean }>;
  averageRating: string; reviewCount: number; totalViews: number;
  vendor: { storeName: string; storeSlug: string };
  createdAt: string;
}

export async function fetchVendorProducts(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return serverFetchPaginated<ProductRecord>(`/api/v1/products?${qs}`);
}

export async function fetchProduct(slug: string) {
  return serverFetch<ProductRecord>(`/api/v1/products/${slug}`);
}

export async function fetchCategories() {
  return serverFetch<Array<{ id: string; name: string; slug: string; children: Array<{ id: string; name: string; slug: string }> }>>('/api/v1/categories');
}
