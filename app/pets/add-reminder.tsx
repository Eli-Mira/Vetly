import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Icon, InputField, PrimaryButton, ScreenShell, type IconName } from '@/components';
import { CareReminder, ReminderCategory } from '@/data/canonical-dataset';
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

const SCHEDULES: CareReminder['schedule'][] = [
  'Once',
  'Daily',
  'Every X Hours',
  'Weekly',
  'Monthly',
];

const CHANNELS: CareReminder['channels'][number][] = [
  'Local Push',
  'Critical Alarm',
  'WhatsApp Reminder',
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
      setErrorText('Please enter a reminder title.');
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
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            style={styles.headerBtn}
          >
            <Icon name="ChevronLeft" size={22} flipInRTL />
          </Pressable>
          <View style={{ flex: 1 }}>
            <AppText style={typography.cardTitle}>Add Reminder</AppText>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              Africa/Cairo · Local Alarm
            </AppText>
          </View>
        </View>
      }
      footer={
        <View style={styles.footer}>
          <PrimaryButton
            label="Save Reminder"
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
          <AppText style={typography.section}>Category Preset</AppText>
          <View style={styles.chipRow}>
            {PRESETS.map((preset) => {
              const active = preset.label === category;
              return (
                <Pressable
                  key={preset.label}
                  accessibilityRole="button"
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
                    {preset.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={typography.supportMedium}>Pet</AppText>
          <View style={styles.chipRow}>
            {store.pets.map((pet) => {
              const active = pet.id === selectedPetId;
              return (
                <Pressable
                  key={pet.id}
                  accessibilityRole="button"
                  onPress={() => setSelectedPetId(pet.id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: active ? colors.brand.primary : colors.text.primary,
                    }}
                  >
                    {pet.name}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <InputField
          label="Title"
          placeholder="e.g., Apoquel 16mg or Evening Meal"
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
          label="Dose / Notes"
          placeholder="e.g., 1 tablet with breakfast"
          value={dose}
          onChangeText={setDose}
          leadingIcon="Edit3"
        />

        <View style={styles.section}>
          <AppText style={typography.supportMedium}>Schedule Frequency</AppText>
          <View style={styles.chipRow}>
            {SCHEDULES.map((item) => {
              const active = item === schedule;
              return (
                <Pressable
                  key={item}
                  accessibilityRole="button"
                  onPress={() => setSchedule(item)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: active ? colors.brand.primary : colors.text.primary,
                    }}
                  >
                    {item}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <InputField
            label="Exact Time"
            placeholder="08:00 AM"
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
                    {preset}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={typography.supportMedium}>Notification Channels</AppText>
          <View style={styles.chipRow}>
            {CHANNELS.map((channel) => {
              const active = channels.includes(channel);
              return (
                <Pressable
                  key={channel}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: active }}
                  onPress={() => toggleChannel(channel)}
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
                    {channel}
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
              <AppText style={typography.supportMedium}>Notify All Caregivers</AppText>
            </View>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              Syncs status with family & sitters to prevent double dosing
            </AppText>
          </View>
          <Switch
            accessibilityLabel="Notify all caregivers"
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
