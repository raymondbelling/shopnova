import { serverFetch } from '@/src/models/api';
import { fetchOrders } from '@/src/models/order.model';
import { TrendingUp, ShoppingCart, Clock, Package } from 'lucide-react';
import { NewOrderListener } from './NewOrderListener';
import { cookies } from 'next/headers';

interface VendorStats {
  totalOrders: number; totalRevenue: number; pendingOrders: number;
  totalEarnings: number; productCount: number;
}

function KPI({ label, value, icon: Icon, color }: { label: string; value: string | number; icon: React.ElementType; color: string }) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-gray-500 font-medium">{label}</p>
        <div className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center`}>
          <Icon size={20} className="text-white" />
        </div>
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

export default async function VendorDashboardPage() {
  const token = cookies().get('access_token')?.value ?? '';
  const [stats, recentOrders] = await Promise.allSettled([
    serverFetch<VendorStats>('/api/v1/vendors/my-store/stats'),
    fetchOrders({ limit: '6' }),
  ]);

  const s = stats.status === 'fulfilled' ? stats.value : null;
  const orders = recentOrders.status === 'fulfilled' ? recentOrders.value.data : [];

  return (
    <div className="p-6 space-y-6">
      <NewOrderListener accessToken={token} />
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Vendor Dashboard</h1>
        <p className="text-gray-500 text-sm mt-0.5">Your store performance at a glance.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPI label="Total Revenue" value={s ? `R${s.totalRevenue.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}` : '—'} icon={TrendingUp} color="bg-green-500" />
        <KPI label="Total Orders" value={s?.totalOrders ?? '—'} icon={ShoppingCart} color="bg-brand" />
        <KPI label="Pending Orders" value={s?.pendingOrders ?? '—'} icon={Clock} color="bg-amber-500" />
        <KPI label="Products" value={s?.productCount ?? '—'} icon={Package} color="bg-purple-500" />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Recent Orders</h2>
          <a href="/vendor/orders" className="text-sm text-brand font-medium hover:underline">View all</a>
        </div>
        <div className="divide-y divide-gray-50">
          {orders.map(order => (
            <div key={order.id} className="px-6 py-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">{order.orderNumber}</p>
                <p className="text-xs text-gray-400">{order.customer.user.name}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">R{Number(order.total).toFixed(2)}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  order.status === 'DELIVERED' ? 'bg-green-100 text-green-700' :
                  order.status === 'PENDING' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                }`}>{order.status}</span>
              </div>
            </div>
          ))}
          {orders.length === 0 && <p className="px-6 py-4 text-sm text-gray-500">No orders yet</p>}
        </div>
      </div>
    </div>
  );
}
