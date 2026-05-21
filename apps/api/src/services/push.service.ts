import { createRequire } from 'module';
import type { ExpoPushMessage } from 'expo-server-sdk';

const _require = createRequire(import.meta.url);
const expoSdk = _require('expo-server-sdk') as { default: { new(opts?: { useFcmV1?: boolean }): { chunkPushNotifications: Function; sendPushNotificationsAsync: Function }; isExpoPushToken: (t: string) => boolean } };
const ExpoClass = expoSdk.default ?? expoSdk;
const expo = new ExpoClass({ useFcmV1: true });
const ExpoStatic = ExpoClass as unknown as { isExpoPushToken: (t: string) => boolean };

export const pushService = {
  async send(to: string, title: string, body: string, data?: Record<string, unknown>): Promise<void> {
    if (!ExpoStatic.isExpoPushToken(to)) return;
    const msg: ExpoPushMessage = { to, sound: 'default', title, body, data };
    const chunks = expo.chunkPushNotifications([msg]);
    for (const chunk of chunks) {
      await expo.sendPushNotificationsAsync(chunk);
    }
  },
};
