import { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, router } from 'expo-router';
import { apiFetch } from '../../../src/lib/api';
import { SafeAreaView } from 'react-native-safe-area-context';

interface ProductRecord {
  id: string; name: string; description: string; price: string; sku: string;
  stock: number; isPublished: boolean; lowStockThreshold: number;
}

export default function EditProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const qc = useQueryClient();
  const [form, setForm] = useState<Partial<ProductRecord>>({});
  const [initialized, setInitialized] = useState(false);

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: () => apiFetch<ProductRecord>(`/api/v1/products/${id}`),
    onSuccess: (data: ProductRecord) => {
      if (!initialized) {
        setForm({
          name: data.name, description: data.description,
          price: data.price, sku: data.sku, stock: data.stock,
        });
        setInitialized(true);
      }
    },
  });

  const updateMutation = useMutation({
    mutationFn: () => apiFetch(`/api/v1/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ ...form, price: form.price ? Number(form.price) : undefined }),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vendor-products'] });
      Alert.alert('Saved', 'Product updated successfully');
    },
    onError: (e: unknown) => Alert.alert('Error', e instanceof Error ? e.message : 'Failed to update'),
  });

  if (isLoading) return <ActivityIndicator color="#E94560" style={{ flex: 1 }} />;
  if (!product) return null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()}><Text style={styles.back}>←</Text></Pressable>
        <Text style={styles.title}>Edit Product</Text>
        <View />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          {([
            { key: 'name', label: 'Product Name', kb: 'default' },
            { key: 'description', label: 'Description', kb: 'default', multiline: true },
            { key: 'price', label: 'Price (R)', kb: 'decimal-pad' },
            { key: 'sku', label: 'SKU', kb: 'default' },
            { key: 'stock', label: 'Stock', kb: 'number-pad' },
          ] as const).map(field => (
            <View key={field.key}>
              <Text style={styles.label}>{field.label}</Text>
              <TextInput
                style={[styles.input, field.multiline && styles.textarea]}
                value={String(form[field.key] ?? '')}
                onChangeText={v => setForm(f => ({ ...f, [field.key]: v }))}
                keyboardType={field.kb as 'default' | 'decimal-pad' | 'number-pad'}
                multiline={field.multiline}
                placeholderTextColor="#9CA3AF"
              />
            </View>
          ))}

          <Pressable
            style={[styles.saveBtn, updateMutation.isPending && styles.saveBtnDisabled]}
            onPress={() => updateMutation.mutate()}
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.saveBtnText}>Save Changes</Text>
            }
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1A1A2E', paddingHorizontal: 16, paddingVertical: 14 },
  back: { color: '#fff', fontSize: 22 },
  title: { color: '#fff', fontWeight: '700', fontSize: 16 },
  scroll: { padding: 16 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, gap: 4 },
  label: { fontSize: 12, fontWeight: '600', color: '#374151', marginBottom: 4, marginTop: 10 },
  input: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#111827' },
  textarea: { minHeight: 80, textAlignVertical: 'top' },
  saveBtn: { backgroundColor: '#E94560', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 16 },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
