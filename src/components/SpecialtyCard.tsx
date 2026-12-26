import { Pressable, StyleSheet, View } from 'react-native';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import { AppText } from './shared';

export interface SpecialtyCardProps {
  title: string;
  icon: IconName;
  active?: boolean;
  onPress?: () => void;
}

export function SpecialtyCard({ title, icon, active = false, onPress }: SpecialtyCardProps) {
  const content = (
    <>
      <View style={[styles.iconWrap, active ? styles.iconActive : undefined]}>
        <Icon name={icon} color={active ? colors.text.inverse : colors.brand.primary} />
      </View>
      <AppText style={{ ...typography.supportMedium, textAlign: 'center', color: active ? colors.brand.primary : colors.text.primary }}>
        {title}
      </AppText>
    </>
  );
  const style = [styles.card, active ? styles.active : undefined];
  if (!onPress) return <View style={style}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [style, pressed ? { opacity: 0.85 } : undefined]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: layout.minTouchTarget,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.card,
    backgroundColor: colors.surface.card,
    borderColor: colors.border.subtle,
    borderWidth: 1,
  },
  active: { borderColor: colors.brand.primary, backgroundColor: colors.brand.lavenderSoft },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand.lavenderSoft,
  },
  iconActive: { backgroundColor: colors.brand.primary },
});
