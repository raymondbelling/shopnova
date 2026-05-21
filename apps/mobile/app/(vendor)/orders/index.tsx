import { useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { apiFetch } from '../../../src/lib/api';
import { SafeAreaView } from 'react-native-safe-area-context';

interface OrderRecord {
  id: string; orderNumber: string; status: string; total: string; createdAt: string;
  customer: { user: { name: string } };
  items: Array<{ quantity: number; productSnapshot: Record<string, unknown> }>;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: '#6B7280', CONFIRMED: '#3B82F6', PROCESSING: '#F59E0B',
  SHIPPED: '#6366F1', DELIVERED: '#10B981', CANCELLED: '#EF4444',
};

const STATUS_FILTERS = ['ALL', 'PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

const VALID_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PROCESSING'],
  PROCESSING: ['SHIPPED'],
  SHIPPED: ['DELIVERED'],
};

export default function VendorOrdersScreen() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['vendor-orders', statusFilter],
    queryFn: () => {
      const params = new URLSearchParams({ limit: '30', sort: 'createdAt:desc' });
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      return apiFetch<{ data: OrderRecord[] }>(`/api/v1/orders?${params}`)
        .then(r => r.data ?? r as unknown as OrderRecord[]);
    },
    staleTime: 30_000,
  });

  const orders = Array.isArray(data) ? data : (data ?? []);

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiFetch(`/api/v1/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['vendor-orders'] }),
    onError: (e: unknown) => Alert.alert('Error', e instanceof Error ? e.message : 'Failed'),
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.title}>Orders</Text>
      </View>

      {/* Filter tabs */}
      <FlatList
        data={STATUS_FILTERS}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={i => i}
        contentContainerStyle={styles.filterRow}
        renderItem={({ item }) => (
          <Pressable onPress={() => setStatusFilter(item)}
            style={[styles.filterChip, statusFilter === item && styles.filterChipActive]}>
            <Text style={[styles.filterChipText, statusFilter === item && styles.filterChipTextActive]}>{item}</Text>
          </Pressable>
        )}
      />

      {isLoading ? (
        <ActivityIndicator color="#E94560" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={i => i.id}
          contentContainerStyle={{ padding: 12, gap: 8 }}
          onRefresh={refetch}
          refreshing={isLoading}
          ListEmptyComponent={<View style={{ alignItems: 'center', paddingTop: 40 }}><Text style={{ color: '#6B7280' }}>No orders</Text></View>}
          renderItem={({ item }) => {
            const nextStatuses = VALID_TRANSITIONS[item.status] ?? [];
            return (
              <Pressable style={styles.orderCard} onPress={() => router.push(`/(vendor)/orders/${item.id}` as Parameters<typeof router.push>[0])}>
                <View style={styles.orderHeader}>
                  <View>
                    <Text style={styles.orderNum}>#{item.orderNumber}</Text>
                    <Text style={styles.customerName}>{item.customer?.user?.name}</Text>
                    <Text style={styles.orderDate}>{new Date(item.createdAt).toLocaleDateString('en-ZA')}</Text>
                  </View>
                  <View style={styles.orderMeta}>
                    <View style={[styles.badge, { backgroundColor: STATUS_COLORS[item.status] ?? '#6B7280' }]}>
                      <Text style={styles.badgeText}>{item.status}</Text>
                    </View>
                    <Text style={styles.orderTotal}>R {Number(item.total).toFixed(2)}</Text>
                  </View>
                </View>

                {nextStatuses.length > 0 && (
                  <View style={styles.actionRow}>
                    {nextStatuses.map(next => (
                      <Pressable key={next}
                        style={[styles.actionBtn, next === 'CANCELLED' && styles.actionBtnDanger]}
                        onPress={e => { e.stopPropagation(); updateStatusMutation.mutate({ id: item.id, status: next }); }}>
                        <Text style={[styles.actionBtnText, next === 'CANCELLED' && styles.actionBtnTextDanger]}>→ {next}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  topBar: { backgroundColor: '#1A1A2E', paddingHorizontal: 16, paddingVertical: 14 },
  title: { color: '#fff', fontWeight: '700', fontSize: 18 },
  filterRow: { paddingHorizontal: 12, paddingVertical: 8, gap: 6 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB' },
  filterChipActive: { backgroundColor: '#E94560', borderColor: '#E94560' },
  filterChipText: { fontSize: 11, color: '#6B7280', fontWeight: '600' },
  filterChipTextActive: { color: '#fff' },
  orderCard: { backgroundColor: '#fff', borderRadius: 12, padding: 12 },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  orderNum: { fontWeight: '700', color: '#111827', fontSize: 14 },
  customerName: { fontSize: 12, color: '#6B7280', marginTop: 1 },
  orderDate: { fontSize: 11, color: '#9CA3AF', marginTop: 1 },
  orderMeta: { alignItems: 'flex-end', gap: 4 },
  badge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  orderTotal: { fontWeight: '800', color: '#111827' },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
  actionBtn: { flex: 1, backgroundColor: '#F0FDF4', borderRadius: 8, paddingVertical: 7, alignItems: 'center', borderWidth: 1, borderColor: '#BBF7D0' },
  actionBtnDanger: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  actionBtnText: { fontSize: 11, fontWeight: '700', color: '#16A34A' },
  actionBtnTextDanger: { color: '#DC2626' },
});
