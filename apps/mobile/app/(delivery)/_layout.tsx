import { Tabs } from 'expo-router';
import { Text } from 'react-native';

export default function DeliveryLayout() {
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
        options={{ title: 'Available', tabBarIcon: ({ color }) => <Text style={{ fontSize: 22, color }}>📋</Text> }}
      />
      <Tabs.Screen
        name="active"
        options={{ title: 'Active', tabBarIcon: ({ color }) => <Text style={{ fontSize: 22, color }}>🚚</Text> }}
      />
    </Tabs>
  );
}
