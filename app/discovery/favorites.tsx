import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, ClinicCard, DoctorCard, EmptyErrorState, Icon, ScreenShell } from '@/components';
import { localizeDataText } from '@/i18n/data-localizer';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, radii, spacing, typography } from '@/theme/tokens';

export default function FavoritesScreen() {
  const store = useVetlyStore();
  const isAr = store.lang === 'ar';
  const tr = (en: string, ar: string) => (isAr ? ar : en);

  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<'doctors' | 'clinics'>(params.tab === 'clinics' ? 'clinics' : 'doctors');
  const doctors = store.doctors.filter((doctor) => store.favoriteDoctorIds.includes(doctor.id));
  const clinics = store.clinics.filter((clinic) => store.favoriteClinicIds.includes(clinic.id));
  const empty = tab === 'doctors' ? doctors.length === 0 : clinics.length === 0;

  return (
    <ScreenShell
      noPadding
      rtl={store.isRTL}
      header={
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.back}
            accessibilityRole="button"
            accessibilityLabel={store.t('back')}
          >
            <Icon name="ChevronLeft" size={22} flipInRTL />
          </Pressable>
          <AppText style={{ ...typography.section, flex: 1 }}>
            {store.t('favoritesTitle')}
          </AppText>
        </View>
      }
    >
      <View style={styles.tabs}>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === 'doctors' }}
          onPress={() => setTab('doctors')}
          style={[styles.tab, tab === 'doctors' && styles.tabActive]}
        >
          <AppText
            style={{
              ...typography.bodyMedium,
              color: tab === 'doctors' ? colors.brand.primary : colors.text.secondary,
            }}
          >
            {tr(`Favorite Doctors (${doctors.length})`, `${store.t('favoritesDoctorsTab')} (${doctors.length})`)}
          </AppText>
        </Pressable>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === 'clinics' }}
          onPress={() => setTab('clinics')}
          style={[styles.tab, tab === 'clinics' && styles.tabActive]}
        >
          <AppText
            style={{
              ...typography.bodyMedium,
              color: tab === 'clinics' ? colors.brand.primary : colors.text.secondary,
            }}
          >
            {tr(`Favorite Clinics (${clinics.length})`, `${store.t('favoritesClinicsTab')} (${clinics.length})`)}
          </AppText>
        </Pressable>
      </View>

      {empty ? (
        <View style={styles.empty}>
          <EmptyErrorState
            kind="zero-results"
            headline={store.t('favoritesEmptyTitle')}
            description={store.t('favoritesEmptyDesc')}
            primaryLabel={store.t('favoritesExploreBtn')}
            onPrimaryPress={() => router.push('/discovery/results')}
          />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.results}>
          {tab === 'doctors'
            ? doctors.map((doctor) => (
                <DoctorCard
                  key={doctor.id}
                  doctor={doctor}
                  lang={store.lang}
                  favorite
                  onToggleFavorite={() => store.toggleFavoriteDoctor(doctor.id)}
                  onViewProfile={() => router.push(`/discovery/doctor/${doctor.id}`)}
                  onBookAppointment={() => router.push(`/booking/new?doctorId=${doctor.id}`)}
                />
              ))
            : clinics.map((clinic) => (
                <View key={clinic.id} style={styles.clinicWrap}>
                  <ClinicCard
                    clinic={clinic}
                    lang={store.lang}
                    onPress={() => router.push(`/discovery/clinic/${clinic.id}`)}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={tr(
                      `Remove ${localizeDataText(store.lang, clinic.name)} from favorites`,
                      `إزالة ${localizeDataText(store.lang, clinic.name)} من المفضلة`,
                    )}
                    onPress={() => store.toggleFavoriteClinic(clinic.id)}
                    style={styles.removeFavBtn}
                  >
                    <Icon name="Heart" size={18} color={colors.brand.primary} filled />
                    <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                      {store.t('favoriteRemoveLabel')}
                    </AppText>
                  </Pressable>
                </View>
              ))}
        </ScrollView>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  tabs: {
    height: 52,
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: colors.brand.primary },
  results: { gap: spacing.md, padding: spacing.lg, paddingBottom: spacing.xxxl },
  clinicWrap: { gap: spacing.xs },
  removeFavBtn: {
    alignSelf: 'flex-end',
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.chip,
  },
  empty: { flex: 1, justifyContent: 'center', padding: spacing.lg },
});
