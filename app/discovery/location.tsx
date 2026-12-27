import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Icon, InputField, MobileMapPreview, PrimaryButton, ScreenShell } from '@/components';
import { EGYPT_GOVERNORATES } from '@/data/canonical-dataset';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, radii, spacing, typography } from '@/theme/tokens';

export default function LocationScreen() {
  const store = useVetlyStore();
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState(store.user.location);
  const [area, setArea] = useState(store.user.location);
  const [street, setStreet] = useState(store.addresses[0]?.street ?? '');
  const [building, setBuilding] = useState(store.addresses[0]?.building ?? '');
  const [details, setDetails] = useState(store.addresses[0]?.details ?? '');

  const confirm = () => {
    store.setLocation(location);
    router.back();
  };

  return (
    <ScreenShell noPadding header={
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back} accessibilityRole="button"><Icon name="ChevronLeft" size={22} /></Pressable><AppText style={{ ...typography.section, flex: 1 }}>Select Location</AppText></View>
    } footer={
      <View style={styles.footer}><PrimaryButton label="Confirm Location" onPress={confirm} fullWidth /></View>
    }>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.search}><Icon name="Search" size={20} color={colors.text.secondary} /><TextInput value={query} onChangeText={setQuery} placeholder="Address search" placeholderTextColor={colors.text.secondary} style={styles.input} /></View>
        <Pressable style={styles.current} onPress={() => { setLocation(store.user.location); setArea(store.user.location); }} accessibilityRole="button"><Icon name="MapPin" size={20} color={colors.brand.primary} /><AppText style={{ ...typography.bodyMedium, color: colors.brand.primary }}>Current Location</AppText></Pressable>
        <AppText style={typography.section}>Egypt Governorates & Districts</AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quick}>{EGYPT_GOVERNORATES.map((item) => <Pressable key={item} onPress={() => { setLocation(item); setArea(item); }} style={[styles.quickChip, location === item && styles.quickActive]}><AppText style={{ ...typography.supportMedium, color: location === item ? colors.brand.primary : colors.text.primary }}>{item}</AppText></Pressable>)}</ScrollView>
        <MobileMapPreview clinics={store.clinics} height={220} />
        <View style={styles.section}><AppText style={typography.section}>Saved Addresses</AppText>{store.addresses.map((address) => <Pressable key={address.id} onPress={() => { setLocation(address.area); setArea(address.area); setStreet(address.street); setBuilding(address.building); setDetails(address.details ?? ''); }} style={styles.address}><Icon name={address.label === 'Home' ? 'Home' : 'Building2'} size={20} color={colors.brand.primary} /><View style={{ flex: 1 }}><AppText style={typography.bodyMedium}>{address.label}</AppText><AppText style={{ ...typography.support, color: colors.text.secondary }}>{address.area}</AppText></View></Pressable>)}</View>
        <View style={styles.fields}>
          <InputField label="Area" value={area} onChangeText={setArea} />
          <InputField label="Street" value={street} onChangeText={setStreet} />
          <InputField label="Building" value={building} onChangeText={setBuilding} />
          <InputField label="Details" value={details} onChangeText={setDetails} />
        </View>
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: { height: 68, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border.subtle, backgroundColor: colors.surface.card },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  footer: { padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border.subtle, backgroundColor: colors.surface.card },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  search: { height: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radii.input, borderWidth: 1, borderColor: colors.border.subtle, backgroundColor: colors.surface.card, paddingHorizontal: spacing.md },
  input: { flex: 1, color: colors.text.primary, fontSize: 15 },
  current: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  quick: { gap: spacing.sm },
  quickChip: { minHeight: 44, justifyContent: 'center', borderRadius: radii.full, borderWidth: 1, borderColor: colors.border.subtle, backgroundColor: colors.surface.card, paddingHorizontal: spacing.md },
  quickActive: { borderColor: colors.brand.primary, backgroundColor: colors.brand.lavenderSoft },
  section: { gap: spacing.sm },
  address: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radii.card, borderWidth: 1, borderColor: colors.border.subtle, backgroundColor: colors.surface.card, padding: spacing.md },
  fields: { gap: spacing.md },
});
