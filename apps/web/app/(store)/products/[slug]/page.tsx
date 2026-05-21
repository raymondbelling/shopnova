import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { serverFetch, serverFetchPaginated } from '@/src/models/api';
import type { ProductDetail, ProductCard } from '@/src/models/storefront.model';
import ProductInfo from './ProductInfo';
import Link from 'next/link';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  try {
    const product = await serverFetch<ProductDetail>(`/api/v1/products/${params.slug}`);
    return {
      title: `${product.name} | ShopNova`,
      description: product.description?.slice(0, 155) ?? product.name,
      openGraph: { images: product.images.map(i => i.url) },
    };
  } catch {
    return { title: 'Product | ShopNova' };
  }
}

function StarRating({ rating, count }: { rating: number; count: number }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex">
        {[1,2,3,4,5].map(s => (
          <svg key={s} className={`w-4 h-4 ${s <= Math.round(rating) ? 'text-yellow-400' : 'text-gray-200'}`}
            fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        ))}
      </div>
      <span className="text-sm text-gray-500">{rating.toFixed(1)} ({count} reviews)</span>
    </div>
  );
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  let product: ProductDetail;
  try {
    product = await serverFetch<ProductDetail>(`/api/v1/products/${params.slug}`);
  } catch {
    notFound();
  }

  const relatedResult = await serverFetchPaginated<ProductCard>(
    `/api/v1/products?categoryId=${product.category?.id ?? ''}&limit=6&isPublished=true`
  ).catch(() => ({ data: [], meta: { total: 0, page: 1, limit: 6, totalPages: 0 } }));
  const related = relatedResult.data.filter(p => p.id !== product.id).slice(0, 4);

  const reviews = (product as { reviews?: Array<{ id: string; rating: number; title?: string; body?: string; createdAt: string; customer?: { user?: { name: string; avatarUrl?: string } }; vendorReply?: string }> }).reviews ?? [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6">
        <Link href="/" className="hover:text-brand">Home</Link>
        <span>/</span>
        {product.category && (
          <>
            <Link href={`/search?categorySlug=${product.category.slug}`} className="hover:text-brand">{product.category.name}</Link>
            <span>/</span>
          </>
        )}
        <span className="text-gray-900 font-medium truncate max-w-xs">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-12">
        {/* Gallery */}
        <div className="space-y-3">
          <div className="aspect-square bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
            {product.images[0]
              ? <img src={product.images[0].url} alt={product.images[0].altText ?? product.name}
                  className="w-full h-full object-contain" />
              : <div className="w-full h-full flex items-center justify-center text-6xl text-gray-200">📦</div>
            }
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {product.images.map((img, i) => (
                <div key={i} className="w-16 h-16 shrink-0 rounded-lg border-2 border-gray-100 overflow-hidden cursor-pointer hover:border-brand transition">
                  <img src={img.url} alt={img.altText ?? ''} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Product info (client component for interactivity) */}
        <ProductInfo product={product} />
      </div>

      {/* Description */}
      {product.description && (
        <section className="bg-white rounded-2xl border border-gray-100 p-6 mb-8">
          <h2 className="text-lg font-bold text-gray-900 mb-3">Product Description</h2>
          <div className="prose prose-sm max-w-none text-gray-600">
            {product.description.split('\n').map((line, i) => <p key={i}>{line}</p>)}
          </div>
        </section>
      )}

      {/* Reviews */}
      <section className="bg-white rounded-2xl border border-gray-100 p-6 mb-8">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-900">Customer Reviews</h2>
          <div className="text-right">
            <StarRating rating={Number(product.averageRating)} count={product.reviewCount} />
          </div>
        </div>

        {reviews.length === 0 ? (
          <p className="text-gray-500 text-sm">No reviews yet. Be the first to review this product!</p>
        ) : (
          <div className="space-y-4 divide-y divide-gray-100">
            {reviews.map(review => (
              <div key={review.id} className="pt-4 first:pt-0">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-brand/20 flex items-center justify-center text-brand text-sm font-bold shrink-0">
                    {review.customer?.user?.name?.[0]?.toUpperCase() ?? 'A'}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm text-gray-900">{review.customer?.user?.name ?? 'Anonymous'}</span>
                      <StarRating rating={review.rating} count={0} />
                    </div>
                    {review.title && <p className="font-medium text-gray-800 text-sm mb-1">{review.title}</p>}
                    {review.body && <p className="text-gray-600 text-sm">{review.body}</p>}
                    {review.vendorReply && (
                      <div className="mt-2 ml-4 pl-3 border-l-2 border-brand/30 text-sm text-gray-600">
                        <span className="font-medium text-brand">Vendor: </span>{review.vendorReply}
                      </div>
                    )}
                  </div>
                  <span className="text-xs text-gray-400">{new Date(review.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Related products */}
      {related.length > 0 && (
        <section>
          <h2 className="text-lg font-bold text-gray-900 mb-4">Related Products</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {related.map(p => {
              const img = p.images[0];
              return (
                <Link key={p.id} href={`/products/${p.slug}`}
                  className="group bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-md transition">
                  <div className="aspect-square bg-gray-50 overflow-hidden">
                    {img
                      ? <img src={img.url} alt={img.altText ?? p.name} className="w-full h-full object-cover group-hover:scale-105 transition" />
                      : <div className="w-full h-full flex items-center justify-center text-gray-200 text-3xl">📦</div>
                    }
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-medium text-gray-900 line-clamp-2">{p.name}</p>
                    <p className="text-sm font-bold text-gray-900 mt-1">R {Number(p.price).toFixed(2)}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
