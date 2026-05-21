import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getServerUser } from '@/src/controllers/auth.controller';
import { serverFetchPaginated } from '@/src/models/api';
import type { OrderRecord } from '@/src/models/order.model';

const STATUS_COLORS: Record<string, string> = {
  PENDING:    'bg-gray-100 text-gray-600',
  CONFIRMED:  'bg-blue-100 text-blue-700',
  PROCESSING: 'bg-yellow-100 text-yellow-700',
  SHIPPED:    'bg-indigo-100 text-indigo-700',
  DELIVERED:  'bg-green-100 text-green-700',
  CANCELLED:  'bg-red-100 text-red-700',
};

const PAYMENT_COLORS: Record<string, string> = {
  PENDING:   'text-yellow-600',
  PAID:      'text-green-600',
  FAILED:    'text-red-600',
  REFUNDED:  'text-gray-500',
};

export default async function OrdersPage({ searchParams }: { searchParams: { page?: string } }) {
  const user = await getServerUser();
  if (!user) redirect('/login');

  const page = searchParams.page ?? '1';
  const { data: orders, meta } = await serverFetchPaginated<OrderRecord>(
    `/api/v1/orders?limit=20&sort=createdAt:desc&page=${page}`
  ).catch(() => ({ data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0 } }));

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Orders</h1>

      {orders.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
          <div className="text-5xl mb-4">📦</div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">No orders yet</h2>
          <p className="text-gray-500 mb-5">When you place an order, it will appear here.</p>
          <Link href="/search" className="bg-brand text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-brand-dark transition">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => {
            const itemImages = order.items?.slice(0, 3).map(i =>
              (i.productSnapshot as { images?: Array<{ url: string }> })?.images?.[0]?.url
            ).filter(Boolean) ?? [];
            return (
              <Link key={order.id} href={`/orders/${order.id}`}
                className="block bg-white rounded-xl border border-gray-100 p-5 hover:shadow-md transition">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-gray-900">#{order.orderNumber}</span>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_COLORS[order.status] ?? 'bg-gray-100 text-gray-600'}`}>
                        {order.status}
                      </span>
                      <span className={`text-xs font-medium ${PAYMENT_COLORS[order.paymentStatus] ?? 'text-gray-500'}`}>
                        {order.paymentStatus}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500">
                      {order.vendor?.storeName} · {new Date(order.createdAt).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                    {order.items && (
                      <p className="text-xs text-gray-400 mt-0.5">{order.items.length} item{order.items.length !== 1 ? 's' : ''}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-900 text-lg">R {Number(order.total).toFixed(2)}</p>
                    {itemImages.length > 0 && (
                      <div className="flex gap-1 mt-1 justify-end">
                        {itemImages.slice(0, 3).map((url, i) => (
                          <div key={i} className="w-8 h-8 rounded-md bg-gray-50 overflow-hidden border border-gray-100">
                            <img src={url} alt="" className="w-full h-full object-cover" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}

          {/* Pagination */}
          {meta.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-4">
              {Number(page) > 1 && (
                <Link href={`/orders?page=${Number(page) - 1}`}
                  className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition">← Prev</Link>
              )}
              {Number(page) < meta.totalPages && (
                <Link href={`/orders?page=${Number(page) + 1}`}
                  className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition">Next →</Link>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
