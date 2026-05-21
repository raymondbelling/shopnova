import { View, Text, Image, Pressable, FlatList, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { apiFetch } from '../../src/lib/api';
import { SafeAreaView } from 'react-native-safe-area-context';

interface CartItem {
  id: string; quantity: number; lineTotal: number;
  product: { id: string; name: string; slug: string; price: string; stock: number; images: Array<{ url: string }> };
  variant: { id: string; name: string; value: string; priceModifier: string } | null;
}

interface CartData {
  id: string; items: CartItem[]; subtotal: number; itemCount: number;
}

export default function CartScreen() {
  const qc = useQueryClient();

  const { data: cart, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: () => apiFetch<CartData>('/api/v1/cart'),
    staleTime: 30_000,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, quantity }: { id: string; quantity: number }) =>
      quantity <= 0
        ? apiFetch(`/api/v1/cart/items/${id}`, { method: 'DELETE' })
        : apiFetch(`/api/v1/cart/items/${id}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cart'] }),
  });

  const clearMutation = useMutation({
    mutationFn: () => apiFetch('/api/v1/cart', { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cart'] }),
  });

  if (isLoading) return <ActivityIndicator color="#E94560" style={{ flex: 1 }} />;

  const items = cart?.items ?? [];
  const deliveryFee = 65;
  const total = (cart?.subtotal ?? 0) + deliveryFee;

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={i => i.id}
        contentContainerStyle={{ padding: 12, gap: 10 }}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>Cart ({cart?.itemCount ?? 0})</Text>
            {items.length > 0 && (
              <Pressable onPress={() => Alert.alert('Clear cart?', undefined, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Clear', style: 'destructive', onPress: () => clearMutation.mutate() },
              ])}>
                <Text style={styles.clearBtn}>Clear All</Text>
              </Pressable>
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🛒</Text>
            <Text style={styles.emptyText}>Your cart is empty</Text>
            <Pressable style={styles.shopBtn} onPress={() => router.replace('/(customer)')}>
              <Text style={styles.shopBtnText}>Start Shopping</Text>
            </Pressable>
          </View>
        }
        ListFooterComponent={items.length > 0 ? (
          <View style={styles.summary}>
            <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Subtotal</Text><Text>R {Number(cart?.subtotal ?? 0).toFixed(2)}</Text></View>
            <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Delivery</Text><Text>R {deliveryFee.toFixed(2)}</Text></View>
            <View style={[styles.summaryRow, { borderTopWidth: 1, borderTopColor: '#F3F4F6', paddingTop: 10, marginTop: 6 }]}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalAmount}>R {total.toFixed(2)}</Text>
            </View>
            <Pressable style={styles.checkoutBtn} onPress={() => router.push('/(customer)/search' as Parameters<typeof router.push>[0])}>
              <Text style={styles.checkoutBtnText}>Proceed to Checkout</Text>
            </Pressable>
          </View>
        ) : null}
        renderItem={({ item }) => (
          <View style={styles.cartItem}>
            <View style={styles.itemImg}>
              {item.product.images[0]
                ? <Image source={{ uri: item.product.images[0].url }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                : <Text style={{ fontSize: 24 }}>📦</Text>
              }
            </View>
            <View style={styles.itemDetails}>
              <Text style={styles.itemName} numberOfLines={2}>{item.product.name}</Text>
              {item.variant && (
                <Text style={styles.itemVariant}>{item.variant.name}: {item.variant.value}</Text>
              )}
              <Text style={styles.itemPrice}>R {(Number(item.product.price) + Number(item.variant?.priceModifier ?? 0)).toFixed(2)}</Text>
            </View>
            <View style={styles.qtyControl}>
              <Pressable style={styles.qtyBtn} onPress={() => updateMutation.mutate({ id: item.id, quantity: item.quantity - 1 })}>
                <Text style={styles.qtyBtnText}>−</Text>
              </Pressable>
              <Text style={styles.qtyValue}>{item.quantity}</Text>
              <Pressable style={styles.qtyBtn} onPress={() => updateMutation.mutate({ id: item.id, quantity: item.quantity + 1 })}>
                <Text style={styles.qtyBtnText}>+</Text>
              </Pressable>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  title: { fontSize: 20, fontWeight: '700', color: '#111827' },
  clearBtn: { color: '#EF4444', fontSize: 14 },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyIcon: { fontSize: 56, marginBottom: 12 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#374151', marginBottom: 20 },
  shopBtn: { backgroundColor: '#E94560', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  shopBtnText: { color: '#fff', fontWeight: '700' },
  cartItem: { flexDirection: 'row', gap: 12, backgroundColor: '#fff', borderRadius: 14, padding: 12, alignItems: 'center' },
  itemImg: { width: 64, height: 64, borderRadius: 10, backgroundColor: '#F3F4F6', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  itemDetails: { flex: 1 },
  itemName: { fontSize: 13, fontWeight: '600', color: '#111827', lineHeight: 18 },
  itemVariant: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
  itemPrice: { fontSize: 14, fontWeight: '700', color: '#E94560', marginTop: 4 },
  qtyControl: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyBtn: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { fontSize: 16, fontWeight: '600', color: '#374151' },
  qtyValue: { fontSize: 14, fontWeight: '700', color: '#111827', minWidth: 20, textAlign: 'center' },
  summary: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginTop: 8 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  summaryLabel: { color: '#6B7280' },
  totalLabel: { fontWeight: '700', fontSize: 16, color: '#111827' },
  totalAmount: { fontWeight: '800', fontSize: 18, color: '#111827' },
  checkoutBtn: { backgroundColor: '#E94560', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 12 },
  checkoutBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
