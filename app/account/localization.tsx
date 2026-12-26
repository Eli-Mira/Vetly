import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import {
  AppText,
  BottomSheet,
  Divider,
  Icon,
  ScreenShell,
  StatusBadge,
} from '@/components';
import { EGYPT_GOVERNORATES } from '@/data/canonical-dataset';
import type { Language } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

export default function LocalizationScreen() {
  const store = useVetlyStore();
  const [governorateSheetOpen, setGovernorateSheetOpen] = useState(false);
  const [dateFormat, setDateFormat] = useState<'DD MMM YYYY · 12h' | 'DD/MM/YYYY · 24h'>('DD MMM YYYY · 12h');
  const [localAlarmsEnabled, setLocalAlarmsEnabled] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(true);

  const handleLanguageChange = (nextLang: Language) => {
    store.setLanguage(nextLang);
  };

  return (
    <ScreenShell noPadding rtl={store.isRTL}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.back()}
          style={styles.headerButton}
        >
          <Icon name="ChevronLeft" size={22} flipInRTL />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText style={typography.section}>{store.t('languageAndRegion')}</AppText>
          <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
            {store.lang === 'ar' ? 'الإعدادات الإقليمية لمصر والشرق الأوسط' : 'Egypt & MENA Regional Preferences'}
          </AppText>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Live Language Switcher */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Icon name="Globe" size={20} color={colors.brand.primary} />
            <AppText style={typography.cardTitle}>
              {store.lang === 'ar' ? 'لغة التطبيق والاتجاه' : 'App Language & Direction'}
            </AppText>
          </View>

          <View style={styles.langList}>
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ selected: store.lang === 'en' }}
              onPress={() => handleLanguageChange('en')}
              style={[styles.langOption, store.lang === 'en' && styles.langOptionActive]}
            >
              <View style={{ flex: 1 }}>
                <AppText style={typography.bodyMedium}>English (LTR)</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  Left-to-right layout · Egypt English
                </AppText>
              </View>
              {store.lang === 'en' ? <Icon name="CheckCircle2" size={20} color={colors.brand.primary} /> : null}
            </Pressable>

            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ selected: store.lang === 'ar' }}
              onPress={() => handleLanguageChange('ar')}
              style={[styles.langOption, store.lang === 'ar' && styles.langOptionActive]}
            >
              <View style={{ flex: 1 }}>
                <AppText style={typography.bodyMedium}>العربية (RTL — مصر / MENA)</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  اتجاه من اليمين لليسار · العربية المصرية
                </AppText>
              </View>
              {store.lang === 'ar' ? <Icon name="CheckCircle2" size={20} color={colors.brand.primary} /> : null}
            </Pressable>
          </View>

          <Divider />

          {/* Instant Live Directional Preview */}
          <View style={styles.previewBox}>
            <View style={styles.previewTop}>
              <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '700' }}>
                {store.lang === 'ar' ? 'معاينة فورية (RTL)' : 'Live Directional Preview (LTR)'}
              </AppText>
              <StatusBadge label="0 EGP booking fee" />
            </View>
            <AppText style={typography.cardTitle}>{store.t('heroTitle')}</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {store.t('brandTagline')}
            </AppText>
            <AppText style={{ ...typography.chip, color: colors.brand.primary }}>
              {store.t('bookAppointment')} · 350 EGP
            </AppText>
          </View>
        </View>

        {/* Country & Governorate Selector */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Icon name="MapPin" size={20} color={colors.brand.primary} />
            <AppText style={typography.cardTitle}>
              {store.lang === 'ar' ? 'الدولة والمحافظة' : 'Country & Governorate'}
            </AppText>
          </View>

          <View style={styles.infoRow}>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {store.lang === 'ar' ? 'الدولة' : 'Country'}
            </AppText>
            <AppText style={typography.bodyMedium}>
              {store.lang === 'ar' ? 'مصر (Egypt)' : 'Egypt'}
            </AppText>
          </View>

          <Divider />

          <Pressable
            accessibilityRole="button"
            onPress={() => setGovernorateSheetOpen(true)}
            style={styles.selectorRow}
          >
            <View style={{ flex: 1 }}>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                {store.lang === 'ar' ? 'المحافظة / المنطقة' : 'Governorate / Area'}
              </AppText>
              <AppText style={typography.bodyMedium}>{store.user.location}</AppText>
            </View>
            <Icon name="ChevronDown" size={18} color={colors.text.secondary} />
          </Pressable>
        </View>

        {/* Currency, Date/Time & Local Vaccine Protocol */}
        <View style={styles.card}>
          <View style={styles.infoRow}>
            <View style={{ flex: 1 }}>
              <AppText style={typography.bodyMedium}>
                {store.lang === 'ar' ? 'العملة الافتراضية' : 'Default Currency'}
              </AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                {store.lang === 'ar' ? 'الجنيه المصري فقط في كل العيادات' : 'Egyptian Pound strictly across all clinics'}
              </AppText>
            </View>
            <View style={styles.egpPill}>
              <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>EGP</AppText>
            </View>
          </View>

          <Divider />

          <View style={styles.formatBlock}>
            <AppText style={typography.bodyMedium}>
              {store.lang === 'ar' ? 'تنسيق التاريخ والوقت' : 'Date & Time Format'}
            </AppText>
            <View style={styles.formatRow}>
              {(['DD MMM YYYY · 12h', 'DD/MM/YYYY · 24h'] as const).map((fmt) => {
                const active = dateFormat === fmt;
                return (
                  <Pressable
                    key={fmt}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setDateFormat(fmt)}
                    style={[styles.formatChip, active && styles.formatChipActive]}
                  >
                    <AppText
                      style={{
                        ...typography.chip,
                        color: active ? colors.brand.primary : colors.text.secondary,
                        fontWeight: '600',
                      }}
                    >
                      {fmt}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Divider />

          <View style={styles.infoRow}>
            <View style={{ flex: 1 }}>
              <AppText style={typography.bodyMedium}>
                {store.lang === 'ar' ? 'بروتوكول التطعيمات المحلي' : 'Local Vaccine Protocol'}
              </AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                DHPPi, Rabies, FVRCP & Parasite Shield
              </AppText>
            </View>
            <View style={styles.protocolBadge}>
              <AppText style={{ ...typography.chip, color: colors.status.success, fontWeight: '600' }}>
                Egypt Veterinary Standard
              </AppText>
            </View>
          </View>
        </View>

        {/* Seasonal Alerts & Reminder Delivery Channels */}
        <View style={styles.card}>
          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <AppText style={typography.bodyMedium}>
                {store.lang === 'ar' ? 'تنبيهات الحر والطفيليات الموسمية' : 'Seasonal Heatstroke & Parasite Alerts'}
              </AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                {store.lang === 'ar'
                  ? 'تنبيهات الصيف ومواسم القراد في مصر'
                  : 'Summer walk-hour warnings & tick-season reminders'}
              </AppText>
            </View>
            <Switch
              value={store.seasonalAlertsEnabled}
              onValueChange={store.setSeasonalAlerts}
              trackColor={{ false: colors.border.subtle, true: colors.brand.lavender }}
              thumbColor={store.seasonalAlertsEnabled ? colors.brand.primary : colors.surface.card}
            />
          </View>

          <Divider />

          <AppText style={typography.cardTitle}>
            {store.lang === 'ar' ? 'قنوات تسليم التذكيرات' : 'Reminder Delivery Channels'}
          </AppText>

          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <AppText style={typography.bodyMedium}>
                {store.lang === 'ar' ? 'تنبيهات الجهاز المحلية (يعمل بدون إنترنت)' : 'Local Device Alarms'}
              </AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                Default offline-safe medication & meal alarms
              </AppText>
            </View>
            <Switch
              value={localAlarmsEnabled}
              onValueChange={setLocalAlarmsEnabled}
              trackColor={{ false: colors.border.subtle, true: colors.brand.lavender }}
              thumbColor={localAlarmsEnabled ? colors.brand.primary : colors.surface.card}
            />
          </View>

          <Divider />

          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <AppText style={typography.bodyMedium}>
                {store.lang === 'ar' ? 'إشعارات التطبيق' : 'Push Notifications'}
              </AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                Clinic appointment & caregiver sync alerts
              </AppText>
            </View>
            <Switch
              value={pushEnabled}
              onValueChange={setPushEnabled}
              trackColor={{ false: colors.border.subtle, true: colors.brand.lavender }}
              thumbColor={pushEnabled ? colors.brand.primary : colors.surface.card}
            />
          </View>

          <Divider />

          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <AppText style={typography.bodyMedium}>
                {store.lang === 'ar' ? 'نسخة احتياطية واتساب / SMS' : 'WhatsApp / SMS Backup'}
              </AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                Backup delivery for critical booster & vaccine due dates
              </AppText>
            </View>
            <Switch
              value={store.whatsappRemindersEnabled}
              onValueChange={store.setWhatsappReminders}
              trackColor={{ false: colors.border.subtle, true: colors.brand.lavender }}
              thumbColor={store.whatsappRemindersEnabled ? colors.brand.primary : colors.surface.card}
            />
          </View>
        </View>
      </ScrollView>

      <BottomSheet
        visible={governorateSheetOpen}
        onClose={() => setGovernorateSheetOpen(false)}
        title="Select Governorate / Area"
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
              <Icon name="MapPin" size={18} color={active ? colors.brand.primary : colors.text.secondary} />
              <AppText
                style={{
                  ...typography.bodyMedium,
                  color: active ? colors.brand.primary : colors.text.primary,
                  flex: 1,
                }}
              >
                {gov}
              </AppText>
              {active ? <Icon name="Check" size={18} color={colors.brand.primary} /> : null}
            </Pressable>
          );
        })}
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  card: {
    backgroundColor: colors.surface.card,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  langList: {
    gap: spacing.sm,
  },
  langOption: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.bg,
  },
  langOptionActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
  previewBox: {
    backgroundColor: colors.surface.bg,
    borderRadius: radii.input,
    padding: spacing.md,
    gap: spacing.xs,
  },
  previewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  infoRow: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  selectorRow: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  egpPill: {
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  formatBlock: {
    gap: spacing.sm,
  },
  formatRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  formatChip: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.chip,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.bg,
    paddingHorizontal: spacing.sm,
  },
  formatChipActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
  protocolBadge: {
    borderRadius: radii.full,
    backgroundColor: colors.status.successBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  toggleRow: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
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
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
});
