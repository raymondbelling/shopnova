import { getServerUser } from '@/src/controllers/auth.controller';
import { serverFetch } from '@/src/models/api';
import { fetchCategoryTree, type CategoryNode } from '@/src/models/category.model';
import StoreHeader from '@/src/components/store/StoreHeader';
import StoreFooter from '@/src/components/store/StoreFooter';

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [user, categories] = await Promise.all([
    getServerUser(),
    fetchCategoryTree().catch(() => [] as CategoryNode[]),
  ]);

  let cartCount = 0;
  if (user) {
    cartCount = await serverFetch<number>('/api/v1/cart/count').catch(() => 0);
  }

  return (
    <>
      <StoreHeader user={user} cartCount={cartCount} categories={categories} />
      <main className="min-h-screen bg-gray-50">{children}</main>
      <StoreFooter />
    </>
  );
}
