'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createProduct } from '@/src/controllers/vendor.controller';

const VARIANT_TYPES = ['SIZE', 'COLOUR', 'MATERIAL', 'WEIGHT', 'BUNDLE'] as const;

interface Variant { type: string; name: string; value: string; priceModifier: number; stock: number; sku: string; }

export default function NewProductPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [variants, setVariants] = useState<Variant[]>([]);

  const [form, setForm] = useState({
    categoryId: '', name: '', description: '', price: '', compareAtPrice: '',
    sku: '', barcode: '', stock: '0', lowStockThreshold: '5',
    weight: '', isFeatured: false, tags: '',
  });

  function addVariant() {
    setVariants(v => [...v, { type: 'SIZE', name: '', value: '', priceModifier: 0, stock: 0, sku: '' }]);
  }

  function updateVariant(i: number, field: keyof Variant, val: string | number) {
    setVariants(v => v.map((item, idx) => idx === i ? { ...item, [field]: val } : item));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    startTransition(async () => {
      try {
        await createProduct({
          ...form,
          price: Number(form.price),
          compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : undefined,
          stock: Number(form.stock),
          lowStockThreshold: Number(form.lowStockThreshold),
          weight: form.weight ? Number(form.weight) : undefined,
          tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
          images: [{ url: 'https://picsum.photos/seed/' + form.sku + '/800/800', altText: form.name, sortOrder: 0, isPrimary: true }],
          variants: variants.length > 0 ? variants : undefined,
        });
        router.push('/vendor/products');
      } catch (err) {
        setError((err as Error).message);
      }
    });
  }

  const steps = ['Basic Info', 'Variants', 'Inventory'];

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <a href="/vendor/products" className="text-gray-400 hover:text-gray-600">Products</a>
        <span className="text-gray-300">/</span>
        <h1 className="text-2xl font-bold text-gray-900">New Product</h1>
      </div>

      {/* Step indicators */}
      <div className="flex gap-2 mb-8">
        {steps.map((s, i) => (
          <div key={s} onClick={() => setStep(i + 1)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition ${
              step === i + 1 ? 'bg-brand text-white' : step > i + 1 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
            }`}>
            <span className="w-5 h-5 rounded-full border-2 flex items-center justify-center text-xs">
              {step > i + 1 ? '✓' : i + 1}
            </span>
            {s}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        {step === 1 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
            <h2 className="font-semibold text-gray-900">Basic Information</h2>
            {[['name','Product Name','text',true],['description','Description','textarea',true],
              ['price','Price (ZAR)','number',true],['compareAtPrice','Compare At Price (ZAR)','number',false],
              ['sku','SKU','text',true],['categoryId','Category ID (UUID)','text',true]].map(([field, label, type, required]) => (
              <div key={field as string}>
                <label className="block text-sm font-medium text-gray-700 mb-1">{label as string}</label>
                {type === 'textarea' ? (
                  <textarea rows={3} required={!!required} value={form[field as keyof typeof form] as string}
                    onChange={e => setForm(f => ({ ...f, [field as string]: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand text-sm resize-none" />
                ) : (
                  <input type={type as string} required={!!required} step={type === 'number' ? '0.01' : undefined}
                    value={form[field as keyof typeof form] as string}
                    onChange={e => setForm(f => ({ ...f, [field as string]: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand text-sm" />
                )}
              </div>
            ))}
            <button type="button" onClick={() => setStep(2)}
              className="w-full bg-gray-900 text-white py-2.5 rounded-lg font-medium hover:bg-gray-800 transition">
              Next: Variants
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Variants (optional)</h2>
              <button type="button" onClick={addVariant}
                className="text-sm text-brand font-medium hover:underline">+ Add Variant</button>
            </div>
            {variants.map((v, i) => (
              <div key={i} className="grid grid-cols-3 gap-2 p-3 bg-gray-50 rounded-lg">
                <select value={v.type} onChange={e => updateVariant(i, 'type', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none">
                  {VARIANT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                <input placeholder="Name (e.g. Size)" value={v.name}
                  onChange={e => updateVariant(i, 'name', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none" />
                <input placeholder="Value (e.g. Large)" value={v.value}
                  onChange={e => updateVariant(i, 'value', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none" />
                <input type="number" placeholder="Stock" value={v.stock}
                  onChange={e => updateVariant(i, 'stock', Number(e.target.value))}
                  className="border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none" />
                <input placeholder="SKU" value={v.sku}
                  onChange={e => updateVariant(i, 'sku', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none" />
                <button type="button" onClick={() => setVariants(vv => vv.filter((_, ii) => ii !== i))}
                  className="text-red-500 text-sm font-medium">Remove</button>
              </div>
            ))}
            <div className="flex gap-3">
              <button type="button" onClick={() => setStep(1)} className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg font-medium hover:bg-gray-50 transition">Back</button>
              <button type="button" onClick={() => setStep(3)} className="flex-1 bg-gray-900 text-white py-2.5 rounded-lg font-medium hover:bg-gray-800 transition">Next: Inventory</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
            <h2 className="font-semibold text-gray-900">Inventory</h2>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Stock Quantity</label>
              <input type="number" min="0" value={form.stock}
                onChange={e => setForm(f => ({ ...f, stock: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Low Stock Threshold</label>
              <input type="number" min="0" value={form.lowStockThreshold}
                onChange={e => setForm(f => ({ ...f, lowStockThreshold: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand text-sm" />
              <p className="text-xs text-gray-400 mt-1">You&apos;ll be notified when stock falls below this value</p>
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <div className="flex gap-3">
              <button type="button" onClick={() => setStep(2)} className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg font-medium hover:bg-gray-50 transition">Back</button>
              <button type="submit" disabled={isPending}
                className="flex-1 bg-brand text-white py-2.5 rounded-lg font-medium hover:bg-brand-dark disabled:opacity-60 transition">
                {isPending ? 'Creating…' : 'Create Product'}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
