import { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, router } from 'expo-router';
import { io } from 'socket.io-client';
import { apiFetch } from '../../../src/lib/api';
import { useAuthStore } from '../../../src/stores/auth.store';
import { SafeAreaView } from 'react-native-safe-area-context';

const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001';

interface OrderDetail {
  id: string; orderNumber: string; status: string; paymentStatus: string;
  subtotal: string; deliveryFee: string; total: string; createdAt: string;
  customerNote: string | null;
  vendor: { storeName: string };
  items: Array<{ id: string; quantity: number; unitPrice: string; total: string; productSnapshot: Record<string, unknown> }>;
  statusHistory: Array<{ status: string; createdAt: string; note?: string }>;
  deliveryAddressSnapshot: Record<string, string> | null;
  delivery: { status: string; agentId: string } | null;
}

const STATUS_STEPS = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const accessToken = useAuthStore(s => s.accessToken);
  const [agentLocation, setAgentLocation] = useState<{ lat: number; lng: number } | null>(null);

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => apiFetch<OrderDetail>(`/api/v1/orders/${id}`),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!order?.delivery || order.delivery.status !== 'IN_TRANSIT') return;
    const socket = io(BASE, { auth: { token: accessToken }, transports: ['websocket', 'polling'] });
    socket.on('delivery_location', (data: { orderId: string; location: { lat: number; lng: number } }) => {
      if (data.orderId === id) setAgentLocation(data.location);
    });
    return () => { socket.disconnect(); };
  }, [order?.delivery?.status, id, accessToken]);

  if (isLoading) return <ActivityIndicator color="#E94560" style={{ flex: 1 }} />;
  if (!order) return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}><Text>Order not found</Text></View>;

  const currentStepIdx = STATUS_STEPS.indexOf(order.status);
  const addr = order.deliveryAddressSnapshot;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()}><Text style={styles.back}>←</Text></Pressable>
        <Text style={styles.pageTitle}>Order #{order.orderNumber}</Text>
        <View />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        {/* Status */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Order Progress</Text>
          {STATUS_STEPS.map((step, i) => {
            const reached = i <= currentStepIdx;
            const current = i === currentStepIdx;
            const histEntry = order.statusHistory?.find(h => h.status === step);
            return (
              <View key={step} style={styles.stepRow}>
                <View style={styles.stepLeft}>
                  <View style={[styles.stepDot, reached ? styles.stepDotDone : {}, current ? styles.stepDotCurrent : {}]}>
                    <Text style={styles.stepDotText}>{reached && !current ? '✓' : String(i + 1)}</Text>
                  </View>
                  {i < STATUS_STEPS.length - 1 && <View style={[styles.stepLine, reached ? styles.stepLineDone : {}]} />}
                </View>
                <View style={styles.stepInfo}>
                  <Text style={[styles.stepLabel, current && { color: '#E94560', fontWeight: '700' }]}>{step}</Text>
                  {histEntry && <Text style={styles.stepTime}>{new Date(histEntry.createdAt).toLocaleString('en-ZA')}</Text>}
                </View>
              </View>
            );
          })}
        </View>

        {/* Items */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Items</Text>
          {order.items.map(item => {
            const snap = item.productSnapshot as { name?: string; price?: string | number };
            return (
              <View key={item.id} style={styles.itemRow}>
                <View style={styles.itemInfo}>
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

        {/* Live tracking */}
        {order.delivery?.status === 'IN_TRANSIT' && (
          <View style={[styles.card, { backgroundColor: '#EEF2FF' }]}>
            <Text style={[styles.sectionTitle, { color: '#4F46E5' }]}>Live Tracking</Text>
            {agentLocation ? (
              <Text style={{ color: '#4F46E5', fontSize: 13 }}>
                Agent at: {agentLocation.lat.toFixed(4)}, {agentLocation.lng.toFixed(4)}
              </Text>
            ) : (
              <Text style={{ color: '#6B7280', fontSize: 13 }}>Waiting for live location…</Text>
            )}
            <Text style={{ color: '#6B7280', fontSize: 11, marginTop: 4 }}>Estimated: within 2 hours</Text>
          </View>
        )}

        {/* Address */}
        {addr && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Delivery Address</Text>
            {addr['label'] && <Text style={styles.addrLine}>{addr['label']}</Text>}
            {addr['street'] && <Text style={styles.addrLine}>{addr['street']}</Text>}
            {addr['city'] && <Text style={styles.addrLine}>{addr['city']}, {addr['province']} {addr['postalCode']}</Text>}
          </View>
        )}

        {order.customerNote && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Your Note</Text>
            <Text style={{ color: '#6B7280', fontSize: 13 }}>{order.customerNote}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#1A1A2E' },
  back: { color: '#fff', fontSize: 22 },
  pageTitle: { color: '#fff', fontWeight: '700', fontSize: 16 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 12 },
  stepRow: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  stepLeft: { alignItems: 'center', width: 24 },
  stepDot: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center' },
  stepDotDone: { backgroundColor: '#10B981' },
  stepDotCurrent: { backgroundColor: '#E94560' },
  stepDotText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  stepLine: { width: 2, flex: 1, backgroundColor: '#E5E7EB', minHeight: 16, marginVertical: 2 },
  stepLineDone: { backgroundColor: '#10B981' },
  stepInfo: { flex: 1, paddingBottom: 12 },
  stepLabel: { fontSize: 13, fontWeight: '600', color: '#374151' },
  stepTime: { fontSize: 11, color: '#9CA3AF', marginTop: 1 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 13, fontWeight: '600', color: '#111827' },
  itemQty: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
  itemTotal: { fontSize: 13, fontWeight: '700', color: '#111827' },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginVertical: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontWeight: '700', color: '#111827' },
  totalAmt: { fontWeight: '800', color: '#111827', fontSize: 16 },
  addrLine: { fontSize: 13, color: '#374151', marginBottom: 2 },
});
