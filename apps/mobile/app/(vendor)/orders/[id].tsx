import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, router } from 'expo-router';
import { apiFetch } from '../../../src/lib/api';
import { SafeAreaView } from 'react-native-safe-area-context';

interface OrderDetail {
  id: string; orderNumber: string; status: string; paymentStatus: string;
  subtotal: string; deliveryFee: string; total: string; createdAt: string;
  customerNote: string | null;
  customer: { user: { name: string; email: string } };
  items: Array<{ id: string; quantity: number; unitPrice: string; total: string; productSnapshot: Record<string, unknown> }>;
  deliveryAddressSnapshot: Record<string, string> | null;
}

const VALID_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PROCESSING'],
  PROCESSING: ['SHIPPED'],
  SHIPPED: ['DELIVERED'],
};

export default function VendorOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const qc = useQueryClient();

  const { data: order, isLoading } = useQuery({
    queryKey: ['vendor-order', id],
    queryFn: () => apiFetch<OrderDetail>(`/api/v1/orders/${id}`),
  });

  const updateMutation = useMutation({
    mutationFn: (status: string) =>
      apiFetch(`/api/v1/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vendor-order', id] });
      qc.invalidateQueries({ queryKey: ['vendor-orders'] });
    },
    onError: (e: unknown) => Alert.alert('Error', e instanceof Error ? e.message : 'Failed'),
  });

  if (isLoading) return <ActivityIndicator color="#E94560" style={{ flex: 1 }} />;
  if (!order) return null;

  const nextStatuses = VALID_TRANSITIONS[order.status] ?? [];
  const addr = order.deliveryAddressSnapshot;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()}><Text style={styles.back}>←</Text></Pressable>
        <Text style={styles.title}>#{order.orderNumber}</Text>
        <View />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Status actions */}
        {nextStatuses.length > 0 && (
          <View style={styles.actionsCard}>
            <Text style={styles.sectionTitle}>Update Status</Text>
            <View style={styles.actionsRow}>
              {nextStatuses.map(status => (
                <Pressable key={status}
                  style={[styles.actionBtn, status === 'CANCELLED' && styles.actionBtnDanger, updateMutation.isPending && { opacity: 0.6 }]}
                  onPress={() => updateMutation.mutate(status)}
                  disabled={updateMutation.isPending}>
                  <Text style={[styles.actionBtnText, status === 'CANCELLED' && styles.actionBtnTextDanger]}>→ {status}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Customer */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Customer</Text>
          <Text style={styles.infoText}>{order.customer?.user?.name}</Text>
          <Text style={styles.infoSubText}>{order.customer?.user?.email}</Text>
        </View>

        {/* Items */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Items</Text>
          {order.items.map(item => {
            const snap = item.productSnapshot as { name?: string };
            return (
              <View key={item.id} style={styles.itemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{snap?.name ?? 'Product'}</Text>
                  <Text style={styles.itemQty}>×{item.quantity} @ R {Number(item.unitPrice).toFixed(2)}</Text>
                </View>
                <Text style={styles.itemTotal}>R {Number(item.total).toFixed(2)}</Text>
              </View>
            );
          })}
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalAmt}>R {Number(order.total).toFixed(2)}</Text>
          </View>
        </View>

        {/* Address */}
        {addr && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Delivery Address</Text>
            {addr['street'] && <Text style={styles.infoText}>{addr['street']}</Text>}
            {addr['city'] && <Text style={styles.infoSubText}>{addr['city']}, {addr['province']} {addr['postalCode']}</Text>}
          </View>
        )}

        {order.customerNote && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Customer Note</Text>
            <Text style={styles.infoText}>{order.customerNote}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1A1A2E', paddingHorizontal: 16, paddingVertical: 14 },
  back: { color: '#fff', fontSize: 22 },
  title: { color: '#fff', fontWeight: '700', fontSize: 16 },
  scroll: { padding: 16, gap: 12 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14 },
  actionsCard: { backgroundColor: '#F0FDF4', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#BBF7D0' },
  sectionTitle: { fontWeight: '700', fontSize: 13, color: '#111827', marginBottom: 10 },
  actionsRow: { flexDirection: 'row', gap: 8 },
  actionBtn: { flex: 1, backgroundColor: '#DCFCE7', borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  actionBtnDanger: { backgroundColor: '#FEE2E2' },
  actionBtnText: { fontWeight: '700', color: '#16A34A', fontSize: 12 },
  actionBtnTextDanger: { color: '#DC2626' },
  infoText: { fontSize: 14, color: '#111827', fontWeight: '500' },
  infoSubText: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  itemName: { fontWeight: '600', color: '#111827', fontSize: 13 },
  itemQty: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
  itemTotal: { fontWeight: '700', color: '#111827', fontSize: 13 },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginVertical: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontWeight: '700', color: '#111827' },
  totalAmt: { fontWeight: '800', color: '#111827', fontSize: 16 },
});
