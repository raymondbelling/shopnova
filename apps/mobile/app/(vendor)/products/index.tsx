import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator, Switch, Alert } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { apiFetch } from '../../../src/lib/api';
import { SafeAreaView } from 'react-native-safe-area-context';

interface ProductRecord {
  id: string; name: string; price: string; stock: number;
  isPublished: boolean; sku: string;
}

export default function VendorProductsScreen() {
  const qc = useQueryClient();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['vendor-products'],
    queryFn: () => apiFetch<{ data: ProductRecord[] }>('/api/v1/products/vendor/inventory?limit=50')
      .then(r => r.data ?? r as unknown as ProductRecord[]),
    staleTime: 60_000,
  });

  const products = Array.isArray(data) ? data : (data ?? []);

  const toggleMutation = useMutation({
    mutationFn: ({ id, published }: { id: string; published: boolean }) =>
      apiFetch(`/api/v1/products/${id}`, { method: 'PATCH', body: JSON.stringify({ isPublished: published }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['vendor-products'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/products/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['vendor-products'] }),
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.title}>Products</Text>
        <Pressable style={styles.addBtn} onPress={() => router.push('/(vendor)/products/new' as Parameters<typeof router.push>[0])}>
          <Text style={styles.addBtnText}>+ New</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <ActivityIndicator color="#E94560" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={products}
          keyExtractor={i => i.id}
          contentContainerStyle={{ padding: 12, gap: 8 }}
          onRefresh={refetch}
          refreshing={isLoading}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 60 }}>
              <Text style={{ fontSize: 40, marginBottom: 10 }}>🏷️</Text>
              <Text style={{ color: '#6B7280' }}>No products yet</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.productRow}>
              <View style={styles.productInfo}>
                <Text style={styles.productName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.productMeta}>SKU: {item.sku} · R {Number(item.price).toFixed(2)}</Text>
                <Text style={[styles.stockText, item.stock <= 0 ? styles.stockLow : {}]}>
                  {item.stock <= 0 ? 'Out of Stock' : `${item.stock} in stock`}
                </Text>
              </View>
              <View style={styles.productActions}>
                <Switch
                  value={item.isPublished}
                  onValueChange={v => toggleMutation.mutate({ id: item.id, published: v })}
                  trackColor={{ false: '#D1D5DB', true: '#BBF7D0' }}
                  thumbColor={item.isPublished ? '#10B981' : '#9CA3AF'}
                />
                <Pressable onPress={() => router.push(`/(vendor)/products/${item.id}` as Parameters<typeof router.push>[0])}>
                  <Text style={styles.editBtn}>✎</Text>
                </Pressable>
                <Pressable onPress={() => Alert.alert('Delete product?', undefined, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(item.id) },
                ])}>
                  <Text style={styles.deleteBtn}>🗑</Text>
                </Pressable>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1A1A2E', paddingHorizontal: 16, paddingVertical: 14 },
  title: { color: '#fff', fontWeight: '700', fontSize: 18 },
  addBtn: { backgroundColor: '#E94560', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  productRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 12, gap: 10 },
  productInfo: { flex: 1 },
  productName: { fontWeight: '600', color: '#111827', fontSize: 14 },
  productMeta: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  stockText: { fontSize: 11, color: '#10B981', marginTop: 2, fontWeight: '600' },
  stockLow: { color: '#EF4444' },
  productActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  editBtn: { fontSize: 18, color: '#6B7280' },
  deleteBtn: { fontSize: 18 },
});
