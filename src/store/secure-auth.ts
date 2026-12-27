import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const AUTH_TOKEN_KEY = 'vetly.auth.token';
const webTokenStore = new Map<string, string>();

export async function getAuthToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return webTokenStore.get(AUTH_TOKEN_KEY) ?? null;
  }

  try {
    return await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setAuthToken(token: string): Promise<void> {
  if (Platform.OS === 'web') {
    webTokenStore.set(AUTH_TOKEN_KEY, token);
    return;
  }

  try {
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
  } catch {
    return;
  }
}

export async function clearAuthToken(): Promise<void> {
  if (Platform.OS === 'web') {
    webTokenStore.delete(AUTH_TOKEN_KEY);
    return;
  }

  try {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
  } catch {
    return;
  }
}
