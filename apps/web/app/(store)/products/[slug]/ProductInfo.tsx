'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { addToCart } from '@/src/controllers/cart.controller';
import type { ProductDetail } from '@/src/models/storefront.model';

interface Variant {
  id: string; type: string; value: string; priceModifier: string; stock: number; name?: string;
}

type GroupedVariants = Record<string, Variant[]>;

export default function ProductInfo({ product }: { product: ProductDetail }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeVariants = product.variants?.filter(v => v.isActive !== false) ?? [];
  const grouped: GroupedVariants = {};
  for (const v of activeVariants) {
    if (!grouped[v.type]) grouped[v.type] = [];
    grouped[v.type]!.push(v);
  }

  const selectedVariantId = (() => {
    const selectedTypes = Object.keys(selectedVariants);
    if (selectedTypes.length === 0) return null;
    return activeVariants.find(v =>
      selectedTypes.every(type => selectedVariants[type] === v.id)
    )?.id ?? null;
  })();

  const priceModifier = activeVariants.find(v => Object.values(selectedVariants).includes(v.id))?.priceModifier ?? '0';
  const displayPrice = Number(product.price) + Number(priceModifier);

  const selectedVariantData = activeVariants.find(v => Object.values(selectedVariants).includes(v.id));
  const effectiveStock = selectedVariantData ? selectedVariantData.stock : product.stock;
  const maxQty = Math.min(10, effectiveStock);
  const outOfStock = effectiveStock === 0;

  async function handleAddToCart() {
    setError(null);
    startTransition(async () => {
      try {
        await addToCart(product.id, selectedVariantId, quantity);
        setAddedFeedback(true);
        setTimeout(() => setAddedFeedback(false), 2000);
        router.refresh();
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Failed to add to cart');
      }
    });
  }

  return (
    <div className="space-y-5">
      {/* Vendor */}
      <div>
        <a href={`/vendors/${product.vendor.storeSlug}`}
          className="text-sm text-brand hover:underline">{product.vendor.storeName}</a>
      </div>

      <h1 className="text-2xl font-bold text-gray-900 leading-tight">{product.name}</h1>

      {/* Rating */}
      <div className="flex items-center gap-2">
        <div className="flex">
          {[1,2,3,4,5].map(s => (
            <svg key={s} className={`w-4 h-4 ${s <= Math.round(Number(product.averageRating)) ? 'text-yellow-400' : 'text-gray-200'}`}
              fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          ))}
        </div>
        <span className="text-sm text-gray-500">{product.reviewCount} reviews</span>
        <span className="text-gray-300">|</span>
        <span className="text-sm text-gray-500">SKU: {product.sku}</span>
      </div>

      {/* Price */}
      <div className="flex items-baseline gap-3">
        <span className="text-3xl font-extrabold text-gray-900">R {displayPrice.toFixed(2)}</span>
        {product.compareAtPrice && Number(product.compareAtPrice) > displayPrice && (
          <>
            <span className="text-lg text-gray-400 line-through">R {Number(product.compareAtPrice).toFixed(2)}</span>
            <span className="bg-brand/10 text-brand text-sm font-bold px-2 py-0.5 rounded-full">
              {Math.round((1 - displayPrice / Number(product.compareAtPrice)) * 100)}% OFF
            </span>
          </>
        )}
      </div>

      {/* Variants */}
      {Object.entries(grouped).map(([type, variants]) => (
        <div key={type}>
          <p className="text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">{type}</p>
          <div className="flex flex-wrap gap-2">
            {variants.map(v => {
              const isSelected = selectedVariants[type] === v.id;
              const unavailable = v.stock === 0;
              return (
                <button
                  key={v.id}
                  onClick={() => !unavailable && setSelectedVariants(prev => ({ ...prev, [type]: v.id }))}
                  disabled={unavailable}
                  className={`px-3 py-1.5 text-sm rounded-lg border-2 transition font-medium
                    ${unavailable ? 'opacity-40 cursor-not-allowed border-gray-200 text-gray-400' :
                      isSelected ? 'border-brand bg-brand/5 text-brand' :
                      'border-gray-200 text-gray-700 hover:border-brand/50'}`}
                >
                  {v.value}
                  {unavailable && <span className="ml-1 text-xs text-red-400">(OOS)</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Quantity */}
      <div>
        <p className="text-sm font-semibold text-gray-700 mb-2">Quantity</p>
        <div className="flex items-center gap-3">
          <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden">
            <button onClick={() => setQuantity(q => Math.max(1, q - 1))}
              className="w-10 h-10 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition text-lg">−</button>
            <span className="w-12 text-center font-semibold">{quantity}</span>
            <button onClick={() => setQuantity(q => Math.min(maxQty, q + 1))}
              disabled={quantity >= maxQty}
              className="w-10 h-10 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition text-lg disabled:opacity-40">+</button>
          </div>
          <span className="text-sm text-gray-500">
            {outOfStock ? <span className="text-red-500 font-medium">Out of Stock</span> :
              effectiveStock <= (product.lowStockThreshold ?? 5)
                ? <span className="text-orange-500">Only {effectiveStock} left</span>
                : `${effectiveStock} available`
            }
          </span>
        </div>
      </div>

      {/* Add to cart */}
      {error && <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

      <div className="flex gap-3">
        <button
          onClick={handleAddToCart}
          disabled={outOfStock || isPending}
          className={`flex-1 py-3 px-6 rounded-xl font-semibold text-sm transition
            ${addedFeedback ? 'bg-green-600 text-white' :
              outOfStock ? 'bg-gray-200 text-gray-400 cursor-not-allowed' :
              'bg-brand hover:bg-brand-dark text-white'}`}
        >
          {isPending ? 'Adding…' : addedFeedback ? '✓ Added to Cart!' : outOfStock ? 'Out of Stock' : 'Add to Cart'}
        </button>

        <a href="/cart"
          className="px-4 py-3 rounded-xl border-2 border-gray-200 text-gray-700 font-semibold text-sm hover:border-brand hover:text-brand transition">
          View Cart
        </a>
      </div>

      {/* Tags */}
      {product.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-2">
          {product.tags.map(tag => (
            <a key={tag} href={`/search?q=${encodeURIComponent(tag)}`}
              className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full hover:bg-brand/10 hover:text-brand transition">
              #{tag}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
