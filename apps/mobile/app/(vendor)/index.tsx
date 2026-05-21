import { useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { io } from 'socket.io-client';
import * as Notifications from 'expo-notifications';
import { apiFetch } from '../../src/lib/api';
import { useAuthStore } from '../../src/stores/auth.store';
import { SafeAreaView } from 'react-native-safe-area-context';

const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001';

interface VendorStats {
  totalRevenue: string; pendingOrders: number; totalProducts: number; totalOrders: number;
  recentOrders: Array<{ id: string; orderNumber: string; status: string; total: string; createdAt: string }>;
}

function KpiCard({ label, value, icon, color }: { label: string; value: string | number; icon: string; color: string }) {
  return (
    <View style={[styles.kpiCard, { borderLeftColor: color, borderLeftWidth: 4 }]}>
      <Text style={styles.kpiIcon}>{icon}</Text>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
    </View>
  );
}

export default function VendorDashboard() {
  const user = useAuthStore(s => s.user);
  const accessToken = useAuthStore(s => s.accessToken);
  const qc = useQueryClient();

  const { data: stats, isLoading } = useQuery({
    queryKey: ['vendor-stats'],
    queryFn: () => apiFetch<VendorStats>('/api/v1/vendors/my-store/stats'),
    staleTime: 60_000,
  });

  // Socket.io — new order notifications
  useEffect(() => {
    if (!user?.vendorId) return;
    const socket = io(BASE, { auth: { token: accessToken }, transports: ['websocket', 'polling'] });
    socket.on('order:new', async (data: { orderNumber: string; total: number }) => {
      qc.invalidateQueries({ queryKey: ['vendor-stats'] });
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🛒 New Order!',
          body: `Order #${data.orderNumber} — R ${Number(data.total).toFixed(2)}`,
          sound: true,
        },
        trigger: null,
      });
    });
    return () => { socket.disconnect(); };
  }, [user?.vendorId, accessToken, qc]);

  if (isLoading) return <ActivityIndicator color="#E94560" style={{ flex: 1 }} />;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.storeName}>{user?.name?.split(' ')[0] ?? 'Vendor'} 👋</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* KPIs */}
        <View style={styles.kpiGrid}>
          <KpiCard label="Revenue" value={`R ${Number(stats?.totalRevenue ?? 0).toFixed(0)}`} icon="💰" color="#10B981" />
          <KpiCard label="Pending" value={stats?.pendingOrders ?? 0} icon="⏳" color="#F59E0B" />
          <KpiCard label="Products" value={stats?.totalProducts ?? 0} icon="🏷️" color="#3B82F6" />
          <KpiCard label="Total Orders" value={stats?.totalOrders ?? 0} icon="📦" color="#8B5CF6" />
        </View>

        {/* Recent orders */}
        <Text style={styles.sectionTitle}>Recent Orders</Text>
        {(stats?.recentOrders ?? []).length === 0 ? (
          <Text style={styles.emptyText}>No orders yet</Text>
        ) : (
          stats?.recentOrders.map(order => (
            <View key={order.id} style={styles.orderRow}>
              <View>
                <Text style={styles.orderNum}>#{order.orderNumber}</Text>
                <Text style={styles.orderDate}>{new Date(order.createdAt).toLocaleDateString('en-ZA')}</Text>
              </View>
              <View style={styles.orderRight}>
                <View style={[styles.badge, { backgroundColor: order.status === 'DELIVERED' ? '#10B981' : order.status === 'CANCELLED' ? '#EF4444' : '#F59E0B' }]}>
                  <Text style={styles.badgeText}>{order.status}</Text>
                </View>
                <Text style={styles.orderTotal}>R {Number(order.total).toFixed(2)}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { backgroundColor: '#1A1A2E', padding: 16 },
  greeting: { color: '#9CA3AF', fontSize: 12 },
  storeName: { color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 2 },
  scroll: { padding: 16, gap: 10 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { flex: 1, minWidth: '45%', backgroundColor: '#fff', borderRadius: 12, padding: 14, elevation: 1 },
  kpiIcon: { fontSize: 22, marginBottom: 6 },
  kpiValue: { fontSize: 22, fontWeight: '800', color: '#111827' },
  kpiLabel: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginTop: 10 },
  emptyText: { color: '#9CA3AF', fontSize: 13 },
  orderRow: { backgroundColor: '#fff', borderRadius: 12, padding: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderNum: { fontWeight: '700', color: '#111827' },
  orderDate: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
  orderRight: { alignItems: 'flex-end', gap: 4 },
  badge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  orderTotal: { fontWeight: '800', color: '#111827' },
});
