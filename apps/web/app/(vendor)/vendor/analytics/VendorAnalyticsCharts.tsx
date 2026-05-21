'use client';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { TopProduct } from '@/src/models/stats.model';

export function VendorAnalyticsCharts({ topProducts }: { topProducts: TopProduct[] }) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Top Products by Revenue</h2>
      {topProducts.length === 0 ? (
        <p className="text-gray-400 text-sm py-8 text-center">No sales data yet</p>
      ) : (
        <ResponsiveContainer width="100%" height={256}>
          <BarChart data={topProducts} layout="vertical" margin={{ left: 40 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={v => `R${(v / 1000).toFixed(0)}k`} />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={120} />
            <Tooltip formatter={(v: number) => [`R${v.toFixed(2)}`, 'Revenue']} />
            <Bar dataKey="revenue" fill="#E94560" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
