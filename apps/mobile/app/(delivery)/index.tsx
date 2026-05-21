import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../src/lib/api';
import { SafeAreaView } from 'react-native-safe-area-context';

interface AvailableOrder {
  id: string; orderNumber: string; status: string; total: string; createdAt: string;
  vendor: { storeName: string };
  customer: { user: { name: string } };
  items: Array<{ quantity: number }>;
}

export default function AvailableDeliveriesScreen() {
  const qc = useQueryClient();

  const { data: orders = [], isLoading, refetch } = useQuery({
    queryKey: ['available-deliveries'],
    queryFn: () => apiFetch<AvailableOrder[]>('/api/v1/deliveries/available'),
    staleTime: 30_000,
  });

  const acceptMutation = useMutation({
    mutationFn: (orderId: string) =>
      apiFetch('/api/v1/deliveries/accept', { method: 'POST', body: JSON.stringify({ orderId }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['available-deliveries'] });
      qc.invalidateQueries({ queryKey: ['active-delivery'] });
      Alert.alert('Accepted!', 'You have accepted this delivery.');
    },
    onError: (e: unknown) => Alert.alert('Error', e instanceof Error ? e.message : 'Failed to accept'),
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Available Deliveries</Text>
        <Pressable onPress={() => refetch()}>
          <Text style={styles.refresh}>↻ Refresh</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <ActivityIndicator color="#E94560" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={i => i.id}
          contentContainerStyle={{ padding: 12, gap: 10 }}
          onRefresh={refetch}
          refreshing={isLoading}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 60 }}>
              <Text style={{ fontSize: 48, marginBottom: 12 }}>🎉</Text>
              <Text style={{ color: '#6B7280', fontSize: 15, fontWeight: '600' }}>No orders available right now</Text>
              <Text style={{ color: '#9CA3AF', fontSize: 13, marginTop: 4 }}>Pull to refresh</Text>
            </View>
          }
          renderItem={({ item }) => {
            const totalItems = item.items?.reduce((s, i) => s + i.quantity, 0) ?? 0;
            return (
              <View style={styles.orderCard}>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.orderNum}>Order #{item.orderNumber}</Text>
                    <Text style={styles.vendorName}>{item.vendor?.storeName}</Text>
                  </View>
                  <Text style={styles.totalAmt}>R {Number(item.total).toFixed(2)}</Text>
                </View>

                <View style={styles.cardMeta}>
                  <View style={styles.metaItem}>
                    <Text style={styles.metaLabel}>Customer</Text>
                    <Text style={styles.metaValue}>{item.customer?.user?.name}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Text style={styles.metaLabel}>Items</Text>
                    <Text style={styles.metaValue}>{totalItems} item{totalItems !== 1 ? 's' : ''}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Text style={styles.metaLabel}>Time</Text>
                    <Text style={styles.metaValue}>{new Date(item.createdAt).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })}</Text>
                  </View>
                </View>

                <Pressable
                  style={[styles.acceptBtn, acceptMutation.isPending && styles.acceptBtnDisabled]}
                  onPress={() => Alert.alert('Accept Delivery?', `Order #${item.orderNumber}`, [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Accept', onPress: () => acceptMutation.mutate(item.id) },
                  ])}
                  disabled={acceptMutation.isPending}
                >
                  <Text style={styles.acceptBtnText}>Accept Delivery</Text>
                </Pressable>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1A1A2E', paddingHorizontal: 16, paddingVertical: 14 },
  title: { color: '#fff', fontWeight: '700', fontSize: 18 },
  refresh: { color: '#E94560', fontWeight: '600' },
  orderCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  orderNum: { fontWeight: '700', color: '#111827', fontSize: 15 },
  vendorName: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  totalAmt: { fontWeight: '800', color: '#111827', fontSize: 18 },
  cardMeta: { flexDirection: 'row', gap: 16, marginBottom: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
  metaItem: {},
  metaLabel: { fontSize: 10, color: '#9CA3AF', textTransform: 'uppercase', fontWeight: '600' },
  metaValue: { fontSize: 13, color: '#111827', fontWeight: '600', marginTop: 2 },
  acceptBtn: { backgroundColor: '#E94560', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  acceptBtnDisabled: { opacity: 0.6 },
  acceptBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
