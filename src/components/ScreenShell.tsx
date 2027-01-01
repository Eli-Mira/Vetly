import type { ReactNode } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';
import { colors, layout, spacing } from '@/theme/tokens';

export interface ScreenShellProps {
  children: ReactNode;
  rtl?: boolean;
  backgroundColor?: string;
  noPadding?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  /** Paints the status-bar safe area with a brand colour (e.g. purple hero screens). */
  topInsetColor?: string;
  /** Optional SafeAreaView edges override (e.g. omit 'bottom' on tab screens). */
  edges?: readonly Edge[];
}

const DEFAULT_EDGES: readonly Edge[] = ['top', 'bottom', 'left', 'right'];

export function ScreenShell({
  children,
  rtl = false,
  backgroundColor = colors.surface.bg,
  noPadding = false,
  header,
  footer,
  scroll = false,
  topInsetColor,
  edges = DEFAULT_EDGES,
}: ScreenShellProps) {
  const insets = useSafeAreaInsets();
  const effectiveEdges = topInsetColor ? edges.filter((edge) => edge !== 'top') : edges;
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
      <SafeAreaView edges={effectiveEdges} style={pageStyle}>
        {topInsetColor && insets.top > 0 ? (
          <View
            pointerEvents="none"
            style={[styles.topInset, { height: insets.top, backgroundColor: topInsetColor }]}
          />
        ) : null}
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
  topInset: {
    width: '100%',
    zIndex: 30,
  },
  scrollContainer: {
    flex: 1,
    overflow: 'hidden',
  },
});
