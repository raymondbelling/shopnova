import { serverFetchPaginated } from './api';

export interface PayoutRecord {
  id: string; amount: string; status: 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED';
  reference: string | null; processedAt: string | null; createdAt: string;
  vendor: { storeName: string };
}

export async function fetchPayouts(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return serverFetchPaginated<PayoutRecord>(`/api/v1/admin/payouts?${qs}`);
}
