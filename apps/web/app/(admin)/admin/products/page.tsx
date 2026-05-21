import { serverFetchPaginated } from '@/src/models/api';

interface ProductRecord {
  id: string; name: string; slug: string; price: string; stock: number;
  isPublished: boolean; lowStockThreshold: number; deletedAt: string | null;
  category: { name: string };
  vendor: { storeName: string };
  images: Array<{ url: string; isPrimary: boolean }>;
}

export default async function AdminProductsPage({ searchParams }: { searchParams: Record<string, string> }) {
  const page = searchParams['page'] ?? '1';
  const search = searchParams['search'] ?? '';
  const filter = searchParams['filter'] ?? '';

  const params: Record<string, string> = { page, limit: '20' };
  if (search) params['search'] = search;

  const { data: products, meta } = await serverFetchPaginated<ProductRecord>(
    `/api/v1/products?${new URLSearchParams(params)}`
  );

  const filtered = filter === 'low_stock'
    ? products.filter(p => p.stock <= p.lowStockThreshold && p.stock > 0)
    : filter === 'out_of_stock'
    ? products.filter(p => p.stock === 0)
    : products;

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Products</h1>
        <p className="text-sm text-gray-500">{meta.total} total</p>
      </div>

      <div className="flex gap-3">
        <form>
          <input name="search" defaultValue={search} placeholder="Search products…"
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand w-64" />
        </form>
        <div className="flex gap-1">
          {[['', 'All'], ['low_stock', 'Low Stock'], ['out_of_stock', 'Out of Stock']].map(([v, l]) => (
            <a key={v} href={`/admin/products?filter=${v}&search=${search}`}
              className={`px-3 py-1.5 text-sm rounded-lg font-medium transition border ${
                filter === v ? 'bg-navy text-white border-navy' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}>
              {l}
            </a>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
            <tr>
              <th className="px-6 py-3 text-left">Product</th>
              <th className="px-6 py-3 text-left">Vendor</th>
              <th className="px-6 py-3 text-left">Category</th>
              <th className="px-6 py-3 text-left">Price</th>
              <th className="px-6 py-3 text-left">Stock</th>
              <th className="px-6 py-3 text-left">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filtered.map(product => (
              <tr key={product.id} className={product.deletedAt ? 'opacity-40' : ''}>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    {product.images[0] && (
                      <img src={product.images[0].url} alt={product.name}
                        className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                    )}
                    <p className="font-medium text-gray-900 truncate max-w-[200px]">{product.name}</p>
                  </div>
                </td>
                <td className="px-6 py-4 text-gray-500">{product.vendor.storeName}</td>
                <td className="px-6 py-4 text-gray-500">{product.category.name}</td>
                <td className="px-6 py-4 font-semibold text-gray-900">R{Number(product.price).toFixed(2)}</td>
                <td className="px-6 py-4">
                  <span className={`font-medium ${
                    product.stock === 0 ? 'text-red-600' :
                    product.stock <= product.lowStockThreshold ? 'text-amber-600' : 'text-gray-900'
                  }`}>
                    {product.stock}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    product.isPublished ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {product.isPublished ? 'Published' : 'Draft'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
