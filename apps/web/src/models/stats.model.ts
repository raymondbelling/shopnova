import { serverFetch } from './api';

export interface AdminStats {
  totalUsers: number;
  activeVendors: number;
  pendingVendors: number;
  ordersToday: number;
  revenueMonth: number;
  lowStockCount: number;
}

export interface RevenuePoint { date: string; revenue: number; }
export interface TopProduct { productId: string; name: string; totalSold: number; revenue: number; }
export interface TopVendor { vendorId: string; storeName: string; orderCount: number; revenue: number; }
export interface OrderStatusCount { status: string; count: number; }

export async function fetchAdminStats() {
  return serverFetch<AdminStats>('/api/v1/admin/stats');
}

export async function fetchRevenueData(period = '30d') {
  return serverFetch<RevenuePoint[]>(`/api/v1/admin/analytics/revenue?period=${period}`);
}

export async function fetchTopProducts(limit = 10) {
  return serverFetch<TopProduct[]>(`/api/v1/admin/analytics/top-products?limit=${limit}`);
}

export async function fetchTopVendors(limit = 5) {
  return serverFetch<TopVendor[]>(`/api/v1/admin/analytics/top-vendors?limit=${limit}`);
}

export async function fetchOrderStatusBreakdown() {
  return serverFetch<OrderStatusCount[]>('/api/v1/admin/analytics/order-status');
}

export async function fetchSiteSettings() {
  return serverFetch<Record<string, unknown>>('/api/v1/admin/stats/site-settings');
}
