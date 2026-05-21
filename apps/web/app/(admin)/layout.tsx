import { requireRole } from '@/src/controllers/auth.controller';
import { AdminSidebar } from '@/src/components/admin/AdminSidebar';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole('SUPER_ADMIN');
  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <AdminSidebar user={user} />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
