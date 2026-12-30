import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Icon, InputField, MobileMapPreview, PrimaryButton, ScreenShell } from '@/components';
import { EGYPT_GOVERNORATES } from '@/data/canonical-dataset';
import { localizeDataText } from '@/i18n/data-localizer';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, radii, spacing, typography } from '@/theme/tokens';

const ADDRESS_LABEL_AR: Record<string, string> = {
  Home: 'المنزل',
  Work: 'العمل',
  Other: 'أخرى',
};

export default function LocationScreen() {
  const store = useVetlyStore();
  const isAr = store.lang === 'ar';
  const tr = (en: string, ar: string) => (isAr ? ar : en);

  const [query, setQuery] = useState('');
  const [location, setLocation] = useState(store.user.location);
  const [area, setArea] = useState(store.user.location);
  const [street, setStreet] = useState(store.addresses[0]?.street ?? '');
  const [building, setBuilding] = useState(store.addresses[0]?.building ?? '');
  const [details, setDetails] = useState(store.addresses[0]?.details ?? '');

  const filteredGovs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return EGYPT_GOVERNORATES;
    return EGYPT_GOVERNORATES.filter(
      (g) => g.toLowerCase().includes(q) || localizeDataText('ar', g).includes(query.trim()),
    );
  }, [query]);

  const filteredAddresses = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return store.addresses;
    return store.addresses.filter((a) => {
      const enHay = `${a.label} ${a.area} ${a.street}`.toLowerCase();
      const arHay = `${localizeDataText('ar', a.label)} ${localizeDataText('ar', a.area)} ${localizeDataText('ar', a.street)}`;
      return enHay.includes(q) || arHay.includes(query.trim());
    });
  }, [query, store.addresses]);

  const confirm = () => {
    const finalLoc = area.trim() || location;
    store.setLocation(finalLoc);
    router.back();
  };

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
            {store.t('locationPickerTitle')}
          </AppText>
        </View>
      }
      footer={
        <View style={styles.footer}>
          <PrimaryButton label={store.t('locationUseCurrent')} onPress={confirm} fullWidth />
        </View>
      }
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.search}>
          <Icon name="Search" size={20} color={colors.text.secondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={tr('Search Egypt area or district', 'ابحث عن محافظة أو حي في مصر')}
            placeholderTextColor={colors.text.secondary}
            style={[styles.input, { textAlign: isAr ? 'right' : 'left' }]}
            accessibilityLabel={tr('Search Egypt area or district', 'ابحث عن محافظة أو حي في مصر')}
          />
          {query ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('Clear search', 'مسح البحث')}
              onPress={() => setQuery('')}
              style={styles.clearBtn}
            >
              <Icon name="X" size={18} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          style={styles.current}
          onPress={() => {
            setLocation('Sheikh Zayed, Giza');
            setArea('Sheikh Zayed, Giza');
          }}
          accessibilityRole="button"
        >
          <Icon name="MapPin" size={20} color={colors.brand.primary} />
          <AppText style={{ ...typography.bodyMedium, color: colors.brand.primary }}>
            {tr(
              'Use Current Location (Sheikh Zayed, Giza)',
              'استخدام الموقع الحالي (الشيخ زايد، الجيزة)',
            )}
          </AppText>
        </Pressable>

        <AppText style={typography.section}>
          {tr('Egypt Governorates & Districts', 'محافظات ومناطق مصر')}
        </AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quick}>
          {filteredGovs.map((item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              onPress={() => {
                setLocation(item);
                setArea(item);
              }}
              style={[styles.quickChip, area === item && styles.quickActive]}
            >
              <AppText
                style={{
                  ...typography.supportMedium,
                  color: area === item ? colors.brand.primary : colors.text.primary,
                }}
              >
                {localizeDataText(store.lang, item)}
              </AppText>
            </Pressable>
          ))}
        </ScrollView>

        <MobileMapPreview
          clinics={store.clinics}
          lang={store.lang}
          height={210}
          onSelectClinic={(clinic) => {
            const loc =
              EGYPT_GOVERNORATES.find((g) => g.toLowerCase().startsWith(clinic.location.toLowerCase())) ??
              clinic.location;
            setLocation(loc);
            setArea(loc);
          }}
        />

        {filteredAddresses.length ? (
          <View style={styles.section}>
            <AppText style={typography.section}>{store.t('addressesTitle')}</AppText>
            {filteredAddresses.map((address) => (
              <Pressable
                key={address.id}
                accessibilityRole="button"
                onPress={() => {
                  setLocation(address.area);
                  setArea(address.area);
                  setStreet(address.street);
                  setBuilding(address.building);
                  setDetails(address.details ?? '');
                }}
                style={styles.address}
              >
                <Icon name={address.label === 'Home' ? 'Home' : 'Building2'} size={20} color={colors.brand.primary} />
                <View style={{ flex: 1 }}>
                  <AppText style={typography.bodyMedium}>
                    {isAr ? (ADDRESS_LABEL_AR[address.label] ?? address.label) : address.label}
                  </AppText>
                  <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                    {localizeDataText(store.lang, address.area)} · {localizeDataText(store.lang, address.street)}
                  </AppText>
                </View>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={styles.fields}>
          <InputField label={tr('Area', 'المنطقة')} value={area} onChangeText={setArea} />
          <InputField label={tr('Street', 'الشارع')} value={street} onChangeText={setStreet} />
          <InputField label={tr('Building', 'المبنى / الفيلا')} value={building} onChangeText={setBuilding} />
          <InputField
            label={tr('Additional Details', 'تفاصيل إضافية')}
            value={details}
            onChangeText={setDetails}
          />
        </View>
      </ScrollView>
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
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  search: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    paddingHorizontal: spacing.md,
  },
  input: { flex: 1, color: colors.text.primary, fontSize: 15 },
  clearBtn: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  current: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  quick: { gap: spacing.sm },
  quickChip: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    paddingHorizontal: spacing.md,
  },
  quickActive: { borderColor: colors.brand.primary, backgroundColor: colors.brand.lavenderSoft },
  section: { gap: spacing.sm },
  address: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    padding: spacing.md,
  },
  fields: { gap: spacing.md },
});
