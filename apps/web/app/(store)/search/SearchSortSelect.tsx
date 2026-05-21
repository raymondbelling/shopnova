'use client';
import { useRouter } from 'next/navigation';

const SORT_OPTIONS = [
  { value: '', label: 'Relevance' },
  { value: 'price:asc', label: 'Price: Low to High' },
  { value: 'price:desc', label: 'Price: High to Low' },
  { value: 'createdAt:desc', label: 'Newest First' },
  { value: 'averageRating:desc', label: 'Best Rated' },
];

export function SearchSortSelect({ current, baseParams }: {
  current: string;
  baseParams: Record<string, string>;
}) {
  const router = useRouter();

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const params = { ...baseParams, sort: e.target.value };
    Object.keys(params).forEach(k => { if (!params[k]) delete params[k]; });
    router.push(`/search?${new URLSearchParams(params)}`);
  }

  return (
    <select value={current} onChange={handleChange}
      className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-brand">
      {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
