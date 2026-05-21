import { serverFetch } from '@/src/models/api';
import { RevenueChart } from '@/app/(admin)/admin/dashboard/RevenueChart';
import { VendorAnalyticsCharts } from './VendorAnalyticsCharts';
import type { RevenuePoint, TopProduct } from '@/src/models/stats.model';

export default async function VendorAnalyticsPage({ searchParams }: { searchParams: Record<string, string> }) {
  const period = searchParams['period'] ?? '30d';

  const [revenue, topProducts] = await Promise.allSettled([
    serverFetch<RevenuePoint[]>(`/api/v1/vendors/my-store/analytics/revenue?period=${period}`),
    serverFetch<TopProduct[]>('/api/v1/vendors/my-store/analytics/top-products?limit=10'),
  ]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <div className="flex gap-1">
          {['7d', '30d', '90d'].map(p => (
            <a key={p} href={`/vendor/analytics?period=${p}`}
              className={`px-3 py-1.5 text-sm rounded-lg font-medium transition ${
                period === p ? 'bg-navy text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}>
              {p}
            </a>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Revenue Trend</h2>
        <RevenueChart data={revenue.status === 'fulfilled' ? revenue.value : []} />
      </div>

      <VendorAnalyticsCharts
        topProducts={topProducts.status === 'fulfilled' ? topProducts.value : []}
      />
    </div>
  );
}
