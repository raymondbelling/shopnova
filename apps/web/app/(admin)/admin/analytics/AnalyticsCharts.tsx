'use client';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import type { TopProduct, TopVendor, OrderStatusCount } from '@/src/models/stats.model';

const PIE_COLORS = ['#E94560','#1A1A2E','#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6'];

export function AnalyticsCharts({ topProducts, topVendors, orderStatus }: {
  topProducts: TopProduct[];
  topVendors: TopVendor[];
  orderStatus: OrderStatusCount[];
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Top Products */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Top Products by Revenue</h2>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={topProducts.slice(0, 8)} layout="vertical" margin={{ left: 40 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={v => `R${(v/1000).toFixed(0)}k`} />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={100} />
            <Tooltip formatter={(v: number) => [`R${v.toFixed(2)}`, 'Revenue']} />
            <Bar dataKey="revenue" fill="#E94560" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Top Vendors */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Top Vendors by Revenue</h2>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={topVendors}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="storeName" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `R${(v/1000).toFixed(0)}k`} />
            <Tooltip formatter={(v: number) => [`R${v.toFixed(2)}`, 'Revenue']} />
            <Bar dataKey="revenue" fill="#1A1A2E" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Order Status Donut */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Status Breakdown</h2>
        <ResponsiveContainer width="100%" height={240}>
          <PieChart>
            <Pie data={orderStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={80} innerRadius={40}>
              {orderStatus.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
            </Pie>
            <Tooltip formatter={(v: number, name) => [v, name]} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
