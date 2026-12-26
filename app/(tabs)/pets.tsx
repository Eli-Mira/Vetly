import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  AppText,
  ConfirmationModal,
  EmptyErrorState,
  Icon,
  type IconName,
  PetCard,
  PrimaryButton,
  ScreenShell,
} from '@/components';
import type { PetProfile } from '@/data/canonical-dataset';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const QUICK_ACCESS_ITEMS: { label: string; icon: IconName; route: string }[] = [
  { label: 'Reminders', icon: 'Bell', route: '/pets/reminders' },
  { label: 'OCR Scan', icon: 'Camera', route: '/pets/ocr-scanner' },
  { label: 'Caregivers', icon: 'Users', route: '/pets/caregivers' },
  { label: 'Daily Care', icon: 'Activity', route: '/pets/daily-care' },
  { label: 'QR Tag', icon: 'QrCode', route: '/pets/qr-tag' },
];

export default function MyPetsDashboardScreen() {
  const store = useVetlyStore();
  const [petToDelete, setPetToDelete] = useState<PetProfile | null>(null);

  return (
    <ScreenShell
      noPadding
      header={
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <AppText style={typography.largeSection}>{store.t('tabPets')}</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {store.pets.length} {store.pets.length === 1 ? 'pet' : 'pets'} in your care hub
            </AppText>
          </View>
          <PrimaryButton
            label="Add Pet"
            leftIcon="Plus"
            onPress={() => router.push('/pets/add')}
          />
        </View>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.sectionHeader}>
          <AppText style={typography.section}>Pet Care Tools</AppText>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.strip}
        >
          {QUICK_ACCESS_ITEMS.map((item) => (
            <Pressable
              key={item.route}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              onPress={() => router.push(item.route as never)}
              style={({ pressed }) => [styles.quickPill, pressed && { opacity: 0.85 }]}
            >
              <View style={styles.quickIconWrap}>
                <Icon name={item.icon} size={18} color={colors.brand.primary} />
              </View>
              <AppText style={typography.supportMedium}>{item.label}</AppText>
            </Pressable>
          ))}
        </ScrollView>

        {store.pets.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyErrorState
              kind="first-run"
              headline="Add Your First Pet"
              description="Keep vaccination records, care reminders, and clinic history organized in one place."
              primaryLabel="Add Your First Pet"
              onPrimaryPress={() => router.push('/pets/add')}
            />
          </View>
        ) : (
          <View style={styles.list}>
            {store.pets.map((pet) => (
              <View key={pet.id} style={styles.petBlock}>
                <PetCard
                  pet={pet}
                  onPress={() => router.push(`/pets/${pet.id}` as never)}
                  onEdit={() => router.push(`/pets/add?petId=${encodeURIComponent(pet.id)}` as never)}
                />
                <View style={styles.petActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`View ${pet.name} profile`}
                    onPress={() => router.push(`/pets/${pet.id}` as never)}
                    style={styles.actionBtn}
                  >
                    <Icon name="FileText" size={16} color={colors.brand.primary} />
                    <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
                      View Profile
                    </AppText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${pet.name}`}
                    onPress={() => router.push(`/pets/add?petId=${encodeURIComponent(pet.id)}` as never)}
                    style={styles.actionBtn}
                  >
                    <Icon name="Edit3" size={16} color={colors.text.primary} />
                    <AppText style={typography.supportMedium}>Edit</AppText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${pet.name}`}
                    onPress={() => setPetToDelete(pet)}
                    style={styles.actionBtn}
                  >
                    <Icon name="Trash2" size={16} color={colors.status.error} />
                    <AppText style={{ ...typography.supportMedium, color: colors.status.error }}>
                      Delete
                    </AppText>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <ConfirmationModal
        visible={Boolean(petToDelete)}
        variant="destructive"
        title={petToDelete ? `Delete ${petToDelete.name}?` : 'Delete Pet?'}
        message="This removes the pet profile from your dashboard. Clinic appointment history remains in your bookings."
        confirmLabel="Delete Pet"
        cancelLabel="Keep Pet"
        onConfirm={() => {
          if (petToDelete) {
            store.deletePet(petToDelete.id);
          }
          setPetToDelete(null);
        }}
        onCancel={() => setPetToDelete(null)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  strip: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  quickPill: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  quickIconWrap: {
    width: 32,
    height: 32,
    borderRadius: radii.chip,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: {
    paddingTop: spacing.xl,
  },
  list: {
    gap: spacing.lg,
  },
  petBlock: {
    gap: spacing.xs,
  },
  petActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  actionBtn: {
    minHeight: layout.minTouchTarget,
    minWidth: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
});
