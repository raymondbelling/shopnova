import Link from 'next/link';
import Image from 'next/image';
import { serverFetch } from '@/src/models/api';
import type { ProductCard } from '@/src/models/storefront.model';
import type { CategoryNode } from '@/src/models/category.model';

export const revalidate = 300;

function ProductCardItem({ product }: { product: ProductCard }) {
  const primaryImage = product.images.find(i => (i as { isPrimary?: boolean }).isPrimary) ?? product.images[0];
  return (
    <Link href={`/products/${product.slug}`} className="group bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition">
      <div className="relative aspect-square bg-gray-100 overflow-hidden">
        {primaryImage
          ? <img src={primaryImage.url} alt={primaryImage.altText ?? product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
          : <div className="w-full h-full flex items-center justify-center text-gray-300 text-4xl">📦</div>
        }
        {product.compareAtPrice && (
          <span className="absolute top-2 left-2 bg-brand text-white text-xs font-bold px-2 py-0.5 rounded-full">SALE</span>
        )}
      </div>
      <div className="p-3">
        <p className="text-xs text-gray-400 mb-0.5">{product.vendor.storeName}</p>
        <h3 className="text-sm font-medium text-gray-900 line-clamp-2 mb-1">{product.name}</h3>
        <div className="flex items-center gap-1 mb-1.5">
          <span className="text-yellow-400 text-xs">{'★'.repeat(Math.round(Number(product.averageRating)))}</span>
          <span className="text-xs text-gray-400">({product.reviewCount})</span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-bold text-gray-900">R {Number(product.price).toFixed(2)}</span>
          {product.compareAtPrice && (
            <span className="text-xs text-gray-400 line-through">R {Number(product.compareAtPrice).toFixed(2)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}

function ProductCarousel({ title, products }: { title: string; products: ProductCard[] }) {
  if (!products.length) return null;
  return (
    <section className="py-10">
      <div className="max-w-7xl mx-auto px-4">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">{title}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {products.map(p => <ProductCardItem key={p.id} product={p} />)}
        </div>
      </div>
    </section>
  );
}

function CategoryGrid({ categories }: { categories: CategoryNode[] }) {
  if (!categories.length) return null;
  return (
    <section className="py-8 bg-white">
      <div className="max-w-7xl mx-auto px-4">
        <h2 className="text-xl font-bold text-gray-900 mb-5">Shop by Category</h2>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-9 gap-3">
          {categories.slice(0, 9).map(cat => (
            <Link key={cat.id} href={`/search?categorySlug=${cat.slug}`}
              className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-brand/5 transition group">
              <div className="w-14 h-14 rounded-full bg-brand/10 flex items-center justify-center overflow-hidden">
                {cat.imageUrl
                  ? <img src={cat.imageUrl} alt={cat.name} className="w-full h-full object-cover" />
                  : <span className="text-2xl">🛍️</span>
                }
              </div>
              <span className="text-xs font-medium text-gray-700 group-hover:text-brand text-center leading-tight">{cat.name}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export default async function HomePage() {
  const [featuredResult, categories, newArrivalsResult] = await Promise.all([
    serverFetch<{ data: ProductCard[] }>('/api/v1/products?isFeatured=true&limit=10').catch(() => ({ data: [] })),
    serverFetch<CategoryNode[]>('/api/v1/categories').catch(() => [] as CategoryNode[]),
    serverFetch<{ data: ProductCard[] }>('/api/v1/products?sort=createdAt:desc&limit=12&isPublished=true').catch(() => ({ data: [] })),
  ]);

  const featured = featuredResult.data ?? (featuredResult as unknown as ProductCard[]);
  const newArrivals = newArrivalsResult.data ?? (newArrivalsResult as unknown as ProductCard[]);

  return (
    <>
      {/* Hero banner */}
      <section className="bg-navy text-white py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center gap-8">
          <div className="md:w-1/2">
            <h1 className="text-4xl md:text-5xl font-extrabold mb-4 leading-tight">
              Shop South Africa's <span className="text-brand">Best Brands</span>
            </h1>
            <p className="text-gray-300 text-lg mb-6">
              Thousands of products from verified local vendors. Fast delivery, secure payments.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/search"
                className="bg-brand hover:bg-brand-dark text-white font-semibold px-6 py-3 rounded-xl transition">
                Shop Now
              </Link>
              <Link href="/search?featured=true"
                className="border border-white/30 text-white font-semibold px-6 py-3 rounded-xl hover:bg-white/10 transition">
                View Featured
              </Link>
            </div>
          </div>
          <div className="md:w-1/2 flex justify-center">
            <div className="grid grid-cols-2 gap-3 max-w-sm">
              {[
                { icon: '🚚', label: 'Fast Delivery' },
                { icon: '🔒', label: 'Secure Payment' },
                { icon: '↩️', label: 'Easy Returns' },
                { icon: '⭐', label: 'Trusted Vendors' },
              ].map(item => (
                <div key={item.label} className="bg-white/10 rounded-xl p-4 flex items-center gap-3">
                  <span className="text-2xl">{item.icon}</span>
                  <span className="text-sm font-medium">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <CategoryGrid categories={categories} />

      {Array.isArray(featured) && featured.length > 0 && (
        <div className="bg-gray-50">
          <ProductCarousel title="Featured Products" products={featured} />
        </div>
      )}

      {Array.isArray(newArrivals) && newArrivals.length > 0 && (
        <ProductCarousel title="New Arrivals" products={newArrivals} />
      )}

      {/* CTA */}
      <section className="bg-brand py-12 text-white text-center">
        <div className="max-w-2xl mx-auto px-4">
          <h2 className="text-2xl font-bold mb-2">Start Selling on ShopNova</h2>
          <p className="mb-5 text-red-100">Join thousands of vendors reaching customers across South Africa.</p>
          <Link href="/login" className="bg-white text-brand font-bold px-6 py-3 rounded-xl hover:bg-gray-100 transition">
            Become a Vendor
          </Link>
        </div>
      </section>
    </>
  );
}
