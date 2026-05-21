import { serverFetch, serverFetchPaginated } from './api';

export interface ProductCard {
  id: string; name: string; slug: string; price: string;
  compareAtPrice: string | null; averageRating: string; reviewCount: number;
  stock: number; isFeatured: boolean;
  images: Array<{ url: string; altText: string | null; isPrimary: boolean }>;
  vendor: { storeName: string; storeSlug: string };
  category: { id: string; name: string; slug: string };
}

export interface ProductDetail extends ProductCard {
  description: string; sku: string; lowStockThreshold: number; tags: string[];
  variants: Array<{ id: string; type: string; name: string; value: string; priceModifier: string; stock: number; isActive: boolean }>;
}

export interface CartItem {
  id: string; quantity: number; lineTotal: number;
  product: { id: string; name: string; slug: string; price: string; stock: number; isPublished: boolean; deletedAt: string | null; images: Array<{ url: string }> };
  variant: { id: string; name: string; value: string; priceModifier: string } | null;
}

export interface CartData {
  id: string; items: CartItem[]; subtotal: number; itemCount: number;
}

export async function fetchProducts(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return serverFetchPaginated<ProductCard>(`/api/v1/products?${qs}`);
}

export async function fetchProductBySlug(slug: string) {
  return serverFetch<ProductDetail>(`/api/v1/products/${slug}`);
}

export async function fetchCart(): Promise<CartData> {
  return serverFetch<CartData>('/api/v1/cart');
}
