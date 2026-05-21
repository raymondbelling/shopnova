import { cookies } from 'next/headers';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export async function serverFetch<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = cookies().get('access_token')?.value;
  const res = await fetch(`${API}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opts.headers,
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `API error ${res.status}: ${path}`);
  }
  const json = await res.json();
  return json.data ?? json;
}

export async function serverFetchPaginated<T>(path: string): Promise<{ data: T[]; meta: { total: number; page: number; limit: number; totalPages: number } }> {
  const token = cookies().get('access_token')?.value;
  const res = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    cache: 'no-store',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `API error ${res.status}: ${path}`);
  }
  const json = await res.json();
  return { data: json.data ?? [], meta: json.meta ?? { total: 0, page: 1, limit: 20, totalPages: 0 } };
}
