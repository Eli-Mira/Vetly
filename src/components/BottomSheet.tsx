import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';
import { useAppRtl } from '@/theme/rtl-context';
import { Icon } from './Icon';
import { AppText } from './shared';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  rtl?: boolean;
}

export function BottomSheet({ visible, onClose, title, children, footer, rtl }: BottomSheetProps) {
  const appRtl = useAppRtl();
  const effectiveRtl = rtl ?? appRtl.isRTL;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={effectiveRtl ? 'إغلاق النافذة' : 'Close sheet'}
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <SafeAreaView
          edges={['bottom']}
          style={[styles.sheet, { direction: effectiveRtl ? 'rtl' : 'ltr' }]}
        >
          <View style={styles.header}>
            <AppText style={{ ...typography.section, flex: 1 }}>{title}</AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={effectiveRtl ? 'إغلاق' : 'Close'}
              onPress={onClose}
              style={styles.close}
            >
              <Icon name="X" size={20} color={colors.text.primary} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: `${colors.text.primary}99`,
  },
  sheet: {
    maxHeight: '88%',
    minHeight: '35%',
    backgroundColor: colors.surface.card,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    overflow: 'hidden',
  },
  header: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    paddingStart: spacing.xl,
    paddingEnd: spacing.md,
    borderBottomWidth: 1,
    borderColor: colors.border.subtle,
  },
  close: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { padding: spacing.xl, gap: spacing.md },
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
});
