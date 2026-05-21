import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { serverFetch, serverFetchPaginated } from '@/src/models/api';
import type { ProductCard } from '@/src/models/storefront.model';
import { VendorSortSelect } from './VendorSortSelect';

export const revalidate = 60;

interface VendorRecord {
  id: string; storeName: string; storeSlug: string;
  description: string | null; logoUrl: string | null; bannerUrl: string | null;
  user: { name: string };
  _count?: { products: number };
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  try {
    const vendor = await serverFetch<VendorRecord>(`/api/v1/vendors/${params.slug}`);
    return { title: `${vendor.storeName} | ShopNova` };
  } catch {
    return { title: 'Vendor Store | ShopNova' };
  }
}

export default async function VendorStorePage({ params, searchParams }: {
  params: { slug: string };
  searchParams: { page?: string; sort?: string };
}) {
  let vendor: VendorRecord;
  try {
    vendor = await serverFetch<VendorRecord>(`/api/v1/vendors/${params.slug}`);
  } catch {
    notFound();
  }

  const page = searchParams.page ?? '1';
  const sort = searchParams.sort ?? 'createdAt:desc';

  const { data: products, meta } = await serverFetchPaginated<ProductCard>(
    `/api/v1/products?vendorId=${vendor.id}&isPublished=true&page=${page}&limit=24&sort=${sort}`
  ).catch(() => ({ data: [], meta: { total: 0, page: 1, limit: 24, totalPages: 0 } }));

  return (
    <div>
      {/* Store banner */}
      <div className="relative h-48 md:h-64 bg-navy overflow-hidden">
        {vendor.bannerUrl
          ? <img src={vendor.bannerUrl} alt={vendor.storeName} className="w-full h-full object-cover opacity-60" />
          : <div className="w-full h-full bg-gradient-to-r from-navy via-brand/30 to-navy" />
        }
        <div className="absolute inset-0 flex items-end">
          <div className="max-w-7xl mx-auto w-full px-4 pb-5 flex items-end gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white border-4 border-white shadow-lg overflow-hidden shrink-0">
              {vendor.logoUrl
                ? <img src={vendor.logoUrl} alt={vendor.storeName} className="w-full h-full object-cover" />
                : <div className="w-full h-full bg-brand/10 flex items-center justify-center text-2xl">🏪</div>
              }
            </div>
            <div className="pb-1">
              <h1 className="text-xl md:text-2xl font-extrabold text-white">{vendor.storeName}</h1>
              {vendor._count && (
                <p className="text-gray-300 text-sm">{vendor._count.products} products</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {vendor.description && (
          <p className="text-gray-600 text-sm mb-6 max-w-2xl">{vendor.description}</p>
        )}

        {/* Sort toolbar */}
        <div className="flex items-center justify-between mb-5">
          <p className="text-sm text-gray-500">{meta.total} products</p>
          <VendorSortSelect current={sort} slug={params.slug} />
        </div>

        {/* Products grid */}
        {products.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <div className="text-5xl mb-3">📭</div>
            <p className="font-medium text-gray-600">No products available</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {products.map(product => {
              const img = product.images.find(i => (i as { isPrimary?: boolean }).isPrimary) ?? product.images[0];
              return (
                <Link key={product.id} href={`/products/${product.slug}`}
                  className="group bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-md transition">
                  <div className="aspect-square bg-gray-50 overflow-hidden">
                    {img
                      ? <img src={img.url} alt={img.altText ?? product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                      : <div className="w-full h-full flex items-center justify-center text-gray-200 text-3xl">📦</div>
                    }
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-medium text-gray-900 line-clamp-2 mb-1">{product.name}</p>
                    <div className="flex items-center gap-1 mb-1">
                      <span className="text-yellow-400 text-xs">{'★'.repeat(Math.round(Number(product.averageRating)))}</span>
                      <span className="text-xs text-gray-400">({product.reviewCount})</span>
                    </div>
                    <p className="font-bold text-gray-900 text-sm">R {Number(product.price).toFixed(2)}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {meta.totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-8">
            {Number(page) > 1 && (
              <Link href={`/vendors/${params.slug}?page=${Number(page) - 1}&sort=${sort}`}
                className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition">← Prev</Link>
            )}
            {Number(page) < meta.totalPages && (
              <Link href={`/vendors/${params.slug}?page=${Number(page) + 1}&sort=${sort}`}
                className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition">Next →</Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
