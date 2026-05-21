import { useEffect, useState, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, Alert, ActivityIndicator, ScrollView } from 'react-native';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import * as ImagePicker from 'expo-image-picker';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { io, type Socket } from 'socket.io-client';
import { apiFetch } from '../../src/lib/api';
import { useAuthStore } from '../../src/stores/auth.store';
import { SafeAreaView } from 'react-native-safe-area-context';

const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001';
const LOCATION_TASK = 'shopnova-background-location';

interface Delivery {
  id: string; status: string; orderId: string;
  order: { orderNumber: string; total: string; customer: { user: { name: string } }; deliveryAddressSnapshot: Record<string, string> | null };
}

TaskManager.defineTask(LOCATION_TASK, ({ data, error }: TaskManager.TaskManagerTaskBody<{ locations: Location.LocationObject[] }>) => {
  if (error || !data?.locations?.length) return;
  const { latitude, longitude } = data.locations[0].coords;
  // Note: Cannot access React context in background task, use a shared store
  // In production, use MMKV + a background fetch to POST the location
  // For now, emit via a persistent socket connection
});

const STATUS_STEPS: Record<string, string> = {
  ASSIGNED: 'Pick up the order',
  PICKED_UP: 'Mark as picked up',
  IN_TRANSIT: 'On the way to customer',
  DELIVERED: 'Delivery complete',
};

const NEXT_STATUS: Record<string, string> = {
  ASSIGNED: 'PICKED_UP',
  PICKED_UP: 'IN_TRANSIT',
  IN_TRANSIT: 'DELIVERED',
};

