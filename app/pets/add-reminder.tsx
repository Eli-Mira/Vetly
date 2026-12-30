import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Icon, InputField, PrimaryButton, ScreenShell, type IconName } from '@/components';
import { CareReminder, ReminderCategory } from '@/data/canonical-dataset';
import { localizeDataText, localizeDateLabel } from '@/i18n/data-localizer';
import { translateReminderCategory } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const PRESETS: { label: ReminderCategory; icon: IconName }[] = [
  { label: 'Medication', icon: 'Pill' },
  { label: 'Vaccine', icon: 'Syringe' },
  { label: 'Deworming', icon: 'ShieldAlert' },
  { label: 'Flea & Tick', icon: 'ShieldCheck' },
  { label: 'Meal', icon: 'Utensils' },
  { label: 'Grooming', icon: 'Sparkles' },
  { label: 'Weigh-In', icon: 'Scale' },
  { label: 'Custom', icon: 'Bell' },
];

const SCHEDULES: { value: CareReminder['schedule']; key: string }[] = [
  { value: 'Once', key: 'scheduleOnce' },
  { value: 'Daily', key: 'scheduleDaily' },
  { value: 'Every X Hours', key: 'scheduleEveryXHours' },
  { value: 'Weekly', key: 'scheduleWeekly' },
  { value: 'Monthly', key: 'scheduleMonthly' },
];

const CHANNELS: { value: CareReminder['channels'][number]; key: string }[] = [
  { value: 'Local Push', key: 'channelLocalPush' },
  { value: 'Critical Alarm', key: 'channelCriticalAlarm' },
  { value: 'WhatsApp Reminder', key: 'channelWhatsApp' },
];

const TIME_PRESETS = ['08:00 AM', '01:00 PM', '06:00 PM', '09:00 PM'];

function inferPeriod(category: ReminderCategory, time: string): CareReminder['period'] {
  if (category === 'Vaccine') return 'Upcoming';
  const upper = time.toUpperCase();
  if (upper.includes('AM')) return 'Morning';
  const hourMatch = upper.match(/^(\d{1,2})/);
  const hour = hourMatch ? Number(hourMatch[1]) : 18;
  if (upper.includes('PM') && hour !== 12 && hour < 5) return 'Afternoon';
  if (upper.includes('PM') && hour === 12) return 'Afternoon';
  return 'Evening';
}

