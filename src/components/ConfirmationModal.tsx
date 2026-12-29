import type { ReactNode } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { colors, radii, spacing, typography } from '@/theme/tokens';
import { useAppRtl } from '@/theme/rtl-context';
import { Icon } from './Icon';
import { DestructiveButton, PrimaryButton, SecondaryButton } from './Buttons';
import { AppText } from './shared';

export type ConfirmationVariant = 'default' | 'destructive' | 'warning';

export interface ConfirmationModalProps {
  visible: boolean;
  variant?: ConfirmationVariant;
  title: string;
  message: string;
  summary?: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationModal({
  visible,
  variant = 'default',
  title,
  message,
  summary,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: ConfirmationModalProps) {
  const { isRTL } = useAppRtl();
  const color = variant === 'destructive'
    ? colors.status.error
    : variant === 'warning'
      ? colors.status.warning
      : colors.brand.primary;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View accessibilityViewIsModal style={[styles.dialog, { direction: isRTL ? 'rtl' : 'ltr' }]}>
          <View style={[styles.iconWrap, { backgroundColor: variant === 'destructive' ? colors.status.errorBg : variant === 'warning' ? colors.status.warningBg : colors.brand.lavenderSoft }]}>
            <Icon
              name={variant === 'destructive' ? 'AlertTriangle' : variant === 'warning' ? 'AlertTriangle' : 'HelpCircle'}
              size={24}
              color={color}
            />
          </View>
          <AppText style={{ ...typography.section, textAlign: 'center' }}>{title}</AppText>
          <AppText style={{ ...typography.body, color: colors.text.secondary, textAlign: 'center' }}>
            {message}
          </AppText>
          {summary ? <View style={styles.summary}>{summary}</View> : null}
          <View style={styles.actions}>
            {variant === 'destructive' ? (
              <DestructiveButton label={confirmLabel} onPress={onConfirm} fullWidth />
            ) : (
              <PrimaryButton label={confirmLabel} onPress={onConfirm} fullWidth />
            )}
            <SecondaryButton label={cancelLabel} onPress={onCancel} fullWidth />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: `${colors.text.primary}99`,
  },
  dialog: {
    backgroundColor: colors.surface.card,
    borderRadius: radii.container,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summary: { width: '100%' },
  actions: { width: '100%', gap: spacing.sm, paddingTop: spacing.xs },
});
