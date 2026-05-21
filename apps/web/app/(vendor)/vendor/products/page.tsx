import { fetchVendorProducts } from '@/src/models/product.model';
import { togglePublish } from '@/src/controllers/vendor.controller';
import { DeleteProductButton } from './DeleteProductButton';
import Link from 'next/link';
import { Plus } from 'lucide-react';

export default async function VendorProductsPage({ searchParams }: { searchParams: Record<string, string> }) {
  const page = searchParams['page'] ?? '1';
  const search = searchParams['search'] ?? '';

  const { data: products, meta } = await fetchVendorProducts({
    page, limit: '20', ...(search && { search }),
  });

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Products</h1>
        <Link href="/vendor/products/new"
          className="flex items-center gap-2 bg-brand text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-brand-dark transition">
          <Plus size={16} />New Product
        </Link>
      </div>

      <form className="flex gap-3">
        <input name="search" defaultValue={search} placeholder="Search by name or SKU…"
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand w-64" />
        <button type="submit" className="px-4 py-2 bg-gray-800 text-white text-sm rounded-lg hover:bg-gray-700 transition">Search</button>
      </form>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
            <tr>
              <th className="px-6 py-3 text-left">Product</th>
              <th className="px-6 py-3 text-left">SKU</th>
              <th className="px-6 py-3 text-left">Price</th>
              <th className="px-6 py-3 text-left">Stock</th>
              <th className="px-6 py-3 text-left">Status</th>
              <th className="px-6 py-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {products.map(product => (
              <tr key={product.id}>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    {product.images[0] && (
                      <img src={product.images[0].url} alt={product.name}
                        className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                    )}
                    <div>
                      <p className="font-medium text-gray-900 truncate max-w-[180px]">{product.name}</p>
                      <p className="text-xs text-gray-400">{product.category.name}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 font-mono text-xs text-gray-500">{product.sku}</td>
                <td className="px-6 py-4 font-semibold text-gray-900">R{Number(product.price).toFixed(2)}</td>
                <td className="px-6 py-4">
                  <span className={`font-medium text-sm ${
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
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <Link href={`/vendor/products/${product.id}/edit`}
                      className="text-xs text-blue-600 hover:text-blue-800 font-medium">Edit</Link>
                    <form action={togglePublish.bind(null, product.id)}>
                      <button className="text-xs text-gray-500 hover:text-gray-700 font-medium">
                        {product.isPublished ? 'Unpublish' : 'Publish'}
                      </button>
                    </form>
                    <DeleteProductButton productId={product.id} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="px-6 py-3 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
          <p>Page {meta.page} of {meta.totalPages} · {meta.total} products</p>
          <div className="flex gap-2">
            {meta.page > 1 && <a href={`/vendor/products?page=${meta.page - 1}&search=${search}`} className="px-3 py-1 border border-gray-200 rounded-lg hover:bg-gray-50">Prev</a>}
            {meta.page < meta.totalPages && <a href={`/vendor/products?page=${meta.page + 1}&search=${search}`} className="px-3 py-1 border border-gray-200 rounded-lg hover:bg-gray-50">Next</a>}
          </div>
        </div>
      </div>
    </div>
  );
}
