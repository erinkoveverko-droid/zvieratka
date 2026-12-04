import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { AppData } from './types';
import { planNotifications } from './logic/notifyPlan';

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
        name: 'Zvieratko',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 200, 120, 200],
        lightColor: '#FF8A65',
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
export function rescheduleNotifications(data: AppData, now: number) {
  queue = queue.then(async () => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      const plan = planNotifications(data.pet, data.tasks, now);
      for (const n of plan) {
        await Notifications.scheduleNotificationAsync({
          content: { title: n.title, body: n.body },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: n.at,
            channelId: CHANNEL_ID,
          },
        });
      }
    } catch {
      // Bez povolenia notifikácií appka funguje ďalej, len zviera nebude kričať.
    }
  });
  return queue;
}
