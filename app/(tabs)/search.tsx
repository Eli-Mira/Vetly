import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Icon, ScreenShell } from '@/components';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const categories = ['Doctor', 'Clinic', 'Specialty', 'Location', 'Animal type'];
const popular = ['General vet near me', 'Dermatology', 'Pet vaccination', 'Emergency clinic', 'Dog dentist'];

export default function SearchScreen() {
  const store = useVetlyStore();
  const [query, setQuery] = useState('');
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return store.doctors.filter((doctor) => `${doctor.name} ${doctor.specialty} ${doctor.clinic}`.toLowerCase().includes(q)).slice(0, 5);
  }, [query, store.doctors]);

  const submit = (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    store.addRecentSearch(clean);
    router.push(`/discovery/results?query=${encodeURIComponent(clean)}`);
  };

  return (
    <ScreenShell noPadding>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.searchRow}>
          <View style={styles.inputWrap}>
            <Icon name="Search" size={20} color={colors.text.secondary} />
            <TextInput value={query} onChangeText={setQuery} onSubmitEditing={() => submit(query)} placeholder={store.t('searchPlaceholder')} placeholderTextColor={colors.text.secondary} style={styles.input} />
            {query ? <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQuery('')} style={styles.clear}><Icon name="X" size={18} /></Pressable> : null}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Open filters" onPress={() => router.push('/discovery/results?openFilters=1')} style={styles.filter}>
            <Icon name="SlidersHorizontal" size={22} />
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {categories.map((category) => <Pressable key={category} style={styles.chip} onPress={() => submit(category)}><AppText style={typography.supportMedium}>{category}</AppText></Pressable>)}
        </ScrollView>

        {query ? (
          <View style={styles.section}>
            <AppText style={typography.section}>Suggested Results</AppText>
            {suggestions.length ? suggestions.map((doctor) => (
              <Pressable key={doctor.id} style={styles.suggestion} onPress={() => router.push(`/discovery/doctor/${doctor.id}`)}>
                <Icon name="Stethoscope" size={20} color={colors.brand.primary} />
                <View style={{ flex: 1 }}><AppText style={typography.bodyMedium}>{doctor.name}</AppText><AppText style={{ ...typography.support, color: colors.text.secondary }}>{doctor.specialty} · {doctor.clinic}</AppText></View>
                <Icon name="ChevronRight" size={18} color={colors.text.secondary} />
              </Pressable>
            )) : <AppText style={{ ...typography.support, color: colors.text.secondary }}>No matching suggestions</AppText>}
          </View>
        ) : (
          <>
            <View style={styles.section}>
              <View style={styles.sectionHeader}><AppText style={typography.section}>Recent Searches</AppText></View>
              {store.recentSearches.map((search) => (
                <View key={search} style={styles.recentRow}>
                  <Pressable style={styles.recentText} onPress={() => submit(search)}><Icon name="Clock" size={18} color={colors.text.secondary} /><AppText style={typography.body}>{search}</AppText></Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${search}`} onPress={() => store.removeRecentSearch(search)} style={styles.remove}><Icon name="X" size={18} /></Pressable>
                </View>
              ))}
            </View>
            <View style={styles.section}>
              <AppText style={typography.section}>Popular Searches</AppText>
              <View style={styles.chipsWrap}>{popular.map((item) => <Pressable key={item} style={styles.popularChip} onPress={() => submit(item)}><AppText style={typography.supportMedium}>{item}</AppText></Pressable>)}</View>
            </View>
          </>
        )}
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.lg },
  searchRow: { flexDirection: 'row', gap: spacing.sm, paddingTop: spacing.sm },
  inputWrap: { flex: 1, height: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radii.input, borderWidth: 1, borderColor: colors.border.subtle, backgroundColor: colors.surface.card, paddingHorizontal: spacing.md },
  input: { flex: 1, color: colors.text.primary, fontSize: 15 },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  filter: { width: layout.minTouchTarget, height: layout.minTouchTarget, alignItems: 'center', justifyContent: 'center', borderRadius: radii.input, borderWidth: 1, borderColor: colors.border.subtle, backgroundColor: colors.surface.card },
  chips: { gap: spacing.sm },
  chip: { minHeight: 44, justifyContent: 'center', borderRadius: radii.full, borderWidth: 1, borderColor: colors.border.subtle, backgroundColor: colors.surface.card, paddingHorizontal: spacing.md },
  section: { gap: spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  recentRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border.subtle },
  recentText: { flex: 1, height: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  remove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  popularChip: { minHeight: 44, justifyContent: 'center', borderRadius: radii.full, backgroundColor: colors.brand.lavenderSoft, paddingHorizontal: spacing.md },
  suggestion: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radii.card, borderWidth: 1, borderColor: colors.border.subtle, backgroundColor: colors.surface.card, padding: spacing.md },
});
