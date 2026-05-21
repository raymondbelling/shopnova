'use client';
import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { SA_PROVINCES } from '@/src/models/address.model';

interface AddressRecord {
  id: string; label: string; street: string; suburb: string;
  city: string; province: string; postalCode: string; country: string;
  isDefault: boolean;
}

interface CartItem {
  id: string; quantity: number; lineTotal: number;
  product: { id: string; name: string; price: string; images: Array<{ url: string }> };
  variant: { name: string; value: string; priceModifier: string } | null;
}

interface CartData {
  id: string; items: CartItem[]; subtotal: number; itemCount: number;
}

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

async function apiFetch<T>(path: string, method = 'GET', body?: object): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method, credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? 'Request failed');
  return json.data ?? json;
}

const STEPS = ['Delivery', 'Review', 'Payment'] as const;

export default function CheckoutPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [isPending, startTransition] = useTransition();
  const [addresses, setAddresses] = useState<AddressRecord[]>([]);
  const [cart, setCart] = useState<CartData | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'STRIPE' | 'PAYFAST'>('STRIPE');
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customerNote, setCustomerNote] = useState('');
  const [newAddr, setNewAddr] = useState({
    label: 'Home', street: '', suburb: '', city: '', province: 'GP', postalCode: '',
  });

  useEffect(() => {
    Promise.all([
      apiFetch<AddressRecord[]>('/api/v1/customers/me/addresses').catch(() => []),
      apiFetch<CartData>('/api/v1/cart').catch(() => null),
    ]).then(([addrs, cartData]) => {
      setAddresses(addrs);
      setCart(cartData);
      const defaultAddr = addrs.find(a => a.isDefault) ?? addrs[0];
      if (defaultAddr) setSelectedAddressId(defaultAddr.id);
    });
  }, []);

  async function saveAddress() {
    try {
      const addr = await apiFetch<AddressRecord>('/api/v1/customers/me/addresses', 'POST', newAddr);
      setAddresses(prev => [...prev, addr]);
      setSelectedAddressId(addr.id);
      setShowNewAddress(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to save address');
    }
  }

  async function handlePlaceOrder() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await apiFetch<{
          orders: Array<{ id: string; orderNumber: string }>;
          paymentIntent?: { clientSecret: string };
          payfastParams?: { url: string; params: Record<string, string> };
        }>('/api/v1/orders', 'POST', {
          addressId: selectedAddressId,
          paymentMethod,
          customerNote: customerNote || undefined,
          appBaseUrl: window.location.origin,
        });

        if (paymentMethod === 'PAYFAST' && result.payfastParams) {
          const form = document.createElement('form');
          form.method = 'POST';
          form.action = result.payfastParams.url;
          Object.entries(result.payfastParams.params).forEach(([k, v]) => {
            const input = document.createElement('input');
            input.type = 'hidden'; input.name = k; input.value = v;
            form.appendChild(input);
          });
          document.body.appendChild(form);
          form.submit();
        } else if (paymentMethod === 'STRIPE' && result.paymentIntent?.clientSecret) {
          const orderId = result.orders[0]?.id;
          router.push(`/orders/${orderId}?payment=pending&cs=${result.paymentIntent.clientSecret}`);
        } else {
          const orderId = result.orders[0]?.id;
          router.push(`/orders/${orderId}`);
        }
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Checkout failed. Please try again.');
      }
    });
  }

  const selectedAddress = addresses.find(a => a.id === selectedAddressId);
  const deliveryFee = 65;
  const total = (cart?.subtotal ?? 0) + deliveryFee;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Checkout</h1>

      {/* Step indicator */}
      <div className="flex items-center mb-8">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center">
            <div className={`flex items-center gap-2 ${i <= step ? 'text-brand' : 'text-gray-400'}`}>
              <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold
                ${i < step ? 'bg-brand border-brand text-white' :
                  i === step ? 'border-brand text-brand bg-brand/5' :
                  'border-gray-300 text-gray-400'}`}>
                {i < step ? '✓' : i + 1}
              </div>
              <span className="text-sm font-medium hidden sm:block">{s}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`h-0.5 w-12 sm:w-20 mx-2 ${i < step ? 'bg-brand' : 'bg-gray-200'}`} />
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-5">

          {/* Step 1 — Address */}
          {step === 0 && (
            <div className="bg-white rounded-xl border border-gray-100 p-6">
              <h2 className="font-bold text-gray-900 mb-4">Delivery Address</h2>

              {addresses.length > 0 && (
                <div className="space-y-3 mb-4">
                  {addresses.map(addr => (
                    <label key={addr.id}
                      className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition
                        ${selectedAddressId === addr.id ? 'border-brand bg-brand/5' : 'border-gray-200 hover:border-gray-300'}`}>
                      <input type="radio" name="address" value={addr.id}
                        checked={selectedAddressId === addr.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="mt-0.5 accent-brand" />
                      <div>
                        <p className="font-medium text-sm text-gray-900">{addr.label}</p>
                        <p className="text-xs text-gray-500">{addr.street}, {addr.suburb && `${addr.suburb}, `}{addr.city}, {addr.province} {addr.postalCode}</p>
                        {addr.isDefault && <span className="text-xs text-brand font-medium">Default</span>}
                      </div>
                    </label>
                  ))}
                </div>
              )}

              <button onClick={() => setShowNewAddress(o => !o)}
                className="text-sm text-brand hover:underline">
                {showNewAddress ? '− Cancel' : '+ Add New Address'}
              </button>

              {showNewAddress && (
                <div className="mt-4 space-y-3 p-4 bg-gray-50 rounded-xl">
                  {(['label', 'street', 'suburb', 'city', 'postalCode'] as const).map(field => (
                    <div key={field}>
                      <label className="block text-xs font-medium text-gray-700 mb-1 capitalize">{field}</label>
                      <input type="text" value={newAddr[field]}
                        onChange={e => setNewAddr(p => ({ ...p, [field]: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
                    </div>
                  ))}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Province</label>
                    <select value={newAddr.province}
                      onChange={e => setNewAddr(p => ({ ...p, province: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand">
                      {SA_PROVINCES.map(p => <option key={p.code} value={p.code}>{p.name}</option>)}
                    </select>
                  </div>
                  <button onClick={saveAddress}
                    className="bg-brand text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-brand-dark transition">
                    Save Address
                  </button>
                </div>
              )}

              {error && <p className="text-sm text-red-500 mt-3">{error}</p>}

              <button onClick={() => { if (selectedAddressId) setStep(1); }}
                disabled={!selectedAddressId}
                className="mt-5 w-full bg-brand text-white font-semibold py-3 rounded-xl hover:bg-brand-dark transition disabled:opacity-50">
                Continue to Review →
              </button>
            </div>
          )}

          {/* Step 2 — Review */}
          {step === 1 && (
            <div className="bg-white rounded-xl border border-gray-100 p-6">
              <h2 className="font-bold text-gray-900 mb-4">Review Your Order</h2>

              {selectedAddress && (
                <div className="mb-4 p-3 bg-gray-50 rounded-lg text-sm">
                  <p className="font-medium text-gray-700">Delivering to: {selectedAddress.label}</p>
                  <p className="text-gray-500">{selectedAddress.street}, {selectedAddress.city}, {selectedAddress.province}</p>
                </div>
              )}

              <div className="space-y-3 mb-4">
                {cart?.items.map(item => (
                  <div key={item.id} className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-gray-50 overflow-hidden shrink-0">
                      {item.product.images[0]
                        ? <img src={item.product.images[0].url} alt="" className="w-full h-full object-cover" />
                        : <div className="w-full h-full flex items-center justify-center text-lg">📦</div>
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{item.product.name}</p>
                      {item.variant && <p className="text-xs text-gray-500">{item.variant.name}: {item.variant.value}</p>}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs text-gray-500">×{item.quantity}</p>
                      <p className="text-sm font-bold text-gray-900">R {Number(item.lineTotal).toFixed(2)}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Order Note (optional)</label>
                <textarea rows={2} value={customerNote} onChange={e => setCustomerNote(e.target.value)}
                  placeholder="Any special instructions?"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand resize-none" />
              </div>

              <div className="flex gap-3 mt-5">
                <button onClick={() => setStep(0)}
                  className="flex-1 py-3 rounded-xl border-2 border-gray-200 text-gray-700 font-semibold text-sm hover:border-gray-300 transition">
                  ← Back
                </button>
                <button onClick={() => setStep(2)}
                  className="flex-1 bg-brand text-white font-semibold py-3 rounded-xl hover:bg-brand-dark transition">
                  Continue to Payment →
                </button>
              </div>
            </div>
          )}

          {/* Step 3 — Payment */}
          {step === 2 && (
            <div className="bg-white rounded-xl border border-gray-100 p-6">
              <h2 className="font-bold text-gray-900 mb-4">Payment Method</h2>

              <div className="grid grid-cols-2 gap-3 mb-5">
                {(['STRIPE', 'PAYFAST'] as const).map(method => (
                  <button key={method} onClick={() => setPaymentMethod(method)}
                    className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition
                      ${paymentMethod === method ? 'border-brand bg-brand/5' : 'border-gray-200 hover:border-gray-300'}`}>
                    <span className="text-2xl">{method === 'STRIPE' ? '💳' : '🏦'}</span>
                    <div className="text-center">
                      <p className="font-semibold text-sm text-gray-900">{method === 'STRIPE' ? 'Card' : 'PayFast'}</p>
                      <p className="text-xs text-gray-500">{method === 'STRIPE' ? 'Visa, Mastercard' : 'EFT, ZAR'}</p>
                    </div>
                  </button>
                ))}
              </div>

              {paymentMethod === 'STRIPE' && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-5 text-sm text-blue-800">
                  <p>You'll be redirected to our secure payment page after placing your order.</p>
                </div>
              )}
              {paymentMethod === 'PAYFAST' && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-5 text-sm text-green-800">
                  <p>You'll be redirected to PayFast to complete your EFT payment.</p>
                </div>
              )}

              {error && <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg mb-4">{error}</p>}

              <div className="flex gap-3">
                <button onClick={() => setStep(1)}
                  className="flex-1 py-3 rounded-xl border-2 border-gray-200 text-gray-700 font-semibold text-sm hover:border-gray-300 transition">
                  ← Back
                </button>
                <button onClick={handlePlaceOrder} disabled={isPending}
                  className="flex-1 bg-brand text-white font-bold py-3 rounded-xl hover:bg-brand-dark transition disabled:opacity-60">
                  {isPending ? 'Processing…' : `Place Order — R ${total.toFixed(2)}`}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Order summary sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-gray-100 p-5 sticky top-24">
            <h3 className="font-bold text-gray-900 mb-3 text-sm">Order Summary</h3>
            <div className="space-y-1.5 text-sm mb-3">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal ({cart?.itemCount ?? 0} items)</span>
                <span>R {Number(cart?.subtotal ?? 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery Fee</span>
                <span>R {deliveryFee.toFixed(2)}</span>
              </div>
              <div className="border-t border-gray-100 pt-2 flex justify-between font-bold text-gray-900">
                <span>Total</span>
                <span>R {total.toFixed(2)}</span>
              </div>
            </div>
            {selectedAddress && (
              <div className="text-xs text-gray-500 border-t border-gray-100 pt-3">
                <p className="font-medium text-gray-700 mb-0.5">Delivering to:</p>
                <p>{selectedAddress.label} — {selectedAddress.street}, {selectedAddress.city}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
