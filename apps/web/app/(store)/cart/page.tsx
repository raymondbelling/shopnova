'use client';
import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import Image from 'next/image';

interface CartItem {
  id: string; quantity: number; lineTotal: number;
  product: { id: string; name: string; slug: string; price: string; stock: number; images: Array<{ url: string }> };
  variant: { id: string; name: string; value: string; priceModifier: string } | null;
}

interface CartData {
  id: string; items: CartItem[]; subtotal: number; itemCount: number;
}

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

async function apiFetch(path: string, method = 'GET', body?: object) {
  const res = await fetch(`${API}${path}`, {
    method, credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error('Request failed');
  return res.json();
}

export default function CartPage() {
  const [cart, setCart] = useState<CartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [deliveryFee] = useState(65); // Default delivery fee

  async function loadCart() {
    try {
      const json = await apiFetch('/api/v1/cart');
      setCart(json.data ?? json);
    } catch { setCart(null); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadCart(); }, []);

  async function updateQty(itemId: string, quantity: number) {
    if (quantity < 1) return removeItem(itemId);
    startTransition(async () => {
      await apiFetch(`/api/v1/cart/items/${itemId}`, 'PATCH', { quantity });
      await loadCart();
    });
  }

  async function removeItem(itemId: string) {
    startTransition(async () => {
      await apiFetch(`/api/v1/cart/items/${itemId}`, 'DELETE');
      await loadCart();
    });
  }

  async function clearCart() {
    startTransition(async () => {
      await apiFetch('/api/v1/cart', 'DELETE');
      await loadCart();
    });
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-brand border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-4">🛒</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h1>
        <p className="text-gray-500 mb-6">Looks like you haven't added anything to your cart yet.</p>
        <Link href="/search" className="bg-brand text-white font-semibold px-6 py-3 rounded-xl hover:bg-brand-dark transition">
          Start Shopping
        </Link>
      </div>
    );
  }

  const total = (cart.subtotal ?? 0) + deliveryFee;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Shopping Cart ({cart.itemCount} items)</h1>
        <button onClick={clearCart} disabled={isPending}
          className="text-sm text-red-500 hover:text-red-700 transition">
          Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Items */}
        <div className="lg:col-span-2 space-y-3">
          {cart.items.map(item => (
            <div key={item.id} className="bg-white rounded-xl border border-gray-100 p-4 flex gap-4">
              {/* Image */}
              <div className="w-20 h-20 rounded-lg bg-gray-50 overflow-hidden shrink-0">
                {item.product.images[0]
                  ? <img src={item.product.images[0].url} alt={item.product.name}
                      className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center text-2xl">📦</div>
                }
              </div>

              {/* Details */}
              <div className="flex-1 min-w-0">
                <Link href={`/products/${item.product.slug}`}
                  className="font-medium text-gray-900 hover:text-brand transition line-clamp-2 text-sm">
                  {item.product.name}
                </Link>
                {item.variant && (
                  <p className="text-xs text-gray-500 mt-0.5">{item.variant.name}: {item.variant.value}</p>
                )}
                <p className="text-sm font-bold text-gray-900 mt-1">
                  R {(Number(item.product.price) + Number(item.variant?.priceModifier ?? 0)).toFixed(2)}
                </p>
              </div>

              {/* Quantity + remove */}
              <div className="flex flex-col items-end gap-2 shrink-0">
                <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
                  <button onClick={() => updateQty(item.id, item.quantity - 1)}
                    className="w-8 h-8 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition">−</button>
                  <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                  <button onClick={() => updateQty(item.id, item.quantity + 1)}
                    disabled={item.quantity >= item.product.stock}
                    className="w-8 h-8 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition disabled:opacity-40">+</button>
                </div>
                <p className="text-sm font-bold text-brand">R {Number(item.lineTotal).toFixed(2)}</p>
                <button onClick={() => removeItem(item.id)}
                  className="text-xs text-red-400 hover:text-red-600 transition">Remove</button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-gray-100 p-5 sticky top-24">
            <h2 className="font-bold text-gray-900 mb-4">Order Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>R {Number(cart.subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery Fee</span>
                <span>R {deliveryFee.toFixed(2)}</span>
              </div>
              <div className="border-t border-gray-100 pt-2 flex justify-between font-bold text-gray-900 text-base">
                <span>Total</span>
                <span>R {total.toFixed(2)}</span>
              </div>
            </div>

            <Link href="/checkout"
              className="mt-5 block w-full bg-brand text-white text-center font-semibold py-3 rounded-xl hover:bg-brand-dark transition">
              Proceed to Checkout
            </Link>
            <Link href="/search"
              className="mt-2 block w-full text-center text-sm text-gray-500 hover:text-gray-700 transition py-2">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
