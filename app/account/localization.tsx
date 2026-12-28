import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import {
  AppText,
  BottomSheet,
  Divider,
  FadeSlideIn,
  Icon,
  ScreenShell,
} from '@/components';
import { EGYPT_GOVERNORATES } from '@/data/canonical-dataset';
import type { Language } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';

export default function LocalizationScreen() {
  const store = useVetlyStore();
  const [governorateSheetOpen, setGovernorateSheetOpen] = useState(false);
  const [localAlarmsEnabled, setLocalAlarmsEnabled] = useState(true);

  const handleLanguageChange = (nextLang: Language) => {
    store.setLanguage(nextLang);
  };

  return (
    <ScreenShell noPadding rtl={store.isRTL}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={store.t('back')}
          onPress={() => router.back()}
          style={styles.headerButton}
        >
          <Icon name="ChevronLeft" size={22} flipInRTL />
        </Pressable>
        <AppText style={{ ...typography.section, flex: 1 }} numberOfLines={1}>
          {store.t('languageAndRegion')}
        </AppText>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <FadeSlideIn delay={0}>
          <View style={styles.section}>
            <AppText style={styles.sectionLabel}>{store.t('languageSection')}</AppText>
            <View style={styles.segmentedTrack}>
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: store.lang === 'en' }}
                onPress={() => handleLanguageChange('en')}
                style={[styles.segment, store.lang === 'en' && styles.segmentActive]}
              >
                <AppText
                  style={{
                    ...typography.supportMedium,
                    color: store.lang === 'en' ? '#4D26E0' : colors.text.secondary,
                    fontWeight: store.lang === 'en' ? '700' : '500',
                  }}
                >
                  English
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: store.lang === 'ar' }}
                onPress={() => handleLanguageChange('ar')}
                style={[styles.segment, store.lang === 'ar' && styles.segmentActive]}
              >
                <AppText
                  style={{
                    ...typography.supportMedium,
                    fontFamily: store.lang === 'ar' ? 'Cairo_700Bold' : 'Cairo_600SemiBold',
                    color: store.lang === 'ar' ? '#4D26E0' : colors.text.secondary,
                  }}
                >
                  العربية · Cairo
                </AppText>
              </Pressable>
            </View>
            <AppText style={styles.caption}>{store.t('cairoFontNote')}</AppText>
          </View>
        </FadeSlideIn>

        <FadeSlideIn delay={50}>
          <View style={styles.section}>
            <AppText style={styles.sectionLabel}>{store.t('regionSection')}</AppText>
            <View style={styles.card}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={store.t('governorate')}
                onPress={() => setGovernorateSheetOpen(true)}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.72 }]}
              >
                <Icon name="MapPin" size={18} color="#4D26E0" />
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                    {store.t('governorate')}
                  </AppText>
                  <AppText style={typography.bodyMedium} numberOfLines={1}>
                    {store.user.location}
                  </AppText>
                </View>
                <Icon name="ChevronDown" size={18} color={colors.text.secondary} />
              </Pressable>

              <Divider />

              <View style={styles.row}>
                <Icon name="Globe" size={18} color="#4D26E0" />
                <AppText style={{ ...typography.bodyMedium, flex: 1 }}>
                  {store.t('currency')}
                </AppText>
                <View style={styles.egpPill}>
                  <AppText style={styles.egpText}>EGP</AppText>
                </View>
              </View>
            </View>
          </View>
        </FadeSlideIn>

        <FadeSlideIn delay={100}>
          <View style={styles.section}>
            <AppText style={styles.sectionLabel}>{store.t('alertsSection')}</AppText>
            <View style={styles.card}>
              <View style={styles.toggleRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText style={typography.bodyMedium}>{store.t('seasonalAlerts')}</AppText>
                  <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                    {store.t('seasonalAlertsSub')}
                  </AppText>
                </View>
                <Switch
                  value={store.seasonalAlertsEnabled}
                  onValueChange={store.setSeasonalAlerts}
                  trackColor={{ false: colors.border.subtle, true: colors.brand.lavender }}
                  thumbColor={store.seasonalAlertsEnabled ? '#4D26E0' : colors.surface.card}
                />
              </View>

              <Divider />

              <View style={styles.toggleRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText style={typography.bodyMedium}>{store.t('localAlarms')}</AppText>
                  <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                    {store.t('localAlarmsSub')}
                  </AppText>
                </View>
                <Switch
                  value={localAlarmsEnabled}
                  onValueChange={setLocalAlarmsEnabled}
                  trackColor={{ false: colors.border.subtle, true: colors.brand.lavender }}
                  thumbColor={localAlarmsEnabled ? '#4D26E0' : colors.surface.card}
                />
              </View>
            </View>
          </View>
        </FadeSlideIn>
      </ScrollView>

      <BottomSheet
        visible={governorateSheetOpen}
        onClose={() => setGovernorateSheetOpen(false)}
        title={store.t('selectGovernorate')}
      >
        {EGYPT_GOVERNORATES.map((gov) => {
          const active = store.user.location === gov;
          return (
            <Pressable
              key={gov}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                store.setLocation(gov);
                setGovernorateSheetOpen(false);
              }}
              style={[styles.govRow, active && styles.govRowActive]}
            >
              <Icon name="MapPin" size={18} color={active ? '#4D26E0' : colors.text.secondary} />
              <AppText
                style={{
                  ...typography.bodyMedium,
                  color: active ? '#4D26E0' : colors.text.primary,
                  flex: 1,
                }}
              >
                {gov}
              </AppText>
              {active ? <Icon name="Check" size={18} color="#4D26E0" /> : null}
            </Pressable>
          );
        })}
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  headerButton: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: spacing.lg,
    gap: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  section: {
    gap: spacing.sm,
  },
  sectionLabel: {
    ...typography.chip,
    color: colors.text.secondary,
    fontWeight: '600',
    paddingHorizontal: spacing.xs,
  },
  segmentedTrack: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radii.input,
    backgroundColor: colors.border.subtle,
    gap: 4,
  },
  segment: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.chip,
  },
  segmentActive: {
    backgroundColor: colors.surface.card,
    ...shadows.card,
  },
  caption: {
    ...typography.chip,
    color: colors.text.secondary,
    paddingHorizontal: spacing.xs,
  },
  card: {
    backgroundColor: colors.surface.card,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    paddingHorizontal: spacing.lg,
  },
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  toggleRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  egpPill: {
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  egpText: {
    ...typography.chip,
    color: '#4D26E0',
    fontWeight: '700',
  },
  govRow: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.bg,
  },
  govRowActive: {
    borderColor: '#4D26E0',
    backgroundColor: colors.brand.lavenderSoft,
  },
});
