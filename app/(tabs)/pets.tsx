import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  AnimatedPressable,
  AppText,
  ConfirmationModal,
  EmptyErrorState,
  FadeSlideIn,
  Icon,
  type IconName,
  PetCard,
  ScreenShell,
} from '@/components';
import { PurpleHeroHeader, PurpleStatusBar } from '@/components/PurpleHeroHeader';
import type { PetProfile } from '@/data/canonical-dataset';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';

const HERO_TEXT_SOFT = 'rgba(255, 255, 255, 0.86)';

const QUICK_ACCESS_ITEMS: { key: string; icon: IconName; route: string }[] = [
  { key: 'toolReminders', icon: 'Bell', route: '/pets/reminders' },
  { key: 'toolOcrScan', icon: 'Camera', route: '/pets/ocr-scanner' },
  { key: 'toolFamily', icon: 'Users', route: '/pets/caregivers' },
  { key: 'toolDailyCare', icon: 'Activity', route: '/pets/daily-care' },
];

export default function MyPetsDashboardScreen() {
  const store = useVetlyStore();
  const [petToDelete, setPetToDelete] = useState<PetProfile | null>(null);

  return (
    <ScreenShell
      noPadding
      rtl={store.isRTL}
      edges={['left', 'right']}
      topInsetColor={colors.brand.primary}
    >
      <PurpleStatusBar />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <PurpleHeroHeader bottomRadius={20} contentStyle={styles.heroContent}>
          <View style={styles.heroRow}>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <AppText style={{ ...typography.largeSection, color: colors.text.inverse }}>
                {store.t('tabPets')}
              </AppText>
              <AppText style={{ ...typography.support, color: HERO_TEXT_SOFT }}>
                {store.pets.length}{' '}
                {store.pets.length === 1 ? store.t('petSingular') : store.t('petPlural')}{' '}
                {store.t('petsInCareHub')}
              </AppText>
            </View>
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={store.t('addPet')}
              onPress={() => router.push('/pets/add')}
              containerStyle={styles.addPetWrap}
              style={styles.addPetPill}
              scaleTo={0.96}
            >
              <Icon name="Plus" size={16} color={colors.brand.primary} />
              <AppText
                numberOfLines={1}
                style={{ ...typography.supportMedium, color: colors.brand.primary, fontWeight: '700' }}
              >
                {store.t('addPet')}
              </AppText>
            </AnimatedPressable>
          </View>
        </PurpleHeroHeader>

        <View style={styles.content}>
        <FadeSlideIn delay={0}>
          <View style={styles.sectionBlock}>
            <AppText style={typography.section}>{store.t('petCareTools')}</AppText>
            <View style={styles.toolsGrid}>
              {[0, 2].map((rowStart) => (
                <View key={rowStart} style={styles.toolsRow}>
                  {QUICK_ACCESS_ITEMS.slice(rowStart, rowStart + 2).map((item) => {
                    const label = store.t(item.key);
                    return (
                      <AnimatedPressable
                        key={item.route}
                        accessibilityRole="button"
                        accessibilityLabel={label}
                        onPress={() => router.push(item.route as never)}
                        containerStyle={styles.toolSlot}
                        style={styles.quickCard}
                        scaleTo={0.97}
                      >
                        <View style={styles.quickIconWrap}>
                          <Icon name={item.icon} size={18} color={colors.brand.primary} />
                        </View>
                        <AppText
                          numberOfLines={1}
                          style={{ ...typography.supportMedium, flex: 1, minWidth: 0 }}
                        >
                          {label}
                        </AppText>
                      </AnimatedPressable>
                    );
                  })}
                </View>
              ))}
            </View>
          </View>
        </FadeSlideIn>

        {store.pets.length === 0 ? (
          <FadeSlideIn delay={60}>
            <View style={styles.emptyWrap}>
              <EmptyErrorState
                kind="first-run"
                headline={store.t('addFirstPetHeadline')}
                description={store.t('addFirstPetDesc')}
                primaryLabel={store.t('addFirstPetHeadline')}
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
                  lang={store.lang}
                  onPress={() => router.push(`/pets/${pet.id}` as never)}
                  onViewDetails={() => router.push(`/pets/${pet.id}` as never)}
                  onEdit={() => router.push(`/pets/add?petId=${encodeURIComponent(pet.id)}` as never)}
                  onDelete={() => setPetToDelete(pet)}
                />
              </FadeSlideIn>
            ))}
          </View>
        )}
        </View>
      </ScrollView>

      <ConfirmationModal
        visible={Boolean(petToDelete)}
        variant="destructive"
        title={store.t('deletePetTitle')}
        message={store.t('deletePetMsg')}
        confirmLabel={store.t('deletePetConfirm')}
        cancelLabel={store.t('keepPet')}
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
  scrollContent: {
    paddingBottom: spacing.xxxl,
  },
  heroContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  addPetWrap: {
    flexShrink: 0,
  },
  addPetPill: {
    minHeight: 44,
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
    borderWidth: 1,
    borderColor: colors.brand.lavender,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
    ...shadows.card,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: spacing.lg,
  },
  sectionBlock: {
    gap: spacing.sm,
  },
  toolsGrid: {
    gap: spacing.sm,
  },
  toolsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  toolSlot: {
    flex: 1,
    minWidth: 0,
  },
  quickCard: {
    minHeight: layout.minTouchTarget + 8,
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
    width: 34,
    height: 34,
    borderRadius: radii.chip,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  emptyWrap: {
    paddingTop: spacing.xl,
  },
  list: {
    gap: spacing.md,
  },
});
