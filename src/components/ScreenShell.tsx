import type { ReactNode } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, layout, spacing } from '@/theme/tokens';

export interface ScreenShellProps {
  children: ReactNode;
  rtl?: boolean;
  backgroundColor?: string;
  noPadding?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
}

export function ScreenShell({
  children,
  rtl = false,
  backgroundColor = colors.surface.bg,
  noPadding = false,
  header,
  footer,
  scroll = false,
}: ScreenShellProps) {
  const pageStyle: ViewStyle = {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? layout.mobileFrameMaxWidth : undefined,
    alignSelf: Platform.OS === 'web' ? 'center' : undefined,
    borderLeftWidth: Platform.OS === 'web' ? StyleSheet.hairlineWidth : 0,
    borderRightWidth: Platform.OS === 'web' ? StyleSheet.hairlineWidth : 0,
    borderColor: colors.border.subtle,
    backgroundColor,
    paddingHorizontal: noPadding ? 0 : spacing.lg,
    direction: rtl ? 'rtl' : 'ltr',
  };
  return (
    <View style={{ flex: 1, backgroundColor }}>
      <SafeAreaView style={pageStyle}>
        {header ? <View style={styles.headerContainer}>{header}</View> : null}
        {scroll ? (
          <View style={styles.scrollContainer}>
            <ScrollView
              contentContainerStyle={{ flexGrow: 1, paddingBottom: spacing.xl, direction: rtl ? 'rtl' : 'ltr' }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>
          </View>
        ) : (
          <View style={[styles.scrollContainer, { direction: rtl ? 'rtl' : 'ltr' }]}>{children}</View>
        )}
        {footer}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    backgroundColor: colors.surface.card,
    zIndex: 20,
    elevation: 6,
  },
  scrollContainer: {
    flex: 1,
    overflow: 'hidden',
  },
});
