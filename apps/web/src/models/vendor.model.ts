import { serverFetch, serverFetchPaginated } from './api';

export interface VendorRecord {
  id: string; storeName: string; storeSlug: string;
  isApproved: boolean; commissionRate: string; totalEarnings: string;
  approvedAt: string | null; suspendedAt: string | null; suspendReason: string | null;
  deletedAt: string | null; createdAt: string;
  user: { email: string; name: string };
}

export async function fetchVendors(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return serverFetchPaginated<VendorRecord>(`/api/v1/vendors?${qs}`);
}

export async function fetchVendor(slug: string) {
  return serverFetch<VendorRecord>(`/api/v1/vendors/${slug}`);
}
