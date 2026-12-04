import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { DataV2 } from './model';
import { planNotifikacii } from './logic/notifikacie';

export const CHANNEL_ID = 'zvieratko';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function setupNotifications(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Terárium',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 200, 120, 200],
        lightColor: '#E8A33D',
      });
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

let queue: Promise<void> = Promise.resolve();

/** Zruší všetky naplánované notifikácie a naplánuje nové podľa aktuálneho stavu. */
export function rescheduleNotifications(data: DataV2, now: number) {
  if (Platform.OS === 'web') return queue;
  queue = queue.then(async () => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      for (const n of planNotifikacii(data, now)) {
        await Notifications.scheduleNotificationAsync({
          content: { title: n.title, body: n.body },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at, channelId: CHANNEL_ID },
        });
      }
    } catch {
      // Bez povolenia notifikácií appka funguje ďalej, len jašterice nebudú písať.
    }
  });
  return queue;
}
