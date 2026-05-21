import { serverFetchPaginated, serverFetch } from './api';

export interface OrderRecord {
  id: string; orderNumber: string; status: string; paymentStatus: string;
  subtotal: string; deliveryFee: string; total: string; paymentMethod: string | null;
  customerNote: string | null; createdAt: string;
  customer: { user: { name: string; email: string } };
  vendor: { storeName: string };
  delivery: { status: string } | null;
  items: Array<{ id: string; quantity: number; unitPrice: string; total: string; productSnapshot: Record<string, unknown> }>;
}

export async function fetchOrders(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return serverFetchPaginated<OrderRecord>(`/api/v1/orders?${qs}`);
}

export async function fetchOrder(id: string) {
  return serverFetch<OrderRecord>(`/api/v1/orders/${id}`);
}
