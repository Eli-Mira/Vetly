import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  Cairo_400Regular,
  Cairo_600SemiBold,
  Cairo_700Bold,
  useFonts,
} from '@expo-google-fonts/cairo';
import { UpdateNotificationBanner } from '@/components/UpdateNotificationBanner';
import { WhatsNewModal } from '@/components/WhatsNewModal';
import { VetlyStoreProvider, useVetlyStore } from '@/store/vetly-store';
import { colors, layout } from '@/theme/tokens';

function WhatsNewModalHost() {
  const store = useVetlyStore();
  return (
    <WhatsNewModal
      visible={store.whatsNewVisible}
      onClose={store.dismissWhatsNew}
      lastSeenVersion={store.lastSeenVersion}
      lang={store.lang}
      updateStatus={store.updateStatus}
      updateError={store.updateErrorMessage}
      onApplyUpdate={() => {
        void store.applyInAppUpdateNow();
      }}
    />
  );
}

function RootNavigator() {
  return (
    <>
      <StatusBar style="dark" backgroundColor={colors.surface.bg} />
      <Stack screenOptions={{ headerShown: false }} />
      <UpdateNotificationBanner />
      <WhatsNewModalHost />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Cairo_400Regular,
    Cairo_600SemiBold,
    Cairo_700Bold,
  });
  const [fontTimedOut, setFontTimedOut] = useState(false);

  useEffect(() => {
    if (fontsLoaded || fontError) return;
    // Never hang startup if offline web fails to fetch Google font assets.
    const timer = setTimeout(() => setFontTimedOut(true), 2000);
    return () => clearTimeout(timer);
  }, [fontsLoaded, fontError]);

  const ready = fontsLoaded || Boolean(fontError) || fontTimedOut;

  const content = (
    <SafeAreaProvider>
      {ready ? (
        <VetlyStoreProvider>
          <RootNavigator />
        </VetlyStoreProvider>
      ) : (
        <View style={styles.fontFallback} />
      )}
    </SafeAreaProvider>
  );

  if (Platform.OS === 'web') {
    return (
      <View style={styles.webBackdrop}>
        <View style={styles.webPhoneFrame}>{content}</View>
      </View>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  fontFallback: {
    flex: 1,
    backgroundColor: '#FBFAFC',
  },
  webBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ECE8F7',
  },
  webPhoneFrame: {
    flex: 1,
    width: '100%',
    maxWidth: layout.mobileFrameMaxWidth,
    backgroundColor: colors.surface.bg,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border.subtle,
    overflow: 'hidden',
  },
});
