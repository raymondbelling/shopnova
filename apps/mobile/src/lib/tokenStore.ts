import * as SecureStore from 'expo-secure-store';

export const tokenStore = {
  async saveRefresh(token: string) {
    await SecureStore.setItemAsync('refresh_token', token);
  },
  async getRefresh(): Promise<string | null> {
    return SecureStore.getItemAsync('refresh_token');
  },
  async clearAll() {
    await SecureStore.deleteItemAsync('refresh_token');
  },
};
