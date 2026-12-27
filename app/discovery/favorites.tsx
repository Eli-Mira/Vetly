import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, ClinicCard, DoctorCard, EmptyErrorState, Icon, ScreenShell } from '@/components';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, radii, spacing, typography } from '@/theme/tokens';

export default function FavoritesScreen() {
  const store = useVetlyStore();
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
            accessibilityLabel="Back"
          >
            <Icon name="ChevronLeft" size={22} flipInRTL />
          </Pressable>
          <AppText style={{ ...typography.section, flex: 1 }}>Favorites</AppText>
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
            Favorite Doctors ({doctors.length})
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
            Favorite Clinics ({clinics.length})
          </AppText>
        </Pressable>
      </View>

      {empty ? (
        <View style={styles.empty}>
          <EmptyErrorState
            kind="zero-results"
            headline="Your Favorites Will Appear Here"
            description="Save doctors and clinics to find them quickly later."
            primaryLabel="Explore Vets"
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
                    onPress={() => router.push(`/discovery/clinic/${clinic.id}`)}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${clinic.name} from favorites`}
                    onPress={() => store.toggleFavoriteClinic(clinic.id)}
                    style={styles.removeFavBtn}
                  >
                    <Icon name="Heart" size={18} color={colors.status.error} />
                    <AppText style={{ ...typography.chip, color: colors.status.error }}>Remove Favorite</AppText>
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
