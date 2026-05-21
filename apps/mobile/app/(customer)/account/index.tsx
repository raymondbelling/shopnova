import { View, Text, Pressable, StyleSheet, ScrollView, Alert } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { apiFetch } from '../../../src/lib/api';
import { useAuthStore } from '../../../src/stores/auth.store';
import { tokenStore } from '../../../src/lib/tokenStore';
import { SafeAreaView } from 'react-native-safe-area-context';

interface UserProfile {
  id: string; name: string; email: string; phone: string | null; avatarUrl: string | null;
}

export default function AccountScreen() {
  const user = useAuthStore(s => s.user);

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: () => apiFetch<UserProfile>('/api/v1/users/me'),
    staleTime: 5 * 60 * 1000,
  });

  async function handleLogout() {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out', style: 'destructive',
        onPress: async () => {
          useAuthStore.getState().clear();
          await tokenStore.clearAll();
          router.replace('/auth/login');
        },
      },
    ]);
  }

  const menuItems = [
    { icon: '📍', label: 'Manage Addresses', onPress: () => router.push('/(customer)/account/addresses' as Parameters<typeof router.push>[0]) },
    { icon: '📦', label: 'My Orders', onPress: () => router.push('/(customer)/orders/index' as Parameters<typeof router.push>[0]) },
    { icon: '🔔', label: 'Notifications', onPress: () => {} },
    { icon: '🔒', label: 'Privacy & Security', onPress: () => {} },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        {/* Profile header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            {user?.avatarUrl
              ? <Text>Avatar</Text>
              : <Text style={styles.avatarText}>{user?.name?.[0]?.toUpperCase() ?? '?'}</Text>
            }
          </View>
          <Text style={styles.name}>{profile?.name ?? user?.name ?? '—'}</Text>
          <Text style={styles.email}>{profile?.email ?? user?.email ?? ''}</Text>
          {profile?.phone && <Text style={styles.phone}>{profile.phone}</Text>}
        </View>

        {/* Menu */}
        <View style={styles.menu}>
          {menuItems.map((item, i) => (
            <Pressable key={i} style={styles.menuItem} onPress={item.onPress}>
              <Text style={styles.menuIcon}>{item.icon}</Text>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Text style={styles.menuChevron}>›</Text>
            </Pressable>
          ))}
        </View>

        {/* Logout */}
        <Pressable style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>

        <Text style={styles.version}>ShopNova v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  profileHeader: { backgroundColor: '#1A1A2E', alignItems: 'center', paddingVertical: 32, paddingHorizontal: 20 },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#E94560', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarText: { color: '#fff', fontSize: 28, fontWeight: '700' },
  name: { color: '#fff', fontSize: 18, fontWeight: '700' },
  email: { color: '#9CA3AF', fontSize: 13, marginTop: 3 },
  phone: { color: '#9CA3AF', fontSize: 12, marginTop: 2 },
  menu: { backgroundColor: '#fff', borderRadius: 14, marginHorizontal: 16, marginTop: 16, overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F3F4F6', gap: 12 },
  menuIcon: { fontSize: 20 },
  menuLabel: { flex: 1, fontSize: 15, color: '#111827' },
  menuChevron: { fontSize: 20, color: '#9CA3AF' },
  logoutBtn: { marginHorizontal: 16, marginTop: 20, backgroundColor: '#FEF2F2', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  logoutText: { color: '#EF4444', fontWeight: '700', fontSize: 15 },
  version: { textAlign: 'center', color: '#9CA3AF', fontSize: 12, marginTop: 24, marginBottom: 32 },
});
