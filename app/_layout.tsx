import { Platform, StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { VetlyStoreProvider } from '@/store/vetly-store';
import { colors, layout } from '@/theme/tokens';

export default function RootLayout() {
  const content = (
    <SafeAreaProvider>
      <VetlyStoreProvider>
        <StatusBar style="dark" backgroundColor={colors.surface.bg} />
        <Stack screenOptions={{ headerShown: false }} />
      </VetlyStoreProvider>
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
