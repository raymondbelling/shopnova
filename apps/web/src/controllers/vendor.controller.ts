'use server';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

function authHeader() {
  const token = cookies().get('access_token')?.value;
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

export async function createProduct(data: Record<string, unknown>) {
  const res = await fetch(`${API}/api/v1/products`, {
    method: 'POST', headers: authHeader(), body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? 'Failed to create product');
  }
  revalidatePath('/vendor/products');
  return res.json();
}

export async function updateProduct(productId: string, data: Record<string, unknown>) {
  const res = await fetch(`${API}/api/v1/products/${productId}`, {
    method: 'PATCH', headers: authHeader(), body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update product');
  revalidatePath('/vendor/products');
}

export async function togglePublish(productId: string) {
  await fetch(`${API}/api/v1/products/${productId}/publish`, {
    method: 'PATCH', headers: authHeader(),
  });
  revalidatePath('/vendor/products');
}

export async function deleteProduct(productId: string) {
  await fetch(`${API}/api/v1/products/${productId}`, { method: 'DELETE', headers: authHeader() });
  revalidatePath('/vendor/products');
}

export async function updateStock(productId: string, stock: number, reason?: string) {
  await fetch(`${API}/api/v1/products/${productId}/stock`, {
    method: 'PATCH', headers: authHeader(), body: JSON.stringify({ stock, reason }),
  });
  revalidatePath('/vendor/products');
}

export async function updateOrderStatus(orderId: string, status: string, note?: string) {
  await fetch(`${API}/api/v1/orders/${orderId}/status`, {
    method: 'PATCH', headers: authHeader(), body: JSON.stringify({ status, note }),
  });
  revalidatePath('/vendor/orders');
}

export async function updateStore(data: { storeName?: string; description?: string; logoUrl?: string; bannerUrl?: string }) {
  const res = await fetch(`${API}/api/v1/vendors/my-store`, {
    method: 'PATCH', headers: authHeader(), body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update store');
  revalidatePath('/vendor/settings');
}

export async function replyToReview(reviewId: string, reply: string) {
  await fetch(`${API}/api/v1/reviews/${reviewId}/reply`, {
    method: 'POST', headers: authHeader(), body: JSON.stringify({ reply }),
  });
  revalidatePath('/vendor/reviews');
}
