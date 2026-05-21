'use server';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

function authHeader() {
  const token = cookies().get('access_token')?.value;
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

export async function approveVendor(vendorId: string) {
  await fetch(`${API}/api/v1/vendors/${vendorId}/approve`, { method: 'PATCH', headers: authHeader() });
  revalidatePath('/admin/vendors');
}

export async function suspendVendor(vendorId: string, reason: string) {
  await fetch(`${API}/api/v1/vendors/${vendorId}/suspend`, {
    method: 'PATCH', headers: authHeader(), body: JSON.stringify({ reason }),
  });
  revalidatePath('/admin/vendors');
}

export async function changeUserRole(userId: string, role: string) {
  await fetch(`${API}/api/v1/users/${userId}/role`, {
    method: 'PATCH', headers: authHeader(), body: JSON.stringify({ role }),
  });
  revalidatePath('/admin/users');
}

export async function deleteUser(userId: string) {
  await fetch(`${API}/api/v1/users/${userId}`, { method: 'DELETE', headers: authHeader() });
  revalidatePath('/admin/users');
}

export async function processPayout(payoutId: string, reference: string) {
  await fetch(`${API}/api/v1/admin/payouts/${payoutId}/process`, {
    method: 'PATCH', headers: authHeader(), body: JSON.stringify({ reference }),
  });
  revalidatePath('/admin/payouts');
}

export async function updateSiteSettings(data: Record<string, unknown>) {
  await fetch(`${API}/api/v1/admin/stats/site-settings`, {
    method: 'PATCH', headers: authHeader(), body: JSON.stringify(data),
  });
  revalidatePath('/admin/settings');
}

export async function updateOrderStatus(orderId: string, status: string, note?: string) {
  await fetch(`${API}/api/v1/orders/${orderId}/status`, {
    method: 'PATCH', headers: authHeader(), body: JSON.stringify({ status, note }),
  });
  revalidatePath('/admin/orders');
}
