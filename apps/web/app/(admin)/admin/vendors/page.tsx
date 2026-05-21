import { fetchVendors } from '@/src/models/vendor.model';
import { approveVendor, suspendVendor } from '@/src/controllers/admin.controller';

const TABS = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Suspended', value: 'suspended' },
];

export default async function VendorsPage({ searchParams }: { searchParams: Record<string, string> }) {
  const tab = searchParams['tab'] ?? '';
  const page = searchParams['page'] ?? '1';
  const search = searchParams['search'] ?? '';

  const params: Record<string, string> = { page, limit: '20' };
  if (search) params['search'] = search;
  if (tab === 'pending') { params['isApproved'] = 'false'; }
  else if (tab === 'approved') { params['isApproved'] = 'true'; }

  const { data: vendors, meta } = await fetchVendors(params);
  const isPending = tab === 'pending';

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Vendors</h1>
        <p className="text-sm text-gray-500">{meta.total} total</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {TABS.map(t => (
          <a key={t.value} href={`/admin/vendors?tab=${t.value}`}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
              tab === t.value ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
            }`}>
            {t.label}
          </a>
        ))}
      </div>

      {isPending ? (
        /* Pending — Card Layout */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vendors.map(vendor => (
            <div key={vendor.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-900">{vendor.storeName}</h3>
              <p className="text-sm text-gray-500 mt-0.5">{vendor.user.name} · {vendor.user.email}</p>
              <p className="text-xs text-gray-400 mt-1">Applied {new Date(vendor.createdAt).toLocaleDateString('en-ZA')}</p>
              <div className="flex gap-2 mt-4">
                <form action={approveVendor.bind(null, vendor.id)}>
                  <button className="flex-1 bg-green-500 text-white text-sm py-2 px-4 rounded-lg hover:bg-green-600 transition font-medium">
                    Approve
                  </button>
                </form>
                <form action={suspendVendor.bind(null, vendor.id, 'Application rejected by admin')}>
                  <button className="flex-1 bg-red-50 text-red-600 text-sm py-2 px-4 rounded-lg hover:bg-red-100 transition font-medium">
                    Reject
                  </button>
                </form>
              </div>
            </div>
          ))}
          {vendors.length === 0 && (
            <p className="text-gray-500 text-sm col-span-3 py-8 text-center">No pending applications</p>
          )}
        </div>
      ) : (
        /* All / Approved / Suspended — Table Layout */
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
              <tr>
                <th className="px-6 py-3 text-left">Store</th>
                <th className="px-6 py-3 text-left">Owner</th>
                <th className="px-6 py-3 text-left">Commission</th>
                <th className="px-6 py-3 text-left">Earnings</th>
                <th className="px-6 py-3 text-left">Status</th>
                <th className="px-6 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {vendors.map(vendor => (
                <tr key={vendor.id}>
                  <td className="px-6 py-4 font-medium text-gray-900">{vendor.storeName}</td>
                  <td className="px-6 py-4 text-gray-500">{vendor.user.name}</td>
                  <td className="px-6 py-4 text-gray-500">{vendor.commissionRate}%</td>
                  <td className="px-6 py-4 text-gray-500">R{Number(vendor.totalEarnings).toFixed(2)}</td>
                  <td className="px-6 py-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      vendor.isApproved ? 'bg-green-100 text-green-700' :
                      vendor.suspendedAt ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {vendor.isApproved ? 'Approved' : vendor.suspendedAt ? 'Suspended' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {!vendor.isApproved && !vendor.suspendedAt && (
                      <form action={approveVendor.bind(null, vendor.id)}>
                        <button className="text-xs text-green-600 hover:text-green-800 font-medium">Approve</button>
                      </form>
                    )}
                    {vendor.isApproved && (
                      <form action={suspendVendor.bind(null, vendor.id, 'Suspended by admin')}>
                        <button className="text-xs text-red-500 hover:text-red-700 font-medium">Suspend</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
