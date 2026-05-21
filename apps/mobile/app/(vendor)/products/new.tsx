import { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { apiFetch } from '../../../src/lib/api';
import { SafeAreaView } from 'react-native-safe-area-context';

const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001';

interface Category { id: string; name: string; slug: string; }

export default function NewProductScreen() {
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [sku, setSku] = useState('');
  const [stock, setStock] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [imageUris, setImageUris] = useState<string[]>([]);
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<Category[]>('/api/v1/categories'),
    staleTime: 10 * 60 * 1000,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const urls = await uploadImages();
      return apiFetch('/api/v1/products', {
        method: 'POST',
        body: JSON.stringify({
          name, description, price: Number(price), sku, stock: Number(stock),
          categoryId, imageUrls: urls,
        }),
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vendor-products'] });
      Alert.alert('Success', 'Product created!', [{ text: 'OK', onPress: () => router.back() }]);
    },
    onError: (e: unknown) => Alert.alert('Error', e instanceof Error ? e.message : 'Failed to create'),
  });

  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (!result.canceled) {
      setImageUris(prev => [...prev, ...result.assets.map(a => a.uri)]);
    }
  }

  async function uploadImages(): Promise<string[]> {
    if (imageUris.length === 0) return [];
    const formData = new FormData();
    imageUris.forEach((uri, i) => {
      formData.append('images', { uri, type: 'image/jpeg', name: `product_${i}.jpg` } as unknown as Blob);
    });
    const res = await fetch(`${BASE}/api/v1/products/upload-image`, {
      method: 'POST', body: formData,
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    const json = await res.json();
    return json.data?.urls ?? [];
  }

  const isValid = name && price && sku && stock && categoryId;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()}><Text style={styles.back}>←</Text></Pressable>
        <Text style={styles.title}>New Product</Text>
        <View />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Basic Info</Text>

          <Text style={styles.label}>Product Name *</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Enter product name" placeholderTextColor="#9CA3AF" />

          <Text style={styles.label}>Description</Text>
          <TextInput style={[styles.input, styles.textarea]} value={description} onChangeText={setDescription}
            placeholder="Describe your product" placeholderTextColor="#9CA3AF" multiline numberOfLines={4} />

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Price (R) *</Text>
              <TextInput style={styles.input} value={price} onChangeText={setPrice} placeholder="0.00" keyboardType="decimal-pad" placeholderTextColor="#9CA3AF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Stock *</Text>
              <TextInput style={styles.input} value={stock} onChangeText={setStock} placeholder="0" keyboardType="number-pad" placeholderTextColor="#9CA3AF" />
            </View>
          </View>

          <Text style={styles.label}>SKU *</Text>
          <TextInput style={styles.input} value={sku} onChangeText={setSku} placeholder="SKU-001" placeholderTextColor="#9CA3AF" autoCapitalize="characters" />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Category *</Text>
          <View style={styles.categoryGrid}>
            {categories.slice(0, 12).map(cat => (
              <Pressable key={cat.id} onPress={() => setCategoryId(cat.id)}
                style={[styles.catChip, categoryId === cat.id && styles.catChipActive]}>
                <Text style={[styles.catChipText, categoryId === cat.id && styles.catChipTextActive]}>{cat.name}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Images</Text>
          <View style={styles.imageGrid}>
            {imageUris.map((uri, i) => (
              <View key={i} style={styles.imageThumbnail}>
                <Text style={{ fontSize: 30 }}>🖼</Text>
              </View>
            ))}
            <Pressable style={styles.addImageBtn} onPress={pickImage}>
              <Text style={styles.addImageText}>+ Add</Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          style={[styles.submitBtn, (!isValid || createMutation.isPending) && styles.submitBtnDisabled]}
          onPress={() => createMutation.mutate()}
          disabled={!isValid || createMutation.isPending}
        >
          {createMutation.isPending
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.submitBtnText}>Create Product</Text>
          }
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1A1A2E', paddingHorizontal: 16, paddingVertical: 14 },
  back: { color: '#fff', fontSize: 22 },
  title: { color: '#fff', fontWeight: '700', fontSize: 16 },
  scroll: { padding: 16, gap: 14 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16 },
  cardTitle: { fontWeight: '700', fontSize: 14, color: '#111827', marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '600', color: '#374151', marginBottom: 4, marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#111827' },
  textarea: { minHeight: 80, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: 10 },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  catChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  catChipActive: { backgroundColor: '#E94560', borderColor: '#E94560' },
  catChipText: { fontSize: 12, color: '#374151' },
  catChipTextActive: { color: '#fff' },
  imageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  imageThumbnail: { width: 72, height: 72, borderRadius: 10, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center' },
  addImageBtn: { width: 72, height: 72, borderRadius: 10, borderWidth: 2, borderColor: '#E5E7EB', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  addImageText: { color: '#E94560', fontWeight: '700', fontSize: 13 },
  submitBtn: { backgroundColor: '#E94560', borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
