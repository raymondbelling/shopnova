import { View, Text, Pressable, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { apiFetch } from '../../../src/lib/api';
import { SafeAreaView } from 'react-native-safe-area-context';

interface OrderRecord {
  id: string; orderNumber: string; status: string; paymentStatus: string;
  total: string; createdAt: string;
  vendor: { storeName: string };
  items: Array<{ productSnapshot: Record<string, unknown>; quantity: number }>;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: '#6B7280', CONFIRMED: '#3B82F6', PROCESSING: '#F59E0B',
  SHIPPED: '#6366F1', DELIVERED: '#10B981', CANCELLED: '#EF4444',
};

export default function OrdersScreen() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['orders'],
    queryFn: () => apiFetch<{ data: OrderRecord[] }>('/api/v1/orders?limit=20&sort=createdAt:desc')
      .then(r => r.data ?? r as unknown as OrderRecord[]),
    staleTime: 60_000,
  });

  const orders = Array.isArray(data) ? data : (data ?? []);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>My Orders</Text>
      {isLoading ? (
        <ActivityIndicator color="#E94560" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={i => i.id}
          contentContainerStyle={{ padding: 12, gap: 8 }}
          onRefresh={refetch}
          refreshing={isLoading}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>📦</Text>
              <Text style={styles.emptyText}>No orders yet</Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable style={styles.card} onPress={() => router.push(`/(customer)/orders/${item.id}` as Parameters<typeof router.push>[0])}>
              <View style={styles.cardRow}>
                <View style={styles.cardLeft}>
                  <Text style={styles.orderNum}>#{item.orderNumber}</Text>
                  <Text style={styles.vendorName}>{item.vendor?.storeName}</Text>
                  <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString('en-ZA')}</Text>
                </View>
                <View style={styles.cardRight}>
                  <View style={[styles.badge, { backgroundColor: STATUS_COLORS[item.status] ?? '#6B7280' }]}>
                    <Text style={styles.badgeText}>{item.status}</Text>
                  </View>
                  <Text style={styles.total}>R {Number(item.total).toFixed(2)}</Text>
                </View>
              </View>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  title: { fontSize: 22, fontWeight: '700', color: '#111827', padding: 16, paddingBottom: 4 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 10 },
  emptyText: { color: '#6B7280', fontSize: 15 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, elevation: 1, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 3 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardLeft: { flex: 1 },
  cardRight: { alignItems: 'flex-end', gap: 6 },
  orderNum: { fontSize: 15, fontWeight: '700', color: '#111827' },
  vendorName: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  date: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  total: { fontSize: 16, fontWeight: '800', color: '#111827' },
});
