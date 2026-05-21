import { serverFetch, serverFetchPaginated } from '@/src/models/api';

interface PayoutRecord {
  id: string; amount: string; status: string; reference: string | null;
  processedAt: string | null; createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700', PROCESSING: 'bg-blue-100 text-blue-700',
  PAID: 'bg-green-100 text-green-700', FAILED: 'bg-red-100 text-red-700',
};

export default async function VendorPayoutsPage({ searchParams }: { searchParams: Record<string, string> }) {
  const page = searchParams['page'] ?? '1';
  const status = searchParams['status'] ?? '';

  const [store, payouts] = await Promise.allSettled([
    serverFetch<{ totalEarnings: string }>('/api/v1/vendors/my-store'),
    serverFetchPaginated<PayoutRecord>(`/api/v1/admin/payouts?${new URLSearchParams({ page, limit: '20', ...(status && { status }) })}`),
  ]);

  const earnings = store.status === 'fulfilled' ? Number(store.value.totalEarnings) : 0;
  const { data: rows, meta } = payouts.status === 'fulfilled' ? payouts.value : { data: [], meta: { total: 0, page: 1, totalPages: 1, limit: 20, hasMore: false } };

  return (
    <div className="p-6 space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">Payouts</h1>

      <div className="bg-gradient-to-r from-navy to-navy/80 rounded-xl p-6 text-white">
        <p className="text-sm text-gray-300 mb-1">Total Earnings</p>
        <p className="text-3xl font-bold">R{earnings.toFixed(2)}</p>
        <p className="text-xs text-gray-400 mt-2">Contact admin to request a payout</p>
      </div>

      <div className="flex gap-1">
        {['', 'PENDING', 'PROCESSING', 'PAID', 'FAILED'].map(s => (
          <a key={s} href={`/vendor/payouts?status=${s}`}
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
              <th className="px-6 py-3 text-left">Amount</th>
              <th className="px-6 py-3 text-left">Status</th>
              <th className="px-6 py-3 text-left">Reference</th>
              <th className="px-6 py-3 text-left">Processed</th>
              <th className="px-6 py-3 text-left">Requested</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {rows.map(payout => (
              <tr key={payout.id}>
                <td className="px-6 py-4 font-semibold text-gray-900">R{Number(payout.amount).toFixed(2)}</td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[payout.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {payout.status}
                  </span>
                </td>
                <td className="px-6 py-4 font-mono text-xs text-gray-500">{payout.reference ?? '—'}</td>
                <td className="px-6 py-4 text-gray-500 text-xs">
                  {payout.processedAt ? new Date(payout.processedAt).toLocaleDateString('en-ZA') : '—'}
                </td>
                <td className="px-6 py-4 text-gray-500 text-xs">
                  {new Date(payout.createdAt).toLocaleDateString('en-ZA')}
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-400 text-sm">No payouts yet</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