export default function AddReminderScreen() {
  const { petId: initialPetId } = useLocalSearchParams<{ petId?: string }>();
  const store = useVetlyStore();

  const [category, setCategory] = useState<ReminderCategory>('Medication');
  const [selectedPetId, setSelectedPetId] = useState<string>(
    initialPetId && store.pets.some((p) => p.id === initialPetId)
      ? initialPetId
      : (store.pets[0]?.id ?? 'pet-1'),
  );
  const [title, setTitle] = useState('');
  const [dose, setDose] = useState('');
  const [schedule, setSchedule] = useState<CareReminder['schedule']>('Daily');
  const [exactTime, setExactTime] = useState('08:00 AM');
  const [channels, setChannels] = useState<CareReminder['channels']>(['Local Push']);
  const [notifyAllCaregivers, setNotifyAllCaregivers] = useState(true);
  const [errorText, setErrorText] = useState('');

  const toggleChannel = (channel: CareReminder['channels'][number]) => {
    setChannels((prev) =>
      prev.includes(channel)
        ? prev.length > 1
          ? prev.filter((item) => item !== channel)
          : prev
        : [...prev, channel],
    );
  };

  const handleSave = () => {
    if (!title.trim()) {
      setErrorText(store.t('errReminderTitleRequired'));
      return;
    }
    setErrorText('');
    store.addReminder({
      petId: selectedPetId,
      title: title.trim(),
      dose: dose.trim() || undefined,
      category,
      time: exactTime.trim() || '08:00 AM',
      period: inferPeriod(category, exactTime),
      schedule,
      channels,
      notifyAllCaregivers,
      timezone: 'Africa/Cairo',
      status: 'Pending',
    });
    router.back();
  };

  return (
    <ScreenShell
      noPadding
      rtl={store.isRTL}
      header={
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={store.t('back')}
            onPress={() => router.back()}
            style={styles.headerBtn}
          >
            <Icon name="ChevronLeft" size={22} flipInRTL />
          </Pressable>
          <View style={{ flex: 1 }}>
            <AppText style={typography.cardTitle}>{store.t('addReminderTitle')}</AppText>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              {`Africa/Cairo · ${store.t('tzLocalAlarmSuffix')}`}
            </AppText>
          </View>
        </View>
      }
      footer={
        <View style={styles.footer}>
          <PrimaryButton
            label={store.t('saveReminderBtn')}
            leftIcon="Check"
            onPress={handleSave}
            fullWidth
          />
        </View>
      }
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <View style={styles.section}>
          <AppText style={typography.section}>{store.t('categoryPresetTitle')}</AppText>
          <View style={styles.chipRow}>
            {PRESETS.map((preset) => {
              const active = preset.label === category;
              return (
                <Pressable
                  key={preset.label}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setCategory(preset.label)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Icon
                    name={preset.icon}
                    size={16}
                    color={active ? colors.brand.primary : colors.text.secondary}
                  />
                  <AppText
                    style={{
                      ...typography.chip,
                      color: active ? colors.brand.primary : colors.text.primary,
                      fontWeight: '600',
                    }}
                  >
                    {translateReminderCategory(store.lang, preset.label)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={typography.supportMedium}>{store.t('petFieldLabel')}</AppText>
          <View style={styles.chipRow}>
            {store.pets.map((pet) => {
              const active = pet.id === selectedPetId;
              return (
                <Pressable
                  key={pet.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setSelectedPetId(pet.id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: active ? colors.brand.primary : colors.text.primary,
                    }}
                  >
                    {localizeDataText(store.lang, pet.name)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <InputField
          label={store.t('reminderTitleLabel')}
          placeholder={store.t('reminderTitlePlaceholder')}
          value={title}
          onChangeText={(value) => {
            setTitle(value);
            if (errorText) setErrorText('');
          }}
          leadingIcon="Bell"
          errorText={errorText || undefined}
          valid={Boolean(title.trim())}
        />

        <InputField
          label={store.t('doseNotesLabel')}
          placeholder={store.t('doseNotesPlaceholder')}
          value={dose}
          onChangeText={setDose}
          leadingIcon="Edit3"
        />

        <View style={styles.section}>
          <AppText style={typography.supportMedium}>{store.t('scheduleFrequencyLabel')}</AppText>
          <View style={styles.chipRow}>
            {SCHEDULES.map((item) => {
              const active = item.value === schedule;
              return (
                <Pressable
                  key={item.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setSchedule(item.value)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: active ? colors.brand.primary : colors.text.primary,
                    }}
                  >
                    {store.t(item.key)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <InputField
            label={store.t('exactTimeLabel')}
            placeholder={localizeDateLabel(store.lang, '08:00 AM')}
            value={exactTime}
            onChangeText={setExactTime}
            leadingIcon="Clock"
          />
          <View style={styles.chipRow}>
            {TIME_PRESETS.map((preset) => {
              const active = exactTime === preset;
              return (
                <Pressable
                  key={preset}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setExactTime(preset)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <AppText
                    style={{
                      ...typography.chip,
                      color: active ? colors.brand.primary : colors.text.secondary,
                      fontWeight: '600',
                    }}
                  >
                    {localizeDateLabel(store.lang, preset)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={typography.supportMedium}>{store.t('notificationChannelsLabel')}</AppText>
          <View style={styles.chipRow}>
            {CHANNELS.map((channel) => {
              const active = channels.includes(channel.value);
              return (
                <Pressable
                  key={channel.value}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: active }}
                  onPress={() => toggleChannel(channel.value)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Icon
                    name={active ? 'Check' : 'Bell'}
                    size={16}
                    color={active ? colors.brand.primary : colors.text.secondary}
                  />
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: active ? colors.brand.primary : colors.text.primary,
                    }}
                  >
                    {store.t(channel.key)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.toggleCard}>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={styles.inlineTitle}>
              <Icon name="Users" size={18} color={colors.brand.primary} />
              <AppText style={typography.supportMedium}>{store.t('notifyAllGuardiansLabel')}</AppText>
            </View>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              {store.t('notifyAllGuardiansSub')}
            </AppText>
          </View>
          <Switch
            accessibilityLabel={store.t('notifyAllGuardiansLabel')}
            value={notifyAllCaregivers}
            onValueChange={setNotifyAllCaregivers}
            trackColor={{ false: colors.border.subtle, true: colors.brand.primary }}
            thumbColor={colors.surface.card}
          />
        </View>
      </ScrollView>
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
  headerBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  section: {
    gap: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  chipActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
  toggleCard: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    padding: spacing.md,
  },
  inlineTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
});
