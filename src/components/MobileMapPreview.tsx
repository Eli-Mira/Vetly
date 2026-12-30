import { Pressable, StyleSheet, View } from 'react-native';
import type { Clinic } from '@/data/canonical-dataset';
import { localizeDataText, localizeMetric } from '@/i18n/data-localizer';
import type { Language } from '@/i18n/translations';
import { useAppRtl } from '@/theme/rtl-context';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';
import { Icon } from './Icon';
import { StatusBadge } from './StatusBadge';
import { AppText } from './shared';

export interface MobileMapPreviewProps {
  clinics: Clinic[];
  selectedClinicId?: string;
  onSelectClinic?: (clinic: Clinic) => void;
  height?: number;
  lang?: Language;
}

export function MobileMapPreview({
  clinics,
  selectedClinicId,
  onSelectClinic,
  height = 250,
  lang,
}: MobileMapPreviewProps) {
  const appRtl = useAppRtl();
  const effectiveLang = lang ?? appRtl.lang;
  const isAr = effectiveLang === 'ar';
  const selected = clinics.find((clinic) => clinic.id === selectedClinicId) ?? clinics[0];
  return (
    <View style={{ gap: spacing.md }}>
      <View
        accessibilityLabel={isAr ? 'معاينة خريطة العيادات' : 'Clinic map preview'}
        style={[styles.map, { height }]}
      >
        <View pointerEvents="none" style={styles.roadA} />
        <View pointerEvents="none" style={styles.roadB} />
        <View pointerEvents="none" style={styles.roadC} />
        <View pointerEvents="none" style={styles.park} />
        {clinics.map((clinic) => {
          const active = clinic.id === selected?.id;
          const left = `${Math.min(96, Math.max(4, clinic.mapCoords.x))}%` as `${number}%`;
          const top = `${Math.min(90, Math.max(10, clinic.mapCoords.y))}%` as `${number}%`;
          const clinicName = localizeDataText(effectiveLang, clinic.name);
          return (
            <Pressable
              key={clinic.id}
              accessibilityRole="button"
              accessibilityLabel={isAr ? `اختيار ${clinicName}` : `Select ${clinicName}`}
              accessibilityState={{ selected: active }}
              onPress={() => onSelectClinic?.(clinic)}
              style={[
                styles.pin,
                { left, top, backgroundColor: active ? colors.brand.primary : colors.surface.card },
              ]}
            >
              <Icon name="MapPin" size={active ? 22 : 18} color={active ? colors.text.inverse : colors.brand.primary} />
            </Pressable>
          );
        })}
      </View>
      {selected ? (
        <View style={styles.callout}>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <AppText style={typography.bodyMedium} numberOfLines={1}>
              {localizeDataText(effectiveLang, selected.name)}
            </AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }} numberOfLines={1}>
              {localizeDataText(effectiveLang, selected.location)} · {localizeMetric(effectiveLang, selected.distance)}
            </AppText>
          </View>
          <StatusBadge label={selected.status} lang={effectiveLang} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    height: 250,
    overflow: 'hidden',
    position: 'relative',
    borderRadius: radii.card,
    backgroundColor: colors.brand.lavenderSoft,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  roadA: {
    position: 'absolute',
    width: '125%',
    height: 18,
    top: '40%',
    left: '-10%',
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.surface.card,
    transform: [{ rotate: '-12deg' }],
  },
  roadB: {
    position: 'absolute',
    width: '115%',
    height: 14,
    top: '67%',
    left: '-8%',
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.surface.card,
    transform: [{ rotate: '18deg' }],
  },
  roadC: {
    position: 'absolute',
    width: 16,
    height: '120%',
    left: '55%',
    top: '-8%',
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: colors.surface.card,
    transform: [{ rotate: '22deg' }],
  },
  park: {
    position: 'absolute',
    width: '27%',
    height: '25%',
    right: '7%',
    bottom: '8%',
    borderRadius: radii.container,
    backgroundColor: colors.status.successBg,
  },
  pin: {
    position: 'absolute',
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    marginLeft: -layout.minTouchTarget / 2,
    marginTop: -layout.minTouchTarget / 2,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  callout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.surface.card,
    borderColor: colors.border.subtle,
    borderWidth: 1,
    borderRadius: radii.card,
  },
});
