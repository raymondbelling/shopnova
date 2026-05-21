import { fetchAdminStats, fetchRevenueData } from '@/src/models/stats.model';
import { fetchOrders } from '@/src/models/order.model';
import { fetchVendors } from '@/src/models/vendor.model';
import { approveVendor, suspendVendor } from '@/src/controllers/admin.controller';
import { RevenueChart } from './RevenueChart';
import { Users, Store, ShoppingCart, TrendingUp, AlertTriangle } from 'lucide-react';

function KPICard({ label, value, icon: Icon, color }: { label: string; value: string | number; icon: React.ElementType; color: string }) {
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

export default async function AdminDashboardPage() {
  const [stats, revenue, recentOrders, pendingVendors] = await Promise.allSettled([
    fetchAdminStats(),
    fetchRevenueData('30d'),
    fetchOrders({ limit: '10' }),
    fetchVendors({ isApproved: 'false', limit: '5' }),
  ]);

  const s = stats.status === 'fulfilled' ? stats.value : null;
  const rev = revenue.status === 'fulfilled' ? revenue.value : [];
  const orders = recentOrders.status === 'fulfilled' ? recentOrders.value.data : [];
  const pending = pendingVendors.status === 'fulfilled' ? pendingVendors.value.data : [];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-0.5">Welcome back, here&apos;s what&apos;s happening today.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <KPICard label="Total Users" value={s?.totalUsers ?? '—'} icon={Users} color="bg-blue-500" />
        <KPICard label="Active Vendors" value={s?.activeVendors ?? '—'} icon={Store} color="bg-purple-500" />
        <KPICard label="Orders Today" value={s?.ordersToday ?? '—'} icon={ShoppingCart} color="bg-brand" />
        <KPICard label="Revenue (Month)" value={s ? `R${s.revenueMonth.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}` : '—'} icon={TrendingUp} color="bg-green-500" />
        <KPICard label="Pending Vendors" value={s?.pendingVendors ?? '—'} icon={AlertTriangle} color="bg-amber-500" />
      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Revenue — Last 30 Days</h2>
        <RevenueChart data={rev} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">Recent Orders</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {orders.slice(0, 8).map(order => (
              <div key={order.id} className="px-6 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">{order.orderNumber}</p>
                  <p className="text-xs text-gray-500">{order.customer.user.name}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900">R{Number(order.total).toFixed(2)}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    order.status === 'DELIVERED' ? 'bg-green-100 text-green-700' :
                    order.status === 'CANCELLED' ? 'bg-red-100 text-red-700' :
                    'bg-blue-100 text-blue-700'
                  }`}>{order.status}</span>
                </div>
              </div>
            ))}
            {orders.length === 0 && <p className="px-6 py-4 text-sm text-gray-500">No orders yet</p>}
          </div>
        </div>

        {/* Pending Vendor Applications */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">Pending Vendor Applications</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {pending.map(vendor => (
              <div key={vendor.id} className="px-6 py-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{vendor.storeName}</p>
                    <p className="text-xs text-gray-500">{vendor.user.email}</p>
                  </div>
                  <div className="flex gap-2">
                    <form action={approveVendor.bind(null, vendor.id)}>
                      <button className="text-xs bg-green-500 text-white px-3 py-1.5 rounded-lg hover:bg-green-600 transition font-medium">
                        Approve
                      </button>
                    </form>
                    <form action={suspendVendor.bind(null, vendor.id, 'Application rejected')}>
                      <button className="text-xs bg-red-100 text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-200 transition font-medium">
                        Reject
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            ))}
            {pending.length === 0 && <p className="px-6 py-4 text-sm text-gray-500">No pending applications</p>}
          </div>
        </div>
      </div>

      {/* Low Stock Alert */}
      {s && s.lowStockCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="text-amber-500 flex-shrink-0" size={20} />
          <p className="text-sm text-amber-800">
            <strong>{s.lowStockCount} products</strong> are running low on stock.{' '}
            <a href="/admin/products?filter=low_stock" className="font-medium underline">View products</a>
          </p>
        </div>
      )}
    </div>
  );
}
