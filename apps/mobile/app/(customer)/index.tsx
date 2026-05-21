import { useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, RefreshControl, Image } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { apiFetch } from '../../src/lib/api';
import { useAuthStore } from '../../src/stores/auth.store';
import { SafeAreaView } from 'react-native-safe-area-context';

interface ProductCard {
  id: string; name: string; slug: string; price: string; compareAtPrice: string | null;
  averageRating: string; reviewCount: number; stock: number; isFeatured: boolean;
  images: Array<{ url: string; altText: string | null; isPrimary: boolean }>;
  vendor: { storeName: string; storeSlug: string };
  category: { id: string; name: string; slug: string };
}

function ProductTile({ product, onPress }: { product: ProductCard; onPress: () => void }) {
  const img = product.images.find(i => i.isPrimary) ?? product.images[0];
  return (
    <Pressable style={styles.tile} onPress={onPress}>
      <View style={styles.tileImg}>
        {img
          ? <Image source={{ uri: img.url }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          : <Text style={styles.imgPlaceholder}>📦</Text>
        }
        {product.compareAtPrice && (
          <View style={styles.saleBadge}><Text style={styles.saleBadgeText}>SALE</Text></View>
        )}
      </View>
      <View style={styles.tileBody}>
        <Text style={styles.vendorName} numberOfLines={1}>{product.vendor.storeName}</Text>
        <Text style={styles.productName} numberOfLines={2}>{product.name}</Text>
        <View style={styles.priceRow}>
          <Text style={styles.price}>R {Number(product.price).toFixed(2)}</Text>
          {product.compareAtPrice && (
            <Text style={styles.comparePrice}>R {Number(product.compareAtPrice).toFixed(2)}</Text>
          )}
        </View>
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const user = useAuthStore(s => s.user);
  const qc = useQueryClient();

  const { data: featured = [], isLoading, refetch } = useQuery({
    queryKey: ['products', 'featured'],
    queryFn: () => apiFetch<{ data: ProductCard[] }>('/api/v1/products?isFeatured=true&limit=8')
      .then(r => r.data ?? r as unknown as ProductCard[]),
    staleTime: 5 * 60 * 1000,
  });

  const { data: newArrivals = [] } = useQuery({
    queryKey: ['products', 'new-arrivals'],
    queryFn: () => apiFetch<{ data: ProductCard[] }>('/api/v1/products?sort=createdAt:desc&limit=20&isPublished=true')
      .then(r => r.data ?? r as unknown as ProductCard[]),
    staleTime: 5 * 60 * 1000,
  });

  const allProducts = [...featured, ...newArrivals.filter(p => !featured.some(f => f.id === p.id))];

  const onRefresh = useCallback(() => {
    qc.invalidateQueries({ queryKey: ['products'] });
    refetch();
  }, [qc, refetch]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {user?.name?.split(' ')[0] ?? 'Shopper'} 👋</Text>
          <View style={styles.logoRow}>
            <Text style={styles.logoWhite}>Shop</Text>
            <Text style={styles.logoBrand}>Nova</Text>
          </View>
        </View>
        <Pressable onPress={() => router.push('/(customer)/search')} style={styles.searchBtn}>
          <Text style={{ color: '#fff', fontSize: 18 }}>🔍</Text>
        </Pressable>
      </View>

      {/* Hero */}
      <View style={styles.hero}>
        <Text style={styles.heroTitle}>Discover{'\n'}Great Deals</Text>
        <Pressable onPress={() => router.push('/(customer)/search')} style={styles.heroBtn}>
          <Text style={styles.heroBtnText}>Shop Now</Text>
        </Pressable>
      </View>

      {/* Products */}
      <FlashList
        data={allProducts}
        renderItem={({ item }) => (
          <ProductTile
            product={item}
            onPress={() => router.push(`/(customer)/search?slug=${item.slug}` as Parameters<typeof router.push>[0])}
          />
        )}
        numColumns={2}
        estimatedItemSize={240}
        keyExtractor={i => i.id}
        contentContainerStyle={{ padding: 8 }}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={onRefresh} tintColor="#E94560" />}
        ListHeaderComponent={<Text style={styles.sectionTitle}>Products</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1A1A2E', paddingHorizontal: 16, paddingVertical: 12 },
  greeting: { color: '#9CA3AF', fontSize: 12 },
  logoRow: { flexDirection: 'row', marginTop: 2 },
  logoWhite: { color: '#fff', fontSize: 20, fontWeight: '800' },
  logoBrand: { color: '#E94560', fontSize: 20, fontWeight: '800' },
  searchBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  hero: { backgroundColor: '#1A1A2E', padding: 16, paddingBottom: 24 },
  heroTitle: { color: '#fff', fontSize: 26, fontWeight: '800', lineHeight: 32 },
  heroBtn: { marginTop: 12, backgroundColor: '#E94560', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 20, alignSelf: 'flex-start' },
  heroBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#111827', padding: 8, paddingBottom: 4 },
  tile: { flex: 1, margin: 6, backgroundColor: '#fff', borderRadius: 14, overflow: 'hidden', elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  tileImg: { height: 140, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  imgPlaceholder: { fontSize: 40 },
  saleBadge: { position: 'absolute', top: 8, left: 8, backgroundColor: '#E94560', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  saleBadgeText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  tileBody: { padding: 10 },
  vendorName: { fontSize: 10, color: '#9CA3AF', marginBottom: 2 },
  productName: { fontSize: 13, fontWeight: '600', color: '#111827', lineHeight: 18, marginBottom: 6 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  price: { fontSize: 14, fontWeight: '800', color: '#111827' },
  comparePrice: { fontSize: 11, color: '#9CA3AF', textDecorationLine: 'line-through' },
});
