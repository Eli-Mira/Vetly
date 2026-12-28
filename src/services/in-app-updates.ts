import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Updates from 'expo-updates';
import type { Language } from '@/i18n/translations';

export type InAppUpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'ready'
  | 'up_to_date'
  | 'error';

export interface LocalizedUpdateNotification {
  title: string;
  body: string;
  ctaLabel: string;
}

const UPDATE_CHANNEL_ID = 'vetly-updates';
let foregroundHandlerConfigured = false;

export function getLocalizedUpdateNotification(
  lang: Language,
): LocalizedUpdateNotification {
  if (lang === 'ar') {
    return {
      title: 'تحديث جديد متاح لـ VETLY',
      body: 'اضغط لتثبيت أحدث التحسينات مباشرة داخل التطبيق بدون تحميل ملف جديد.',
      ctaLabel: 'تحديث الآن',
    };
  }
  return {
    title: 'New VETLY Update Ready',
    body: 'Tap to install the latest improvements directly inside VETLY—no external download needed.',
    ctaLabel: 'Update Now',
  };
}

export function isNativeOtaSupported(): boolean {
  const isDev = typeof __DEV__ !== 'undefined' && __DEV__;
  return Platform.OS !== 'web' && !isDev && Boolean(Updates.isEnabled);
}

export async function checkForInAppUpdate(): Promise<{
  isAvailable: boolean;
  supported: boolean;
  error?: boolean;
}> {
  if (!isNativeOtaSupported()) {
    return { isAvailable: false, supported: false };
  }
  try {
    const result = await Updates.checkForUpdateAsync();
    return { isAvailable: Boolean(result?.isAvailable), supported: true };
  } catch {
    return { isAvailable: false, supported: true, error: true };
  }
}

export async function downloadAndApplyInAppUpdate(): Promise<{
  applied: boolean;
  error?: string;
}> {
  if (!isNativeOtaSupported()) {
    return {
      applied: false,
      error: 'In-app updates are only available on installed native builds.',
    };
  }
  try {
    const result = await Updates.fetchUpdateAsync();
    if (!result?.isNew) {
      return { applied: false, error: 'No new update package was downloaded.' };
    }
    await Updates.reloadAsync();
    return { applied: true };
  } catch {
    return {
      applied: false,
      error: 'Unable to download the update right now. Please try again.',
    };
  }
}

export async function scheduleLocalizedUpdateNotification(
  lang: Language,
): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  try {
    if (!foregroundHandlerConfigured) {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      foregroundHandlerConfigured = true;
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(UPDATE_CHANNEL_ID, {
        name: lang === 'ar' ? 'تحديثات VETLY' : 'VETLY Updates',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    const current = await Notifications.getPermissionsAsync();
    let granted =
      current.granted ||
      current.status === 'granted' ||
      current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;

    if (!granted && current.canAskAgain !== false) {
      const requested = await Notifications.requestPermissionsAsync();
      granted =
        requested.granted ||
        requested.status === 'granted' ||
        requested.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
    }

    if (!granted) return false;

    const { title, body } = getLocalizedUpdateNotification(lang);
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { route: '/account/settings', kind: 'in_app_update' },
      },
      trigger: null,
    });
    return true;
  } catch {
    return false;
  }
}
