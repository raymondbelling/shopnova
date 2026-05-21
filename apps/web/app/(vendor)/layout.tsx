import { requireRole } from '@/src/controllers/auth.controller';
import { serverFetch } from '@/src/models/api';
import { VendorSidebar } from '@/src/components/vendor/VendorSidebar';

interface VendorStore {
  id: string; storeName: string; isApproved: boolean; suspendedAt: string | null; suspendReason: string | null;
}

export default async function VendorLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole('VENDOR');

  const vendor = await serverFetch<VendorStore>('/api/v1/vendors/my-store').catch(() => null);

  if (!vendor) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md px-4">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Store Not Found</h2>
          <p className="text-gray-500">Could not load your store. Please contact support.</p>
        </div>
      </div>
    );
  }

  if (!vendor.isApproved) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md px-4">
          <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">⏳</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Awaiting Approval</h2>
          <p className="text-gray-500 mb-4">
            Your store <strong>{vendor.storeName}</strong> is pending review by our team.
            You&apos;ll receive an email once approved.
          </p>
          {vendor.suspendedAt && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
              <strong>Suspended:</strong> {vendor.suspendReason}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <VendorSidebar user={user} storeName={vendor.storeName} />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
