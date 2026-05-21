'use client';
import { useRouter } from 'next/navigation';

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest First' },
  { value: 'price:asc', label: 'Price: Low to High' },
  { value: 'price:desc', label: 'Price: High to Low' },
  { value: 'averageRating:desc', label: 'Best Rated' },
];

export function VendorSortSelect({ current, slug }: { current: string; slug: string }) {
  const router = useRouter();
  return (
    <select
      value={current}
      onChange={e => router.push(`/vendors/${slug}?sort=${e.target.value}`)}
      className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-brand"
    >
      {SORT_OPTIONS.map(o => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}
