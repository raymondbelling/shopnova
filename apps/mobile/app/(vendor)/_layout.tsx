import { Tabs } from 'expo-router';
import { Text } from 'react-native';

export default function VendorLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#E94560',
        tabBarInactiveTintColor: '#6B7280',
        tabBarStyle: { backgroundColor: '#ffffff', borderTopColor: '#F3F4F6' },
        headerStyle: { backgroundColor: '#1A1A2E' },
        headerTintColor: '#ffffff',
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Dashboard', tabBarIcon: ({ color }) => <Text style={{ fontSize: 22, color }}>📊</Text> }}
      />
      <Tabs.Screen
        name="products/index"
        options={{ title: 'Products', tabBarIcon: ({ color }) => <Text style={{ fontSize: 22, color }}>🏷️</Text> }}
      />
      <Tabs.Screen
        name="orders/index"
        options={{ title: 'Orders', tabBarIcon: ({ color }) => <Text style={{ fontSize: 22, color }}>📦</Text> }}
      />
      {/* Hidden screens */}
      <Tabs.Screen name="products/new" options={{ href: null }} />
      <Tabs.Screen name="products/[id]" options={{ href: null }} />
      <Tabs.Screen name="orders/[id]" options={{ href: null }} />
    </Tabs>
  );
}
