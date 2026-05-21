import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useAuthStore } from '../src/stores/auth.store';
import { tokenStore } from '../src/lib/tokenStore';
import { apiFetch } from '../src/lib/api';
import type { RequestUser } from '../src/stores/auth.store';

export default function IndexScreen() {
  useEffect(() => {
    async function init() {
      const refreshToken = await tokenStore.getRefresh();
      if (!refreshToken) {
        router.replace('/auth/login');
        return;
      }

      try {
        const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001';
        const res = await fetch(`${BASE}/api/v1/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) throw new Error('Refresh failed');
        const { data } = await res.json();
        useAuthStore.getState().setAuth(data.user, data.accessToken);
        await tokenStore.saveRefresh(data.refreshToken);

        const role = data.user.role;
        if (role === 'VENDOR') router.replace('/(vendor)');
        else if (role === 'DELIVERY') router.replace('/(delivery)');
        else router.replace('/(customer)');
      } catch {
        router.replace('/auth/login');
      }
    }

    init();
  }, []);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1A1A2E' }}>
      <ActivityIndicator size="large" color="#E94560" />
    </View>
  );
}
