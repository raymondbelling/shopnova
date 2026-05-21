import { serverFetchPaginated } from '@/src/models/api';
import { processPayout } from '@/src/controllers/admin.controller';

interface PayoutRecord {
  id: string; amount: string; status: string; reference: string | null;
  notes: string | null; processedAt: string | null; createdAt: string;
  vendor: { storeName: string; storeSlug: string };
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  PROCESSING: 'bg-blue-100 text-blue-700',
  PAID: 'bg-green-100 text-green-700',
  FAILED: 'bg-red-100 text-red-700',
};

export default async function PayoutsPage({ searchParams }: { searchParams: Record<string, string> }) {
  const page = searchParams['page'] ?? '1';
  const status = searchParams['status'] ?? '';
  const { data: payouts, meta } = await serverFetchPaginated<PayoutRecord>(
    `/api/v1/admin/payouts?${new URLSearchParams({ page, limit: '20', ...(status && { status }) })}`
  );

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Payouts</h1>
        <p className="text-sm text-gray-500">{meta.total} total</p>
      </div>

      <div className="flex gap-1">
        {['', 'PENDING', 'PROCESSING', 'PAID', 'FAILED'].map(s => (
          <a key={s} href={`/admin/payouts?status=${s}`}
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
              <th className="px-6 py-3 text-left">Vendor</th>
              <th className="px-6 py-3 text-left">Amount</th>
              <th className="px-6 py-3 text-left">Status</th>
              <th className="px-6 py-3 text-left">Reference</th>
              <th className="px-6 py-3 text-left">Date</th>
              <th className="px-6 py-3 text-left">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {payouts.map(payout => (
              <tr key={payout.id}>
                <td className="px-6 py-4 font-medium text-gray-900">{payout.vendor.storeName}</td>
                <td className="px-6 py-4 font-semibold text-gray-900">R{Number(payout.amount).toFixed(2)}</td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[payout.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {payout.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-500 font-mono text-xs">{payout.reference ?? '—'}</td>
                <td className="px-6 py-4 text-gray-500 text-xs">
                  {new Date(payout.createdAt).toLocaleDateString('en-ZA')}
                </td>
                <td className="px-6 py-4">
                  {payout.status === 'PENDING' && (
                    <form action={async (fd: FormData) => {
                      'use server';
                      const ref = fd.get('reference') as string;
                      if (ref?.trim()) await processPayout(payout.id, ref.trim());
                    }} className="flex gap-2 items-center">
                      <input name="reference" placeholder="EFT reference" required
                        className="border border-gray-200 rounded px-2 py-1 text-xs w-32 focus:outline-none" />
                      <button type="submit"
                        className="text-xs bg-green-500 text-white px-3 py-1 rounded-lg hover:bg-green-600 transition font-medium">
                        Process
                      </button>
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
