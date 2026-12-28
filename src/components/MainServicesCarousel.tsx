import { ScrollView, StyleSheet, View } from 'react-native';
import { isRTL, t, type Language } from '@/i18n/translations';
import { colors, spacing } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import { AnimatedPressable } from './Motion';
import { AppText } from './shared';

export type MainServiceId = 'doctors' | 'pharmacy' | 'doctor_visit' | 'labs';

export interface MainServicesCarouselProps {
  activeId?: MainServiceId;
  onSelect: (id: MainServiceId) => void;
  lang?: Language;
  rtl?: boolean;
}

interface ServiceItemConfig {
  id: MainServiceId;
  icon: IconName;
  titleKey: string;
  subtitleKey: string;
}

const SERVICES: readonly ServiceItemConfig[] = [
  {
    id: 'doctors',
    icon: 'Stethoscope',
    titleKey: 'serviceDoctorsTitle',
    subtitleKey: 'serviceDoctorsSub',
  },
  {
    id: 'pharmacy',
    icon: 'Pill',
    titleKey: 'servicePharmacyTitle',
    subtitleKey: 'servicePharmacySub',
  },
  {
    id: 'doctor_visit',
    icon: 'BriefcaseMedical',
    titleKey: 'serviceDoctorVisitTitle',
    subtitleKey: 'serviceDoctorVisitSub',
  },
  {
    id: 'labs',
    icon: 'FlaskConical',
    titleKey: 'serviceLabsTitle',
    subtitleKey: 'serviceLabsSub',
  },
];

export function MainServicesCarousel({
  activeId,
  onSelect,
  lang = 'en',
  rtl,
}: MainServicesCarouselProps) {
  const isRightToLeft = rtl ?? isRTL(lang);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      style={styles.bleed}
      contentContainerStyle={styles.track}
    >
      {SERVICES.map((service) => {
        const active = service.id === activeId;
        const title = t(lang, service.titleKey);
        const subtitle = t(lang, service.subtitleKey);

        return (
          <AnimatedPressable
            key={service.id}
            accessibilityRole="button"
            accessibilityLabel={`${title}, ${subtitle}`}
            accessibilityState={{ selected: active }}
            haptic
            scaleTo={0.96}
            onPress={() => onSelect(service.id)}
            style={[
              styles.card,
              active ? styles.cardActive : styles.cardInactive,
              styles.alignStart,
            ]}
          >
            <View
              style={[
                styles.iconBadge,
                active ? styles.iconBadgeActive : styles.iconBadgeInactive,
              ]}
            >
              <Icon
                name={service.icon}
                size={22}
                color={colors.brand.primary}
                strokeWidth={2}
              />
            </View>

            <View style={[styles.copy, styles.alignStart]}>
              <AppText
                numberOfLines={1}
                style={[
                  styles.title,
                  {
                    color: active ? colors.text.inverse : colors.text.primary,
                    textAlign: isRightToLeft ? 'right' : 'left',
                  },
                ]}
              >
                {title}
              </AppText>
              <AppText
                numberOfLines={1}
                style={[
                  styles.subtitle,
                  {
                    color: active ? 'rgba(255,255,255,0.85)' : colors.text.secondary,
                    textAlign: isRightToLeft ? 'right' : 'left',
                  },
                ]}
              >
                {subtitle}
              </AppText>
            </View>
          </AnimatedPressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bleed: {
    marginHorizontal: -spacing.lg,
  },
  track: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
  },
  card: {
    width: 146,
    height: 152,
    borderRadius: 24,
    padding: 16,
    justifyContent: 'space-between',
  },
  cardActive: {
    backgroundColor: colors.brand.primary,
    borderWidth: 1,
    borderColor: colors.brand.primary,
    shadowColor: colors.brand.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
  cardInactive: {
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  alignStart: {
    alignItems: 'flex-start',
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  iconBadge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeActive: {
    backgroundColor: colors.text.inverse,
  },
  iconBadgeInactive: {
    backgroundColor: colors.brand.lavenderSoft,
  },
  copy: {
    width: '100%',
    gap: 2,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
});
