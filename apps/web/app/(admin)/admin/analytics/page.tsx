import {
  fetchRevenueData, fetchTopProducts, fetchTopVendors, fetchOrderStatusBreakdown
} from '@/src/models/stats.model';
import { RevenueChart } from '../dashboard/RevenueChart';
import { AnalyticsCharts } from './AnalyticsCharts';

export default async function AnalyticsPage({ searchParams }: { searchParams: Record<string, string> }) {
  const period = searchParams['period'] ?? '30d';

  const [revenue, topProducts, topVendors, orderStatus] = await Promise.allSettled([
    fetchRevenueData(period),
    fetchTopProducts(10),
    fetchTopVendors(5),
    fetchOrderStatusBreakdown(),
  ]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <div className="flex gap-1">
          {['7d','30d','90d'].map(p => (
            <a key={p} href={`/admin/analytics?period=${p}`}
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

      <AnalyticsCharts
        topProducts={topProducts.status === 'fulfilled' ? topProducts.value : []}
        topVendors={topVendors.status === 'fulfilled' ? topVendors.value : []}
        orderStatus={orderStatus.status === 'fulfilled' ? orderStatus.value : []}
      />
    </div>
  );
}
