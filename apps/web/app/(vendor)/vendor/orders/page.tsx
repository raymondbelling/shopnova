import { fetchOrders } from '@/src/models/order.model';
import { updateOrderStatus } from '@/src/controllers/vendor.controller';

const VALID_NEXT: Record<string, string[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [], CANCELLED: [], REFUNDED: [],
};

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700', CONFIRMED: 'bg-blue-100 text-blue-700',
  PROCESSING: 'bg-indigo-100 text-indigo-700', SHIPPED: 'bg-purple-100 text-purple-700',
  DELIVERED: 'bg-green-100 text-green-700', CANCELLED: 'bg-red-100 text-red-700',
};

const TABS = ['', 'PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export default async function VendorOrdersPage({ searchParams }: { searchParams: Record<string, string> }) {
  const status = searchParams['status'] ?? '';
  const page = searchParams['page'] ?? '1';
  const { data: orders, meta } = await fetchOrders({ page, limit: '20', ...(status && { status }) });

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
        <p className="text-sm text-gray-500">{meta.total} total</p>
      </div>

      <div className="flex gap-1 flex-wrap">
        {TABS.map(s => (
          <a key={s} href={`/vendor/orders?status=${s}`}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
              status === s ? 'bg-navy text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}>
            {s || 'All'}
          </a>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
            <tr>
              <th className="px-6 py-3 text-left">Order #</th>
              <th className="px-6 py-3 text-left">Customer</th>
              <th className="px-6 py-3 text-left">Items</th>
              <th className="px-6 py-3 text-left">Total</th>
              <th className="px-6 py-3 text-left">Status</th>
              <th className="px-6 py-3 text-left">Date</th>
              <th className="px-6 py-3 text-left">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {orders.map(order => (
              <tr key={order.id}>
                <td className="px-6 py-4 font-mono text-xs font-medium text-gray-900">{order.orderNumber}</td>
                <td className="px-6 py-4">
                  <p className="font-medium text-gray-900">{order.customer.user.name}</p>
                  <p className="text-xs text-gray-400">{order.customer.user.email}</p>
                </td>
                <td className="px-6 py-4 text-gray-500">{order.items.length} item{order.items.length !== 1 ? 's' : ''}</td>
                <td className="px-6 py-4 font-semibold">R{Number(order.total).toFixed(2)}</td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[order.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {order.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-500 text-xs">
                  {new Date(order.createdAt).toLocaleDateString('en-ZA')}
                </td>
                <td className="px-6 py-4">
                  {(VALID_NEXT[order.status]?.length ?? 0) > 0 && (
                    <form action={async (fd: FormData) => {
                      'use server';
                      const s = fd.get('status') as string;
                      if (s) await updateOrderStatus(order.id, s);
                    }} className="flex gap-1 items-center">
                      <select name="status" defaultValue="" className="text-xs border border-gray-200 rounded px-2 py-1 focus:outline-none">
                        <option value="" disabled>Update…</option>
                        {VALID_NEXT[order.status]?.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <button type="submit" className="text-xs bg-navy text-white px-2 py-1 rounded hover:bg-navy/90">Set</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
