import { fetchSiteSettings } from '@/src/models/stats.model';
import { updateSiteSettings } from '@/src/controllers/admin.controller';

export default async function SettingsPage() {
  const settings = await fetchSiteSettings().catch(() => ({} as Record<string, unknown>));

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Site Settings</h1>
        <p className="text-gray-500 text-sm mt-0.5">Configure platform-wide settings.</p>
      </div>

      <form action={async (fd: FormData) => {
        'use server';
        await updateSiteSettings({
          maintenanceMode: fd.get('maintenanceMode') === 'on',
          platformFeePercent: Number(fd.get('platformFeePercent')),
          defaultDeliveryFee: Number(fd.get('defaultDeliveryFee')),
          supportEmail: fd.get('supportEmail'),
          maxProductImages: Number(fd.get('maxProductImages')),
        });
      }} className="bg-white rounded-xl shadow-sm border border-gray-100 divide-y divide-gray-100">

        <div className="p-6 flex items-center justify-between">
          <div>
            <label className="font-medium text-gray-900">Maintenance Mode</label>
            <p className="text-sm text-gray-500">Disable the storefront for maintenance</p>
          </div>
          <input type="checkbox" name="maintenanceMode" defaultChecked={!!settings['maintenanceMode']}
            className="w-5 h-5 accent-brand cursor-pointer" />
        </div>

        <div className="p-6">
          <label className="block font-medium text-gray-900 mb-1">
            Platform Fee <span className="text-gray-400 font-normal text-sm">(%)</span>
          </label>
          <input type="number" name="platformFeePercent" step="0.5" min="0" max="50"
            defaultValue={String(settings['platformFeePercent'] ?? 10)}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand" />
        </div>

        <div className="p-6">
          <label className="block font-medium text-gray-900 mb-1">
            Default Delivery Fee <span className="text-gray-400 font-normal text-sm">(ZAR)</span>
          </label>
          <input type="number" name="defaultDeliveryFee" step="1" min="0"
            defaultValue={String(settings['defaultDeliveryFee'] ?? 60)}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand" />
        </div>

        <div className="p-6">
          <label className="block font-medium text-gray-900 mb-1">Support Email</label>
          <input type="email" name="supportEmail"
            defaultValue={String(settings['supportEmail'] ?? 'support@shopnova.co.za')}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand" />
        </div>

        <div className="p-6">
          <label className="block font-medium text-gray-900 mb-1">
            Max Product Images <span className="text-gray-400 font-normal text-sm">(1–20)</span>
          </label>
          <input type="number" name="maxProductImages" min="1" max="20"
            defaultValue={String(settings['maxProductImages'] ?? 8)}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand" />
        </div>

        <div className="p-6">
          <button type="submit"
            className="bg-brand text-white px-6 py-2.5 rounded-lg font-medium hover:bg-brand-dark transition">
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
