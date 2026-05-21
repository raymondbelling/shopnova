import { serverFetch } from '@/src/models/api';
import { updateStore } from '@/src/controllers/vendor.controller';

interface VendorStore {
  id: string; storeName: string; storeSlug: string; description: string | null;
  logoUrl: string | null; bannerUrl: string | null; commissionRate: string; totalEarnings: string;
}

export default async function VendorSettingsPage() {
  const store = await serverFetch<VendorStore>('/api/v1/vendors/my-store').catch(() => null);

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Store Settings</h1>
        <p className="text-gray-500 text-sm mt-0.5">Manage your store information.</p>
      </div>

      {store && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm">
          <p className="text-blue-800">
            Your store URL: <strong>shopnova.co.za/vendors/{store.storeSlug}</strong>
          </p>
        </div>
      )}

      <form action={async (fd: FormData) => {
        'use server';
        await updateStore({
          storeName: fd.get('storeName') as string,
          description: fd.get('description') as string || undefined,
          logoUrl: fd.get('logoUrl') as string || undefined,
          bannerUrl: fd.get('bannerUrl') as string || undefined,
        });
      }} className="bg-white rounded-xl shadow-sm border border-gray-100 divide-y divide-gray-100">

        <div className="p-6">
          <label className="block font-medium text-gray-900 mb-1">Store Name</label>
          <input type="text" name="storeName" required defaultValue={store?.storeName ?? ''}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand text-sm" />
        </div>

        <div className="p-6">
          <label className="block font-medium text-gray-900 mb-1">Store Description</label>
          <textarea rows={4} name="description" defaultValue={store?.description ?? ''}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand text-sm resize-none" />
        </div>

        <div className="p-6">
          <label className="block font-medium text-gray-900 mb-1">Logo URL</label>
          <input type="url" name="logoUrl" defaultValue={store?.logoUrl ?? ''}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand text-sm" />
        </div>

        <div className="p-6">
          <label className="block font-medium text-gray-900 mb-1">Banner URL</label>
          <input type="url" name="bannerUrl" defaultValue={store?.bannerUrl ?? ''}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand text-sm" />
        </div>

        <div className="p-6 bg-gray-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900">Commission Rate</p>
              <p className="text-sm text-gray-500">Set by ShopNova admin — not editable</p>
            </div>
            <span className="text-2xl font-bold text-gray-900">{store?.commissionRate ?? '—'}%</span>
          </div>
        </div>

        <div className="p-6">
          <button type="submit"
            className="bg-brand text-white px-6 py-2.5 rounded-lg font-medium hover:bg-brand-dark transition">
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
