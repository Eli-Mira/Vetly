import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const AUTH_TOKEN_KEY = 'vetly.auth.token';
const webTokenStore = new Map<string, string>();

const SECURE_STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export async function getAuthToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return webTokenStore.get(AUTH_TOKEN_KEY) ?? null;
  }

  try {
    return await SecureStore.getItemAsync(AUTH_TOKEN_KEY, SECURE_STORE_OPTIONS);
  } catch {
    return null;
  }
}

export async function setAuthToken(token: string): Promise<void> {
  const clean = token.trim();
  if (!clean) {
    throw new Error('Auth token must be a non-empty string.');
  }

  if (Platform.OS === 'web') {
    webTokenStore.set(AUTH_TOKEN_KEY, clean);
    return;
  }

  await SecureStore.setItemAsync(AUTH_TOKEN_KEY, clean, SECURE_STORE_OPTIONS);
}

export async function clearAuthToken(): Promise<void> {
  if (Platform.OS === 'web') {
    webTokenStore.delete(AUTH_TOKEN_KEY);
    return;
  }

  // Fail-closed: propagate deletion errors so callers never assume logout/wipe succeeded.
  await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY, SECURE_STORE_OPTIONS);
}
