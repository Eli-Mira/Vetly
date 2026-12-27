import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { VetlyStoreProvider } from '@/store/vetly-store';
import { colors } from '@/theme/tokens';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <VetlyStoreProvider>
        <StatusBar style="dark" backgroundColor={colors.surface.bg} />
        <Stack screenOptions={{ headerShown: false }} />
      </VetlyStoreProvider>
    </SafeAreaProvider>
  );
}
