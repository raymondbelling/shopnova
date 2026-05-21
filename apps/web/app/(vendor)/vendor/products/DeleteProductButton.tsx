'use client';
import { useTransition } from 'react';
import { deleteProduct } from '@/src/controllers/vendor.controller';

export function DeleteProductButton({ productId }: { productId: string }) {
  const [, startTransition] = useTransition();
  return (
    <button
      onClick={() => {
        if (confirm('Delete this product?')) {
          startTransition(() => deleteProduct(productId));
        }
      }}
      className="text-xs text-red-500 hover:text-red-700 font-medium"
    >
      Delete
    </button>
  );
}
