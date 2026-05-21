import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { getServerUser } from '@/src/controllers/auth.controller';
import { serverFetch } from '@/src/models/api';
import type { OrderRecord } from '@/src/models/order.model';

const STATUS_COLORS: Record<string, string> = {
  PENDING:    'bg-gray-100 text-gray-600',
  CONFIRMED:  'bg-blue-100 text-blue-700',
  PROCESSING: 'bg-yellow-100 text-yellow-700',
  SHIPPED:    'bg-indigo-100 text-indigo-700',
  DELIVERED:  'bg-green-100 text-green-700',
  CANCELLED:  'bg-red-100 text-red-700',
};

const STATUS_TIMELINE = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

interface OrderDetail extends OrderRecord {
  statusHistory?: Array<{ status: string; createdAt: string; note?: string }>;
  deliveryAddressSnapshot?: Record<string, string>;
}

export default async function OrderDetailPage({ params }: { params: { id: string } }) {
  const user = await getServerUser();
  if (!user) redirect('/login');

  let order: OrderDetail;
  try {
    order = await serverFetch<OrderDetail>(`/api/v1/orders/${params.id}`);
  } catch {
    notFound();
  }

  const isShipped = order.status === 'SHIPPED';
  const addr = order.deliveryAddressSnapshot as Record<string, string> | null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Link href="/orders" className="text-sm text-brand hover:underline">← My Orders</Link>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Order #{order.orderNumber}</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Placed on {new Date(order.createdAt).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="text-right">
          <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${STATUS_COLORS[order.status] ?? 'bg-gray-100 text-gray-600'}`}>
            {order.status}
          </span>
          <p className="text-xs text-gray-500 mt-1">{order.vendor?.storeName}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">

          {/* Items */}
          <section className="bg-white rounded-xl border border-gray-100 p-5">
            <h2 className="font-bold text-gray-900 mb-4">Items Ordered</h2>
            <div className="space-y-4 divide-y divide-gray-50">
              {order.items?.map(item => {
                const snapshot = item.productSnapshot as {
                  name?: string; price?: string | number;
                  images?: Array<{ url: string }>; variantValue?: string;
                };
                return (
                  <div key={item.id} className="flex items-center gap-3 pt-4 first:pt-0">
                    <div className="w-14 h-14 rounded-lg bg-gray-50 overflow-hidden shrink-0">
                      {snapshot?.images?.[0]
                        ? <img src={snapshot.images[0].url} alt="" className="w-full h-full object-cover" />
                        : <div className="w-full h-full flex items-center justify-center text-xl">📦</div>
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-gray-900">{snapshot?.name ?? 'Product'}</p>
                      {snapshot?.variantValue && (
                        <p className="text-xs text-gray-500">{snapshot.variantValue}</p>
                      )}
                      <p className="text-xs text-gray-500">×{item.quantity} @ R {Number(item.unitPrice).toFixed(2)}</p>
                    </div>
                    <p className="font-bold text-sm text-gray-900 shrink-0">R {Number(item.total).toFixed(2)}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Status timeline */}
          {order.statusHistory && order.statusHistory.length > 0 && (
            <section className="bg-white rounded-xl border border-gray-100 p-5">
              <h2 className="font-bold text-gray-900 mb-4">Order Progress</h2>
              <div className="relative">
                {STATUS_TIMELINE.map((status, idx) => {
                  const historyEntry = order.statusHistory!.find(h => h.status === status);
                  const isReached = STATUS_TIMELINE.indexOf(order.status) >= idx || historyEntry;
                  const isCurrent = order.status === status;
                  return (
                    <div key={status} className="flex items-start gap-3 pb-4 last:pb-0">
                      <div className="flex flex-col items-center">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border-2
                          ${isCurrent ? 'bg-brand border-brand text-white' :
                            isReached ? 'bg-green-500 border-green-500 text-white' :
                            'bg-white border-gray-200 text-gray-400'}`}>
                          {isReached && !isCurrent ? '✓' : idx + 1}
                        </div>
                        {idx < STATUS_TIMELINE.length - 1 && (
                          <div className={`w-0.5 h-6 mt-1 ${isReached ? 'bg-green-300' : 'bg-gray-100'}`} />
                        )}
                      </div>
                      <div className="pt-0.5">
                        <p className={`text-sm font-medium ${isCurrent ? 'text-brand' : isReached ? 'text-gray-900' : 'text-gray-400'}`}>
                          {status}
                        </p>
                        {historyEntry && (
                          <p className="text-xs text-gray-400">{new Date(historyEntry.createdAt).toLocaleString('en-ZA')}</p>
                        )}
                        {historyEntry?.note && (
                          <p className="text-xs text-gray-500 mt-0.5">{historyEntry.note}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Live tracking link */}
          {isShipped && order.delivery && (
            <section className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-indigo-900">Your order is on its way!</p>
                  <p className="text-sm text-indigo-700 mt-0.5">Estimated delivery: within 2 hours</p>
                </div>
                <Link href={`/orders/${order.id}/tracking`}
                  className="bg-indigo-600 text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-indigo-700 transition">
                  Track Live →
                </Link>
              </div>
            </section>
          )}
        </div>

        {/* Summary sidebar */}
        <div className="space-y-5">
          {/* Totals */}
          <section className="bg-white rounded-xl border border-gray-100 p-5">
            <h2 className="font-bold text-gray-900 mb-3 text-sm">Payment Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>R {Number(order.subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery</span>
                <span>R {Number(order.deliveryFee).toFixed(2)}</span>
              </div>
              <div className="border-t border-gray-100 pt-2 flex justify-between font-bold text-gray-900">
                <span>Total</span>
                <span>R {Number(order.total).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-xs text-gray-500 pt-1">
                <span>Payment</span>
                <span>{order.paymentMethod ?? '—'} · <span className={order.paymentStatus === 'PAID' ? 'text-green-600 font-medium' : 'text-yellow-600 font-medium'}>{order.paymentStatus}</span></span>
              </div>
            </div>
          </section>

          {/* Delivery address */}
          {addr && (
            <section className="bg-white rounded-xl border border-gray-100 p-5">
              <h2 className="font-bold text-gray-900 mb-3 text-sm">Delivery Address</h2>
              <div className="text-sm text-gray-600 space-y-0.5">
                {addr['label'] && <p className="font-medium text-gray-900">{addr['label']}</p>}
                {addr['street'] && <p>{addr['street']}</p>}
                {addr['suburb'] && <p>{addr['suburb']}</p>}
                {addr['city'] && <p>{addr['city']}, {addr['province']} {addr['postalCode']}</p>}
              </div>
            </section>
          )}

          {/* Customer note */}
          {order.customerNote && (
            <section className="bg-white rounded-xl border border-gray-100 p-5">
              <h2 className="font-bold text-gray-900 mb-2 text-sm">Your Note</h2>
              <p className="text-sm text-gray-600">{order.customerNote}</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
