import { useAuthStore } from '../stores/auth.store';
import { tokenStore } from './tokenStore';

const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001';

export async function apiFetch<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const { accessToken } = useAuthStore.getState();
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(opts.headers as Record<string, string> ?? {}),
    },
  });

  if (res.status === 401) {
    const refreshToken = await tokenStore.getRefresh();
    if (!refreshToken) {
      useAuthStore.getState().clear();
      throw new Error('Session expired');
    }
    const refreshRes = await fetch(`${BASE}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!refreshRes.ok) {
      useAuthStore.getState().clear();
      throw new Error('Session expired');
    }
    const { data } = await refreshRes.json();
    useAuthStore.getState().setAuth(data.user, data.accessToken);
    await tokenStore.saveRefresh(data.refreshToken);
    return apiFetch(path, opts);
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `API ${res.status}: ${path}`);
  }
  const json = await res.json();
  return json.data ?? json;
}
