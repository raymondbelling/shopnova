import { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'ShopNova',
  slug: 'shopnova',
  scheme: 'shopnova',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#1A1A2E',
  },
  assetBundlePatterns: ['**/*'],
  ios: { supportsTablet: true, bundleIdentifier: 'co.za.shopnova.app' },
  android: { adaptiveIcon: { foregroundImage: './assets/adaptive-icon.png', backgroundColor: '#1A1A2E' }, package: 'co.za.shopnova.app' },
  web: { bundler: 'metro' },
  plugins: [
    'expo-router',
    ['expo-notifications', { color: '#E94560' }],
    ['expo-location', {
      locationAlwaysAndWhenInUsePermission: 'ShopNova delivery needs your location to track deliveries.',
    }],
    ['expo-camera', { cameraPermission: 'ShopNova uses your camera for proof of delivery photos.' }],
    ['expo-image-picker', { photosPermission: 'ShopNova uses your photos to upload product images.' }],
  ],
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001',
    eas: { projectId: 'shopnova-project-id' },
  },
};

export default config;
