import Link from 'next/link';
import { serverFetchPaginated } from '@/src/models/api';
import { fetchCategoryTree, type CategoryNode } from '@/src/models/category.model';
import type { ProductCard } from '@/src/models/storefront.model';
import { SearchSortSelect } from './SearchSortSelect';

interface SearchParams {
  q?: string; categorySlug?: string; categoryId?: string;
  minPrice?: string; maxPrice?: string; sort?: string;
  page?: string; inStock?: string; rating?: string;
}


function ProductCard({ product }: { product: ProductCard }) {
  const img = product.images.find(i => (i as { isPrimary?: boolean }).isPrimary) ?? product.images[0];
  return (
    <Link href={`/products/${product.slug}`}
      className="group bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-md transition">
      <div className="aspect-square bg-gray-50 overflow-hidden">
        {img
          ? <img src={img.url} alt={img.altText ?? product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
          : <div className="w-full h-full flex items-center justify-center text-gray-300 text-3xl">📦</div>
        }
      </div>
      <div className="p-3">
        <p className="text-xs text-gray-400 mb-0.5 truncate">{product.vendor.storeName}</p>
        <h3 className="text-sm font-medium text-gray-900 line-clamp-2 mb-1">{product.name}</h3>
        <div className="flex items-center gap-1 mb-1">
          <span className="text-yellow-400 text-xs">{'★'.repeat(Math.round(Number(product.averageRating)))}</span>
          <span className="text-xs text-gray-400">({product.reviewCount})</span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-bold text-gray-900 text-sm">R {Number(product.price).toFixed(2)}</span>
          {product.compareAtPrice && (
            <span className="text-xs text-gray-400 line-through">R {Number(product.compareAtPrice).toFixed(2)}</span>
          )}
        </div>
        {product.stock === 0 && (
          <span className="text-xs text-red-500 font-medium mt-1 block">Out of Stock</span>
        )}
      </div>
    </Link>
  );
}

function CategorySidebar({ categories, active }: { categories: CategoryNode[]; active?: string }) {
  return (
    <div>
      <h3 className="font-semibold text-gray-900 mb-3 text-sm">Categories</h3>
      <ul className="space-y-1">
        <li>
          <Link href="/search"
            className={`block px-3 py-1.5 text-sm rounded-lg transition ${!active ? 'bg-brand/10 text-brand font-medium' : 'text-gray-600 hover:bg-gray-100'}`}>
            All Categories
          </Link>
        </li>
        {categories.map(cat => (
          <li key={cat.id}>
            <Link href={`/search?categorySlug=${cat.slug}`}
              className={`block px-3 py-1.5 text-sm rounded-lg transition ${active === cat.slug ? 'bg-brand/10 text-brand font-medium' : 'text-gray-600 hover:bg-gray-100'}`}>
              {cat.name}
            </Link>
            {cat.children.length > 0 && active === cat.slug && (
              <ul className="ml-4 mt-1 space-y-1">
                {cat.children.map(child => (
                  <li key={child.id}>
                    <Link href={`/search?categorySlug=${child.slug}`}
                      className="block px-3 py-1 text-xs text-gray-500 hover:text-brand rounded-lg hover:bg-gray-50 transition">
                      {child.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const { q, categorySlug, minPrice, maxPrice, sort, page = '1', inStock, rating } = searchParams;

  const params: Record<string, string> = { page, limit: '24' };
  if (q) params['search'] = q;
  if (categorySlug) params['categorySlug'] = categorySlug;
  if (minPrice) params['minPrice'] = minPrice;
  if (maxPrice) params['maxPrice'] = maxPrice;
  if (sort) params['sort'] = sort;
  if (inStock === 'true') params['inStock'] = 'true';
  if (rating) params['minRating'] = rating;

  const [result, categories] = await Promise.all([
    serverFetchPaginated<ProductCard>(`/api/v1/products?${new URLSearchParams(params)}`).catch(() => ({ data: [], meta: { total: 0, page: 1, limit: 24, totalPages: 0 } })),
    fetchCategoryTree().catch(() => [] as CategoryNode[]),
  ]);

  const { data: products, meta } = result;
  const currentPage = Number(page);

  function buildUrl(overrides: Record<string, string>) {
    const p = { ...searchParams, ...overrides } as Record<string, string>;
    Object.keys(p).forEach(k => { if (!p[k]) delete p[k]; });
    return `/search?${new URLSearchParams(p)}`;
  }

  const activeFilters: Array<{ label: string; href: string }> = [];
  if (q) activeFilters.push({ label: `"${q}"`, href: buildUrl({ q: '' }) });
  if (categorySlug) activeFilters.push({ label: categorySlug, href: buildUrl({ categorySlug: '' }) });
  if (minPrice || maxPrice) activeFilters.push({ label: `R${minPrice ?? 0}–R${maxPrice ?? '∞'}`, href: buildUrl({ minPrice: '', maxPrice: '' }) });
  if (inStock === 'true') activeFilters.push({ label: 'In Stock', href: buildUrl({ inStock: '' }) });

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row gap-8">
        {/* Sidebar */}
        <aside className="md:w-56 shrink-0 space-y-6">
          <CategorySidebar categories={categories} active={categorySlug} />

          {/* Price range */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3 text-sm">Price Range</h3>
            <form method="GET" action="/search" className="space-y-2">
              {q && <input type="hidden" name="q" value={q} />}
              {categorySlug && <input type="hidden" name="categorySlug" value={categorySlug} />}
              <div className="flex gap-2 items-center">
                <input type="number" name="minPrice" placeholder="Min" defaultValue={minPrice}
                  className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-brand" />
                <span className="text-gray-400 text-xs">–</span>
                <input type="number" name="maxPrice" placeholder="Max" defaultValue={maxPrice}
                  className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-brand" />
              </div>
              <button type="submit" className="w-full bg-brand text-white text-xs font-medium py-1.5 rounded-lg hover:bg-brand-dark transition">
                Apply
              </button>
            </form>
          </div>

          {/* Rating */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3 text-sm">Minimum Rating</h3>
            <div className="space-y-1">
              {[4, 3, 2, 1].map(r => (
                <Link key={r} href={buildUrl({ rating: String(r) })}
                  className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg transition ${rating === String(r) ? 'bg-brand/10 text-brand font-medium' : 'text-gray-600 hover:bg-gray-100'}`}>
                  <span className="text-yellow-400">{'★'.repeat(r)}</span>
                  <span className="text-xs">& up</span>
                </Link>
              ))}
            </div>
          </div>

          {/* In stock */}
          <div>
            <Link href={buildUrl({ inStock: inStock === 'true' ? '' : 'true' })}
              className={`flex items-center gap-2 px-3 py-2 text-sm rounded-lg border transition ${inStock === 'true' ? 'border-brand bg-brand/5 text-brand' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              <span className={`w-4 h-4 rounded border-2 flex items-center justify-center text-xs ${inStock === 'true' ? 'border-brand bg-brand text-white' : 'border-gray-300'}`}>
                {inStock === 'true' ? '✓' : ''}
              </span>
              In Stock Only
            </Link>
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              {q && <h1 className="font-semibold text-gray-900">Results for <span className="text-brand">"{q}"</span></h1>}
              <p className="text-sm text-gray-500">
                Showing {Math.min((currentPage - 1) * 24 + 1, meta.total)}–{Math.min(currentPage * 24, meta.total)} of {meta.total} results
              </p>
            </div>

            <div className="flex items-center gap-3">
              {/* Active filters */}
              {activeFilters.map(f => (
                <Link key={f.label} href={f.href}
                  className="flex items-center gap-1 bg-brand/10 text-brand text-xs font-medium px-2.5 py-1 rounded-full hover:bg-brand/20 transition">
                  {f.label} ×
                </Link>
              ))}

              {/* Sort */}
              <SearchSortSelect
                current={sort ?? ''}
                baseParams={Object.fromEntries(
                  Object.entries({ q, categorySlug, minPrice, maxPrice, inStock, rating })
                    .filter(([, v]) => v !== undefined) as [string, string][]
                )}
              />
            </div>
          </div>

          {/* Grid */}
          {products.length === 0 ? (
            <div className="text-center py-20 text-gray-400">
              <div className="text-5xl mb-4">🔍</div>
              <p className="font-medium text-gray-600">No products found</p>
              <p className="text-sm mt-1">Try a different search or remove some filters</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          )}

          {/* Pagination */}
          {meta.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              {currentPage > 1 && (
                <Link href={buildUrl({ page: String(currentPage - 1) })}
                  className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition">
                  ← Prev
                </Link>
              )}
              {Array.from({ length: Math.min(5, meta.totalPages) }, (_, i) => {
                const p = Math.max(1, Math.min(currentPage - 2, meta.totalPages - 4)) + i;
                return (
                  <Link key={p} href={buildUrl({ page: String(p) })}
                    className={`w-9 h-9 flex items-center justify-center text-sm rounded-lg border transition ${p === currentPage ? 'bg-brand text-white border-brand' : 'border-gray-300 hover:bg-gray-50'}`}>
                    {p}
                  </Link>
                );
              })}
              {currentPage < meta.totalPages && (
                <Link href={buildUrl({ page: String(currentPage + 1) })}
                  className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition">
                  Next →
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
