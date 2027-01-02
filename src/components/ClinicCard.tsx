import { StyleSheet, View } from 'react-native';
import type { Clinic } from '@/data/canonical-dataset';
import { localizeDataText, localizeList, localizeMetric } from '@/i18n/data-localizer';
import { translateStatus, type Language } from '@/i18n/translations';
import { colors, radii, spacing, typography } from '@/theme/tokens';
import { Icon } from './Icon';
import { AnimatedPressable } from './Motion';
import { StatusBadge } from './StatusBadge';
import { AppText, ImageFrame } from './shared';

export interface ClinicCardProps {
  clinic: Clinic;
  compact?: boolean;
  onPress?: () => void;
  lang?: Language;
}

export function ClinicCard({ clinic, compact = false, onPress, lang = 'en' }: ClinicCardProps) {
  const clinicName = localizeDataText(lang, clinic.name);
  const clinicDistance = localizeMetric(lang, clinic.distance);
  const cardAccessibilityLabel = `${clinicName}, ${clinic.rating.toFixed(1)}, ${clinicDistance}, ${translateStatus(lang, clinic.status)}`;

  if (compact) {
    const compactBody = (
      <>
        <ImageFrame uri={clinic.imageUrl} style={styles.compactImage} />
        <View style={{ flex: 1, minWidth: 0, gap: spacing.xs }}>
          <AppText style={typography.cardTitle} numberOfLines={1}>
            {clinicName}
          </AppText>
          <View style={styles.row}>
            <Icon name="Star" size={15} color={colors.accent.amber} filled />
            <AppText style={typography.supportMedium}>{clinic.rating.toFixed(1)}</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              · {clinicDistance}
            </AppText>
          </View>
          <StatusBadge label={clinic.status} lang={lang} />
        </View>
      </>
    );

    if (onPress) {
      return (
        <AnimatedPressable
          onPress={onPress}
          scaleTo={0.985}
          accessibilityRole="button"
          accessibilityLabel={cardAccessibilityLabel}
          style={[styles.card, styles.compact]}
        >
          {compactBody}
        </AnimatedPressable>
      );
    }

    return <View style={[styles.card, styles.compact]}>{compactBody}</View>;
  }

  const localizedServices = localizeList(lang, clinic.services.slice(0, 3));
  const fullBody = (
    <>
      <View style={styles.coverWrap}>
        <ImageFrame uri={clinic.imageUrl} style={styles.cover} />
        {clinic.inspected ? (
          <View style={styles.inspected}>
            <StatusBadge label="Clinic Inspected" lang={lang} />
          </View>
        ) : null}
      </View>
      <View style={styles.content}>
        <AppText style={typography.cardTitle}>{clinicName}</AppText>
        <View style={styles.row}>
          <Icon name="Star" size={15} color={colors.accent.amber} filled />
          <AppText style={typography.supportMedium}>{clinic.rating.toFixed(1)}</AppText>
          <AppText style={{ ...typography.support, color: colors.text.secondary }}>
            ({clinic.reviews})
          </AppText>
          <View style={{ flex: 1 }} />
          <Icon name="MapPin" size={15} color={colors.text.secondary} />
          <AppText style={{ ...typography.support, color: colors.text.secondary }}>
            {clinicDistance}
          </AppText>
        </View>
        <AppText style={{ ...typography.support, color: colors.text.secondary }}>
          {localizeDataText(lang, clinic.address)}
        </AppText>
        <View style={styles.row}>
          <StatusBadge label={clinic.status} lang={lang} />
          <AppText
            style={{ ...typography.support, color: colors.text.secondary, flex: 1 }}
            numberOfLines={1}
          >
            {localizeDataText(lang, clinic.hours)}
          </AppText>
        </View>
        <View style={styles.services}>
          {localizedServices.map((service) => (
            <AppText key={service} style={styles.service} numberOfLines={1}>
              {service}
            </AppText>
          ))}
        </View>
      </View>
    </>
  );

  if (onPress) {
    return (
      <AnimatedPressable
        onPress={onPress}
        scaleTo={0.985}
        accessibilityRole="button"
        accessibilityLabel={cardAccessibilityLabel}
        style={styles.card}
      >
        {fullBody}
      </AnimatedPressable>
    );
  }

  return <View style={styles.card}>{fullBody}</View>;
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    backgroundColor: colors.surface.card,
    borderColor: colors.border.subtle,
    borderWidth: 1,
    borderRadius: radii.card,
  },
  coverWrap: { position: 'relative' },
  cover: { width: '100%', height: 148, backgroundColor: colors.brand.lavenderSoft },
  inspected: { position: 'absolute', top: spacing.sm, start: spacing.sm },
  content: { padding: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  services: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' },
  service: {
    ...typography.chip,
    color: colors.text.body,
    backgroundColor: colors.surface.soft,
    overflow: 'hidden',
    borderRadius: radii.chip,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  compact: { flexDirection: 'row', padding: spacing.sm, gap: spacing.md, alignItems: 'center' },
  compactImage: {
    width: 84,
    height: 84,
    borderRadius: radii.chip,
    backgroundColor: colors.brand.lavenderSoft,
  },
});