export default function ActiveDeliveryScreen() {
  const qc = useQueryClient();
  const accessToken = useAuthStore(s => s.accessToken);
  const socketRef = useRef<Socket | null>(null);
  const [locationPermission, setLocationPermission] = useState(false);
  const locationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { data: deliveries = [], isLoading } = useQuery({
    queryKey: ['active-delivery'],
    queryFn: () => apiFetch<Delivery[]>('/api/v1/deliveries/my-deliveries?status=ASSIGNED&status=PICKED_UP&status=IN_TRANSIT&limit=5'),
    staleTime: 30_000,
  });

  const activeDelivery = deliveries[0] ?? null;

  useEffect(() => {
    Location.requestForegroundPermissionsAsync().then(({ status }) => {
      setLocationPermission(status === 'granted');
    });

    socketRef.current = io(BASE, { auth: { token: accessToken }, transports: ['websocket', 'polling'] });

    return () => {
      socketRef.current?.disconnect();
      if (locationIntervalRef.current) clearInterval(locationIntervalRef.current);
      Location.stopLocationUpdatesAsync(LOCATION_TASK).catch(() => {});
    };
  }, [accessToken]);

  useEffect(() => {
    if (!activeDelivery || !locationPermission) return;
    if (activeDelivery.status !== 'IN_TRANSIT') return;

    locationIntervalRef.current = setInterval(async () => {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const { latitude, longitude } = loc.coords;

      socketRef.current?.emit('location_update', {
        deliveryId: activeDelivery.id,
        orderId: activeDelivery.orderId,
        lat: latitude, lng: longitude,
      });

      apiFetch(`/api/v1/deliveries/${activeDelivery.id}/location`, {
        method: 'PATCH',
        body: JSON.stringify({ lat: latitude, lng: longitude, orderId: activeDelivery.orderId }),
      }).catch(() => {});
    }, 10_000);

    return () => { if (locationIntervalRef.current) clearInterval(locationIntervalRef.current); };
  }, [activeDelivery?.id, activeDelivery?.status, locationPermission]);

  const updateStatusMutation = useMutation({
    mutationFn: async ({ status, proofImageUrl }: { status: string; proofImageUrl?: string }) => {
      return apiFetch(`/api/v1/deliveries/${activeDelivery!.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, proofImageUrl }),
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['active-delivery'] }),
    onError: (e: unknown) => Alert.alert('Error', e instanceof Error ? e.message : 'Failed to update'),
  });

  async function handleDelivered() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Camera permission needed', 'Please allow camera access for proof of delivery photo.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({ quality: 0.7, allowsEditing: true, aspect: [4, 3] });
    if (result.canceled) return;

    Alert.alert('Confirm Delivery', 'Mark this order as delivered?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Deliver', onPress: async () => {
          const formData = new FormData();
          formData.append('image', { uri: result.assets[0].uri, type: 'image/jpeg', name: 'pod.jpg' } as unknown as Blob);

          let proofImageUrl: string | undefined;
          try {
            const uploadRes = await fetch(`${BASE}/api/v1/products/upload-image`, {
              method: 'POST', body: formData,
              headers: { 'Authorization': `Bearer ${accessToken}` },
            });
            const uploadJson = await uploadRes.json();
            proofImageUrl = uploadJson.data?.url;
          } catch { /**/ }

          updateStatusMutation.mutate({ status: 'DELIVERED', proofImageUrl });
        },
      },
    ]);
  }

  if (isLoading) return <ActivityIndicator color="#E94560" style={{ flex: 1 }} />;

  if (!activeDelivery) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}><Text style={styles.title}>Active Delivery</Text></View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>✅</Text>
          <Text style={styles.emptyTitle}>No active deliveries</Text>
          <Text style={styles.emptySubtitle}>Accept a delivery from the Available tab to get started</Text>
        </View>
      </SafeAreaView>
    );
  }

  const nextStatus = NEXT_STATUS[activeDelivery.status];
  const addr = activeDelivery.order?.deliveryAddressSnapshot;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Active Delivery</Text>
        <View style={styles.statusPill}>
          <Text style={styles.statusText}>{activeDelivery.status}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Order info */}
        <View style={styles.card}>
          <Text style={styles.orderNum}>Order #{activeDelivery.order?.orderNumber}</Text>
          <Text style={styles.customer}>Customer: {activeDelivery.order?.customer?.user?.name}</Text>
          <Text style={styles.total}>R {Number(activeDelivery.order?.total ?? 0).toFixed(2)}</Text>
        </View>

        {/* Address */}
        {addr && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Delivery Address</Text>
            <Text style={styles.addrText}>{addr['street']}</Text>
            {addr['suburb'] && <Text style={styles.addrText}>{addr['suburb']}</Text>}
            <Text style={styles.addrText}>{addr['city']}, {addr['province']} {addr['postalCode']}</Text>
          </View>
        )}

        {/* Current instruction */}
        <View style={[styles.card, styles.instructionCard]}>
          <Text style={styles.instructionText}>{STATUS_STEPS[activeDelivery.status] ?? activeDelivery.status}</Text>
        </View>

        {/* Location status */}
        {activeDelivery.status === 'IN_TRANSIT' && (
          <View style={[styles.card, styles.trackingCard]}>
            <View style={styles.trackingDot} />
            <Text style={styles.trackingText}>
              {locationPermission ? 'Live location sharing active' : 'Location permission required for tracking'}
            </Text>
          </View>
        )}

        {/* Action button */}
        {nextStatus && nextStatus !== 'DELIVERED' && (
          <Pressable
            style={[styles.actionBtn, updateStatusMutation.isPending && { opacity: 0.6 }]}
            onPress={() => updateStatusMutation.mutate({ status: nextStatus })}
            disabled={updateStatusMutation.isPending}
          >
            {updateStatusMutation.isPending
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.actionBtnText}>→ Mark as {nextStatus.replace('_', ' ')}</Text>
            }
          </Pressable>
        )}

        {nextStatus === 'DELIVERED' && (
          <Pressable
            style={[styles.actionBtn, styles.deliveredBtn, updateStatusMutation.isPending && { opacity: 0.6 }]}
            onPress={handleDelivered}
            disabled={updateStatusMutation.isPending}
          >
            {updateStatusMutation.isPending
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.actionBtnText}>📸 Take Proof & Deliver</Text>
            }
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1A1A2E', paddingHorizontal: 16, paddingVertical: 14 },
  title: { color: '#fff', fontWeight: '700', fontSize: 18 },
  statusPill: { backgroundColor: '#E94560', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  scroll: { padding: 16, gap: 12 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14 },
  orderNum: { fontWeight: '700', fontSize: 16, color: '#111827' },
  customer: { fontSize: 13, color: '#6B7280', marginTop: 4 },
  total: { fontWeight: '800', fontSize: 20, color: '#111827', marginTop: 6 },
  cardTitle: { fontWeight: '700', fontSize: 13, color: '#111827', marginBottom: 8 },
  addrText: { fontSize: 13, color: '#374151', lineHeight: 20 },
  instructionCard: { backgroundColor: '#EFF6FF', borderLeftWidth: 4, borderLeftColor: '#3B82F6' },
  instructionText: { color: '#1D4ED8', fontWeight: '600', fontSize: 14 },
  trackingCard: { backgroundColor: '#ECFDF5', flexDirection: 'row', alignItems: 'center', gap: 10 },
  trackingDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#10B981' },
  trackingText: { fontSize: 13, color: '#065F46', fontWeight: '500', flex: 1 },
  actionBtn: { backgroundColor: '#E94560', borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  deliveredBtn: { backgroundColor: '#16A34A' },
  actionBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: '#6B7280', textAlign: 'center', lineHeight: 20 },
});
