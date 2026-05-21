'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Role } from '@shopnova/types';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export interface ServerUser {
  id: string; name: string; email: string; role: Role; avatarUrl: string | null;
}

export async function getServerUser(): Promise<ServerUser | null> {
  const token = cookies().get('access_token')?.value;
  if (!token) return null;
  try {
    const res = await fetch(`${API}/api/v1/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const { data } = await res.json();
    return data;
  } catch { return null; }
}

export async function requireRole(...roles: Role[]): Promise<ServerUser> {
  const user = await getServerUser();
  if (!user) redirect('/login');
  if (!roles.includes(user.role)) redirect('/unauthorized');
  return user;
}
