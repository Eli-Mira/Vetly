import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import {
  AppText,
  BottomSheet,
  ConfirmationModal,
  EmptyErrorState,
  Icon,
  type IconName,
  InputField,
  PrimaryButton,
  ScreenShell,
} from '@/components';
import { EGYPT_GOVERNORATES, type SavedAddress } from '@/data/canonical-dataset';
import { localizeDataText } from '@/i18n/data-localizer';
import { translateLocation } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const ADDRESS_LABELS: SavedAddress['label'][] = ['Home', 'Work', 'Other'];

const ADDRESS_LABEL_AR: Record<SavedAddress['label'], string> = {
  Home: 'المنزل',
  Work: 'العمل',
  Other: 'أخرى',
};

const LABEL_ICONS: Record<SavedAddress['label'], IconName> = {
  Home: 'Home',
  Work: 'Building2',
  Other: 'MapPin',
};

export default function SavedAddressesScreen() {
  const store = useVetlyStore();
  const isAr = store.lang === 'ar';
  const tr = (en: string, ar: string) => (isAr ? ar : en);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavedAddress | null>(null);

  const [label, setLabel] = useState<SavedAddress['label']>('Home');
  const [area, setArea] = useState(EGYPT_GOVERNORATES[0]);
  const [street, setStreet] = useState('');
  const [building, setBuilding] = useState('');
  const [details, setDetails] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [formError, setFormError] = useState('');

  const openAddSheet = () => {
    setEditingId(null);
    setLabel('Home');
    setArea(EGYPT_GOVERNORATES[0]);
    setStreet('');
    setBuilding('');
    setDetails('');
    setIsDefault(store.addresses.length === 0);
    setFormError('');
    setSheetOpen(true);
  };

  const openEditSheet = (addr: SavedAddress) => {
    setEditingId(addr.id);
    setLabel(addr.label);
    setArea(addr.area);
    setStreet(addr.street);
    setBuilding(addr.building);
    setDetails(addr.details ?? '');
    setIsDefault(addr.isDefault);
    setFormError('');
    setSheetOpen(true);
  };

  const handleSave = () => {
    if (!area.trim() || !street.trim() || !building.trim()) {
      setFormError(
        tr(
          'Enter area, street, and building details before saving. Your typed fields are still here.',
          'أدخل المنطقة والشارع ورقم المبنى قبل الحفظ. بياناتك التي كتبتها ما زالت محفوظة.',
        ),
      );
      return;
    }
    setFormError('');
    if (editingId) {
      store.updateAddress(editingId, {
        label,
        area: area.trim(),
        street: street.trim(),
        building: building.trim(),
        details: details.trim() || undefined,
      });
      if (isDefault) {
        store.setDefaultAddress(editingId);
      }
    } else {
      store.addAddress({
        label,
        area: area.trim(),
        street: street.trim(),
        building: building.trim(),
        details: details.trim() || undefined,
        isDefault,
      });
    }
    setSheetOpen(false);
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
            style={styles.backBtn}
          >
            <Icon name="ChevronLeft" size={22} flipInRTL />
          </Pressable>
          <AppText style={{ ...typography.section, flex: 1 }}>
            {store.t('addressesTitle')}
          </AppText>
          <PrimaryButton label={store.t('addShortBtn')} leftIcon="Plus" onPress={openAddSheet} />
        </View>
      }
    >
      {store.addresses.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyErrorState
            kind="first-run"
            icon="MapPin"
            headline={store.t('addressesEmptyTitle')}
            description={store.t('addressesEmptyDesc')}
            primaryLabel={store.t('addAddressBtn')}
            onPrimaryPress={openAddSheet}
          />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          {store.addresses.map((addr) => (
            <View key={addr.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.iconWrap}>
                  <Icon name={LABEL_ICONS[addr.label]} size={20} color={colors.brand.primary} />
                </View>
                <View style={{ flex: 1, gap: spacing.xs }}>
                  <View style={styles.labelRow}>
                    <AppText style={typography.cardTitle}>
                      {isAr ? ADDRESS_LABEL_AR[addr.label] : addr.label}
                    </AppText>
                    {addr.isDefault ? (
                      <View style={styles.defaultBadge}>
                        <AppText style={{ ...typography.chip, color: colors.status.success, fontWeight: '600' }}>
                          {store.t('defaultAddressBadge')}
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                  <AppText style={typography.bodyMedium}>
                    {localizeDataText(store.lang, addr.area)}
                  </AppText>
                  <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                    {localizeDataText(store.lang, addr.street)}
                    {isAr ? '، ' : ', '}
                    {localizeDataText(store.lang, addr.building)}
                  </AppText>
                  {addr.details ? (
                    <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                      {localizeDataText(store.lang, addr.details)}
                    </AppText>
                  ) : null}
                </View>
              </View>

              <View style={styles.cardActions}>
                {!addr.isDefault ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => store.setDefaultAddress(addr.id)}
                    style={styles.actionBtn}
                  >
                    <Icon name="CheckCircle2" size={16} color={colors.brand.primary} />
                    <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
                      {store.t('setDefaultBtn')}
                    </AppText>
                  </Pressable>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => openEditSheet(addr)}
                  style={styles.actionBtn}
                >
                  <Icon name="Edit3" size={16} color={colors.text.primary} />
                  <AppText style={typography.supportMedium}>{store.t('edit')}</AppText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setDeleteTarget(addr)}
                  style={styles.actionBtn}
                >
                  <Icon name="Trash2" size={16} color={colors.status.error} />
                  <AppText style={{ ...typography.supportMedium, color: colors.status.error }}>
                    {store.t('delete')}
                  </AppText>
                </Pressable>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editingId ? tr('Edit Address', 'تعديل العنوان') : store.t('addAddressBtn')}
        footer={
          <PrimaryButton
            label={editingId ? tr('Save Address', 'حفظ العنوان') : store.t('addAddressBtn')}
            onPress={handleSave}
            fullWidth
          />
        }
      >
        <View style={{ gap: spacing.sm }}>
          <AppText style={typography.supportMedium}>{tr('Address Label', 'تصنيف العنوان')}</AppText>
          <View style={styles.chipsRow}>
            {ADDRESS_LABELS.map((option) => {
              const active = label === option;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setLabel(option)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Icon
                    name={LABEL_ICONS[option]}
                    size={16}
                    color={active ? colors.brand.primary : colors.text.secondary}
                  />
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: active ? colors.brand.primary : colors.text.primary,
                    }}
                  >
                    {isAr ? ADDRESS_LABEL_AR[option] : option}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          <AppText style={typography.supportMedium}>{tr('Quick Area Select', 'اختيار سريع للمنطقة')}</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            {EGYPT_GOVERNORATES.slice(0, 6).map((gov) => {
              const active = area === gov;
              return (
                <Pressable
                  key={gov}
                  accessibilityRole="button"
                  onPress={() => setArea(gov)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: active ? colors.brand.primary : colors.text.primary,
                    }}
                  >
                    {translateLocation(store.lang, gov)}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>
          <InputField
            label={tr('Area / Governorate *', 'المنطقة / المحافظة *')}
            placeholder={store.t('areaSheikhZayed')}
            value={area}
            onChangeText={(value) => {
              setArea(value);
              if (formError) setFormError('');
            }}
          />
        </View>

        <InputField
          label={tr('Street / Compound *', 'الشارع / الكمبوند *')}
          placeholder={tr('Beverly Hills Compound, Street 14', 'كمبوند بيفرلي هيلز، شارع 14')}
          value={street}
          onChangeText={(value) => {
            setStreet(value);
            if (formError) setFormError('');
          }}
        />
        <InputField
          label={tr('Building / Floor / Villa *', 'المبنى / الدور / الفيلا *')}
          placeholder={tr('Villa 22', 'فيلا 22')}
          value={building}
          onChangeText={(value) => {
            setBuilding(value);
            if (formError) setFormError('');
          }}
        />
        <InputField
          label={tr('Landmark / Notes (Optional)', 'علامة مميزة / ملاحظات (اختياري)')}
          placeholder={tr('Near West Gate', 'بالقرب من البوابة الغربية')}
          value={details}
          onChangeText={setDetails}
          errorText={formError || undefined}
        />

        <View style={styles.switchRow}>
          <AppText style={typography.bodyMedium}>{store.t('setDefaultBtn')}</AppText>
          <Switch
            value={isDefault}
            onValueChange={setIsDefault}
            trackColor={{ false: colors.border.subtle, true: colors.brand.primary }}
            thumbColor={colors.surface.card}
          />
        </View>
      </BottomSheet>

      <ConfirmationModal
        visible={Boolean(deleteTarget)}
        variant="destructive"
        title={tr('Delete Address?', 'حذف العنوان؟')}
        message={
          deleteTarget
            ? tr(
                `Remove "${deleteTarget.label} — ${deleteTarget.area}" from your saved addresses?`,
                `إزالة "${ADDRESS_LABEL_AR[deleteTarget.label]} — ${localizeDataText(store.lang, deleteTarget.area)}" من عناوينك المحفوظة؟`,
              )
            : ''
        }
        confirmLabel={tr('Delete Address', 'حذف العنوان')}
        cancelLabel={store.t('cancelLabel')}
        onConfirm={() => {
          if (deleteTarget) {
            store.deleteAddress(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  backBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  card: {
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: radii.chip,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  defaultBadge: {
    backgroundColor: colors.status.successBg,
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  cardActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    paddingTop: spacing.sm,
  },
  actionBtn: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  chipsRow: {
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
  switchRow: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
