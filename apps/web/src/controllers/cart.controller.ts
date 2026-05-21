'use server';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

function authHeader() {
  const token = cookies().get('access_token')?.value;
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

export async function addToCart(productId: string, variantId: string | null, quantity: number) {
  const res = await fetch(`${API}/api/v1/cart/items`, {
    method: 'POST', headers: authHeader(),
    body: JSON.stringify({ productId, variantId, quantity }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? 'Failed to add to cart');
  }
  revalidatePath('/cart');
}

export async function updateCartItem(itemId: string, quantity: number) {
  await fetch(`${API}/api/v1/cart/items/${itemId}`, {
    method: 'PATCH', headers: authHeader(), body: JSON.stringify({ quantity }),
  });
  revalidatePath('/cart');
}

export async function removeCartItem(itemId: string) {
  await fetch(`${API}/api/v1/cart/items/${itemId}`, { method: 'DELETE', headers: authHeader() });
  revalidatePath('/cart');
}

export async function clearCart() {
  await fetch(`${API}/api/v1/cart`, { method: 'DELETE', headers: authHeader() });
  revalidatePath('/cart');
}

export async function submitReview(data: { productId: string; orderId: string; rating: number; title?: string; body?: string }) {
  const res = await fetch(`${API}/api/v1/reviews`, {
    method: 'POST', headers: authHeader(), body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? 'Failed to submit review');
  }
  revalidatePath(`/products/${data.productId}`);
}

export async function markHelpful(reviewId: string) {
  await fetch(`${API}/api/v1/reviews/${reviewId}/helpful`, { method: 'POST', headers: authHeader() });
}

export async function createAddress(data: Record<string, string>) {
  const res = await fetch(`${API}/api/v1/customers/me/addresses`, {
    method: 'POST', headers: authHeader(), body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to save address');
  revalidatePath('/checkout');
  revalidatePath('/account');
}

export async function checkout(data: {
  addressId: string;
  paymentMethod: 'STRIPE' | 'PAYFAST';
  customerNote?: string;
  appBaseUrl?: string;
}) {
  const res = await fetch(`${API}/api/v1/orders`, {
    method: 'POST', headers: authHeader(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? 'Checkout failed');
  }
  const json = await res.json();
  return json.data as { orders: Array<{ id: string; orderNumber: string; total: number }>; paymentIntent?: { clientSecret: string }; payfastParams?: { url: string; params: Record<string, string> } };
}
