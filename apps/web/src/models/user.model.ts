import { serverFetch, serverFetchPaginated } from './api';

export interface UserRecord {
  id: string; email: string; name: string; phone: string | null;
  role: 'SUPER_ADMIN' | 'VENDOR' | 'CUSTOMER' | 'DELIVERY';
  isVerified: boolean; avatarUrl: string | null;
  createdAt: string; deletedAt: string | null;
}

export async function fetchUsers(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return serverFetchPaginated<UserRecord>(`/api/v1/users?${qs}`);
}

export async function fetchUser(id: string) {
  return serverFetch<UserRecord>(`/api/v1/users/${id}`);
}
