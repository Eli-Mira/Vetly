import { StyleSheet, View } from 'react-native';
import { colors, radii, spacing, typography } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import { AnimatedPressable } from './Motion';
import { AppText } from './shared';

export interface SpecialtyCardProps {
  title: string;
  icon: IconName;
  active?: boolean;
  horizontal?: boolean;
  onPress?: () => void;
}

export function SpecialtyCard({
  title,
  icon,
  active = false,
  horizontal = false,
  onPress,
}: SpecialtyCardProps) {
  const content = (
    <>
      <View style={[styles.iconWrap, active ? styles.iconActive : undefined]}>
        <Icon
          name={icon}
          size={26}
          color={active ? colors.text.inverse : colors.brand.primary}
        />
      </View>
      <AppText
        numberOfLines={2}
        style={[
          typography.supportMedium,
          styles.title,
          { color: active ? colors.brand.primary : colors.text.primary },
        ]}
      >
        {title}
      </AppText>
    </>
  );

  const cardStyle = [
    styles.card,
    horizontal ? styles.cardHorizontal : styles.cardGrid,
    active ? styles.active : undefined,
  ];

  if (!onPress) return <View style={cardStyle}>{content}</View>;

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      scaleTo={0.96}
      containerStyle={horizontal ? undefined : styles.gridContainer}
      style={cardStyle}
    >
      {content}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  gridContainer: {
    flex: 1,
    minWidth: 0,
  },
  card: {
    minHeight: 132,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: 20,
    backgroundColor: colors.surface.card,
    borderColor: colors.border.subtle,
    borderWidth: 1,
  },
  cardHorizontal: {
    width: 144,
  },
  cardGrid: {
    flex: 1,
    width: '100%',
  },
  active: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
  iconWrap: {
    width: 58,
    height: 58,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand.lavenderSoft,
  },
  iconActive: {
    backgroundColor: colors.brand.primary,
  },
  title: {
    textAlign: 'center',
    fontWeight: '600',
  },
});
