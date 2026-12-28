import { useState } from 'react';
import { Platform, Pressable, ScrollView, StatusBar as RNStatusBar, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  ConfirmationModal,
  EmptyErrorState,
  FadeSlideIn,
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
  const insets = useSafeAreaInsets();
  const [petToDelete, setPetToDelete] = useState<PetProfile | null>(null);

  // Guard against Android edge-to-edge setups where SafeAreaView top inset can collapse on first paint.
  const androidFallbackTop =
    Platform.OS === 'android' && insets.top === 0 ? (RNStatusBar.currentHeight ?? 24) + spacing.sm : 0;

  return (
    <ScreenShell
      noPadding
      rtl={store.isRTL}
      header={
        <View style={[styles.header, { paddingTop: Math.max(spacing.lg, androidFallbackTop) }]}>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText style={typography.largeSection}>{store.t('tabPets')}</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {store.pets.length} {store.pets.length === 1 ? 'pet' : 'pets'} in your care hub
            </AppText>
          </View>
          <PrimaryButton
            label={store.t('addPet')}
            leftIcon="Plus"
            onPress={() => router.push('/pets/add')}
          />
        </View>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <FadeSlideIn delay={0}>
          <View style={styles.sectionBlock}>
            <AppText style={typography.section}>{store.t('petCareTools')}</AppText>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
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
                    <Icon name={item.icon} size={18} color="#4D26E0" />
                  </View>
                  <AppText style={typography.supportMedium}>{item.label}</AppText>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </FadeSlideIn>

        {store.pets.length === 0 ? (
          <FadeSlideIn delay={60}>
            <View style={styles.emptyWrap}>
              <EmptyErrorState
                kind="first-run"
                headline="Add Your First Pet"
                description="Keep vaccination records, care reminders, and clinic history organized in one place."
                primaryLabel="Add Your First Pet"
                onPrimaryPress={() => router.push('/pets/add')}
              />
            </View>
          </FadeSlideIn>
        ) : (
          <View style={styles.list}>
            {store.pets.map((pet, index) => (
              <FadeSlideIn key={pet.id} delay={Math.min(50 + index * 45, 220)}>
                <PetCard
                  pet={pet}
                  onPress={() => router.push(`/pets/${pet.id}` as never)}
                  onViewDetails={() => router.push(`/pets/${pet.id}` as never)}
                  onEdit={() => router.push(`/pets/add?petId=${encodeURIComponent(pet.id)}` as never)}
                  onDelete={() => setPetToDelete(pet)}
                />
              </FadeSlideIn>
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
    minHeight: 80,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  sectionBlock: {
    gap: spacing.sm,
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
    gap: spacing.md,
  },
});
