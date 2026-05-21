import { useState, useCallback } from 'react';
import { View, Text, TextInput, Pressable, FlatList, Image, StyleSheet, ActivityIndicator } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { apiFetch } from '../../src/lib/api';
import { SafeAreaView } from 'react-native-safe-area-context';

interface ProductCard {
  id: string; name: string; slug: string; price: string; compareAtPrice: string | null;
  stock: number; images: Array<{ url: string; altText: string | null; isPrimary: boolean }>;
  vendor: { storeName: string };
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useState(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  });
  return debounced;
}

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('');
  const debouncedQuery = useDebounce(query, 300);

  const params = new URLSearchParams({ limit: '24' });
  if (debouncedQuery) params.set('search', debouncedQuery);
  if (sort) params.set('sort', sort);

  const { data, isLoading } = useQuery({
    queryKey: ['products-search', debouncedQuery, sort],
    queryFn: () => apiFetch<{ data: ProductCard[]; meta: { total: number } }>(`/api/v1/products?${params}`),
    staleTime: 30_000,
  });

  const products = data?.data ?? [];

  return (
    <SafeAreaView style={styles.container}>
      {/* Search bar */}
      <View style={styles.searchBar}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search products, brands…"
          placeholderTextColor="#9CA3AF"
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          autoCapitalize="none"
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery('')}>
            <Text style={{ color: '#9CA3AF', fontSize: 18 }}>×</Text>
          </Pressable>
        )}
      </View>

      {/* Sort chips */}
      <View style={styles.sortRow}>
        {[
          { label: 'Newest', value: 'createdAt:desc' },
          { label: 'Price ↑', value: 'price:asc' },
          { label: 'Price ↓', value: 'price:desc' },
          { label: 'Rated', value: 'averageRating:desc' },
        ].map(opt => (
          <Pressable key={opt.value}
            onPress={() => setSort(s => s === opt.value ? '' : opt.value)}
            style={[styles.chip, sort === opt.value && styles.chipActive]}>
            <Text style={[styles.chipText, sort === opt.value && styles.chipTextActive]}>{opt.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Results */}
      {isLoading ? (
        <ActivityIndicator color="#E94560" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={products}
          keyExtractor={i => i.id}
          numColumns={2}
          columnWrapperStyle={{ gap: 8, paddingHorizontal: 12 }}
          contentContainerStyle={{ paddingVertical: 8, gap: 8 }}
          ListHeaderComponent={
            data?.meta && <Text style={styles.resultCount}>{data.meta.total} results{query ? ` for "${query}"` : ''}</Text>
          }
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 60 }}>
              <Text style={{ fontSize: 40 }}>🔍</Text>
              <Text style={{ color: '#6B7280', marginTop: 8 }}>{query ? 'No results found' : 'Start typing to search'}</Text>
            </View>
          }
          renderItem={({ item }) => {
            const img = item.images.find(i => i.isPrimary) ?? item.images[0];
            return (
              <Pressable style={styles.card} onPress={() => router.push({
                pathname: '/(customer)/search', params: { detail: item.slug }
              })}>
                <View style={styles.cardImg}>
                  {img
                    ? <Image source={{ uri: img.url }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    : <Text style={{ fontSize: 30 }}>📦</Text>
                  }
                </View>
                <View style={styles.cardBody}>
                  <Text style={styles.cardVendor} numberOfLines={1}>{item.vendor.storeName}</Text>
                  <Text style={styles.cardName} numberOfLines={2}>{item.name}</Text>
                  <Text style={styles.cardPrice}>R {Number(item.price).toFixed(2)}</Text>
                  {item.stock === 0 && <Text style={styles.oos}>Out of stock</Text>}
                </View>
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
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', marginHorizontal: 12, marginVertical: 10, borderRadius: 12, paddingHorizontal: 12, height: 44, gap: 8, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 3, elevation: 1 },
  searchIcon: { fontSize: 16 },
  searchInput: { flex: 1, fontSize: 15, color: '#111827' },
  sortRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, marginBottom: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB' },
  chipActive: { backgroundColor: '#E94560', borderColor: '#E94560' },
  chipText: { fontSize: 12, color: '#6B7280', fontWeight: '500' },
  chipTextActive: { color: '#fff' },
  resultCount: { fontSize: 13, color: '#6B7280', paddingHorizontal: 12, marginBottom: 8 },
  card: { flex: 1, backgroundColor: '#fff', borderRadius: 12, overflow: 'hidden', elevation: 1 },
  cardImg: { height: 120, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  cardBody: { padding: 8 },
  cardVendor: { fontSize: 10, color: '#9CA3AF' },
  cardName: { fontSize: 12, fontWeight: '600', color: '#111827', lineHeight: 16, marginVertical: 3 },
  cardPrice: { fontSize: 13, fontWeight: '800', color: '#111827' },
  oos: { fontSize: 10, color: '#EF4444', marginTop: 2 },
});
