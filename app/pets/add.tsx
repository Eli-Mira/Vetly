import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AppText,
  Icon,
  ImageFrame,
  InputField,
  PrimaryButton,
  ScreenShell,
  SecondaryButton,
} from '@/components';
import {
  type AnimalType,
  BREEDS_BY_ANIMAL,
  CANONICAL_PETS,
} from '@/data/canonical-dataset';
import { validatePetForm } from '@/domain/validation';
import { localizeDataText } from '@/i18n/data-localizer';
import { translateGender, translatePetLabel, type Language } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const ANIMAL_TYPES: AnimalType[] = ['Dog', 'Cat', 'Bird', 'Rabbit', 'Hamster', 'Other'];

const SAMPLE_PHOTOS: Record<AnimalType, string> = {
  Dog: CANONICAL_PETS[0].imageUrl,
  Cat: CANONICAL_PETS[1].imageUrl,
  Bird: 'https://images.unsplash.com/photo-1552728089-57bdde30beb3?auto=format&fit=crop&w=300&q=80',
  Rabbit: 'https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&w=300&q=80',
  Hamster: 'https://images.unsplash.com/photo-1425082661705-1834bfd09dca?auto=format&fit=crop&w=300&q=80',
  Other: CANONICAL_PETS[0].imageUrl,
};

function deriveAgeLabel(dob: string, fallbackAge: string, lang: Language): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob.trim());
  if (!match) return fallbackAge || (lang === 'ar' ? 'سنة' : '1 yr');
  const birth = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(birth.getTime())) return fallbackAge || (lang === 'ar' ? 'سنة' : '1 yr');
  const now = new Date();
  const months = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  if (months < 1) return lang === 'ar' ? 'حديث الولادة' : 'Newborn';
  if (months < 12) return lang === 'ar' ? `${months} شهر` : `${months} mos`;
  const years = Math.floor(months / 12);
  if (lang === 'ar') return years === 1 ? 'سنة' : `${years} سنوات`;
  return years === 1 ? '1 yr' : `${years} yrs`;
}

function localizePetErrors(raw: Record<string, string>, t: (key: string) => string): Record<string, string> {
  const localized: Record<string, string> = {};
  if (raw.name) localized.name = t('errPetNameRequired');
  if (raw.breed) localized.breed = t('errPetBreedRequired');
  if (raw.weightKg) localized.weightKg = t('errPetWeightRange');
  return localized;
}

export default function AddEditPetScreen() {
  const { petId } = useLocalSearchParams<{ petId?: string }>();
  const store = useVetlyStore();
  const existing = petId ? store.pets.find((p) => p.id === petId) : undefined;
  const isEditing = Boolean(existing);

  const [name, setName] = useState(existing?.name ?? '');
  const [type, setType] = useState<AnimalType>(existing?.type ?? 'Dog');
  const [breed, setBreed] = useState(existing?.breed ?? BREEDS_BY_ANIMAL.Dog[0]);
  const [gender, setGender] = useState<'Male' | 'Female'>(existing?.gender ?? 'Male');
  const [dob, setDob] = useState(existing?.dob ?? '');
  const [weightKg, setWeightKg] = useState(existing ? String(existing.weightKg) : '');
  const [color, setColor] = useState(existing?.color ?? '');
  const [allergies, setAllergies] = useState(existing?.allergies === 'None' ? '' : existing?.allergies ?? '');
  const [conditions, setConditions] = useState(existing?.conditions === 'None' ? '' : existing?.conditions ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [imageUrl, setImageUrl] = useState(existing?.imageUrl ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  useEffect(() => {
    if (!existing) return;
    setName(existing.name);
    setType(existing.type);
    setBreed(existing.breed);
    setGender(existing.gender);
    setDob(existing.dob);
    setWeightKg(String(existing.weightKg));
    setColor(existing.color);
    setAllergies(existing.allergies === 'None' ? '' : existing.allergies);
    setConditions(existing.conditions === 'None' ? '' : existing.conditions);
    setNotes(existing.notes ?? '');
    setImageUrl(existing.imageUrl);
  }, [existing]);

  const validateField = (
    field: 'name' | 'breed' | 'weightKg',
    nextValues: { name: string; breed: string; weightKg: string },
  ) => {
    const raw = validatePetForm(nextValues);
    const localized = localizePetErrors(raw, store.t);
    setErrors((prev) => ({
      ...prev,
      [field]: localized[field] ?? '',
    }));
  };

  const handleSelectType = (nextType: AnimalType) => {
    setType(nextType);
    const validBreeds = BREEDS_BY_ANIMAL[nextType];
    const nextBreed = validBreeds.includes(breed) ? breed : validBreeds[0];
    if (nextBreed !== breed) setBreed(nextBreed);
    if (touched.breed || submitAttempted) {
      validateField('breed', { name, breed: nextBreed, weightKg });
    }
  };

  const handleSave = () => {
    setSubmitAttempted(true);
    setTouched({ name: true, breed: true, weightKg: true });
    const rawErrors = validatePetForm({ name, breed, weightKg });
    const nextErrors = localizePetErrors(rawErrors, store.t);
    if (Object.keys(nextErrors).length > 0) {
      // Never clear typed pet inputs when validation fails
      setErrors(nextErrors);
      return;
    }

    const numericWeight = Number(weightKg);
    const cleanAllergies = allergies.trim() || 'None';
    const cleanConditions = conditions.trim() || 'None';
    const cleanAge = deriveAgeLabel(dob, existing?.age ?? '', store.lang);

    if (existing) {
      store.updatePet(existing.id, {
        name: name.trim(),
        type,
        breed: breed.trim(),
        gender,
        dob: dob.trim(),
        age: cleanAge,
        weightKg: numericWeight,
        weight: `${numericWeight} kg`,
        color: color.trim(),
        allergies: cleanAllergies,
        conditions: cleanConditions,
        notes: notes.trim() || undefined,
        imageUrl,
      });
    } else {
      store.addPet({
        name: name.trim(),
        type,
        breed: breed.trim(),
        gender,
        dob: dob.trim(),
        age: cleanAge,
        weightKg: numericWeight,
        weight: `${numericWeight} kg`,
        color: color.trim(),
        allergies: cleanAllergies,
        conditions: cleanConditions,
        notes: notes.trim() || undefined,
        imageUrl,
      });
    }
    router.back();
  };

  const breeds = BREEDS_BY_ANIMAL[type];
  const liveValid = validatePetForm({ name, breed, weightKg });
  const hasVisibleErrors = Object.values(errors).some(Boolean);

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
            {isEditing ? store.t('editPet') : store.t('addPet')}
          </AppText>
        </View>
      }
      footer={
        <View style={styles.footer}>
          <SecondaryButton label={store.t('cancelLabel')} onPress={() => router.back()} style={{ flex: 1 }} />
          <PrimaryButton
            label={isEditing ? store.t('saveChanges') : store.t('savePet')}
            onPress={handleSave}
            style={{ flex: 1 }}
          />
        </View>
      }
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          {submitAttempted && hasVisibleErrors ? (
            <View style={styles.errorSummary} accessibilityRole="alert">
              <Icon name="AlertTriangle" size={18} color={colors.status.error} />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText style={{ ...typography.supportMedium, color: colors.status.error }}>
                  {store.t('validationHintTitle')}
                </AppText>
                <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                  {store.t('validationHintBody')}
                </AppText>
              </View>
            </View>
          ) : null}

          <View style={styles.photoCard}>
            <ImageFrame
              uri={imageUrl}
              style={styles.photoPreview}
              fallback={
                <View style={styles.photoFallback}>
                  <Icon name="Camera" size={28} color={colors.brand.primary} />
                </View>
              }
            />
            <View style={{ flex: 1, gap: spacing.sm }}>
              <AppText style={typography.cardTitle}>{store.t('petPhotoTitle')}</AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                {store.t('petPhotoSub')}
              </AppText>
              <View style={styles.photoActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setImageUrl(SAMPLE_PHOTOS[type])}
                  style={styles.photoPickBtn}
                >
                  <Icon name="Camera" size={16} color={colors.brand.primary} />
                  <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
                    {imageUrl ? store.t('changePhotoBtn') : store.t('addPhotoBtn')}
                  </AppText>
                </Pressable>
                {imageUrl ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setImageUrl('')}
                    style={styles.photoRemoveBtn}
                  >
                    <Icon name="Trash2" size={16} color={colors.status.error} />
                    <AppText style={{ ...typography.supportMedium, color: colors.status.error }}>
                      {store.t('removeBtn')}
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </View>

          <InputField
            label={store.t('petNameLabel')}
            placeholder={store.t('petNamePlaceholder')}
            value={name}
            onChangeText={(value) => {
              setName(value);
              if (touched.name || submitAttempted) {
                validateField('name', { name: value, breed, weightKg });
              }
            }}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, name: true }));
              validateField('name', { name, breed, weightKg });
            }}
            valid={Boolean(name.trim()) && !liveValid.name}
            errorText={errors.name || undefined}
          />

          <View style={styles.fieldGroup}>
            <AppText style={typography.supportMedium}>{store.t('animalTypeLabel')}</AppText>
            <View style={styles.chipsWrap}>
              {ANIMAL_TYPES.map((option) => {
                const active = type === option;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => handleSelectType(option)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Icon
                      name={option === 'Cat' ? 'Cat' : option === 'Dog' ? 'Dog' : option === 'Bird' ? 'Bird' : option === 'Rabbit' ? 'Rabbit' : 'PawPrint'}
                      size={16}
                      color={active ? colors.brand.primary : colors.text.secondary}
                    />
                    <AppText
                      style={{
                        ...typography.supportMedium,
                        color: active ? colors.brand.primary : colors.text.primary,
                      }}
                    >
                      {translatePetLabel(store.lang, option)}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <AppText style={typography.supportMedium}>
              {store.t('suggestedBreedsLabel')} ({translatePetLabel(store.lang, type)})
            </AppText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.breedRow}>
              {breeds.map((item) => {
                const active = breed === item;
                return (
                  <Pressable
                    key={item}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      setBreed(item);
                      setTouched((prev) => ({ ...prev, breed: true }));
                      validateField('breed', { name, breed: item, weightKg });
                    }}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <AppText
                      style={{
                        ...typography.supportMedium,
                        color: active ? colors.brand.primary : colors.text.primary,
                      }}
                    >
                      {localizeDataText(store.lang, item)}
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>
            <InputField
              label={store.t('breedLabel')}
              placeholder={store.t('breedPlaceholder')}
              value={breed}
              onChangeText={(value) => {
                setBreed(value);
                if (touched.breed || submitAttempted) {
                  validateField('breed', { name, breed: value, weightKg });
                }
              }}
              onBlur={() => {
                setTouched((prev) => ({ ...prev, breed: true }));
                validateField('breed', { name, breed, weightKg });
              }}
              valid={Boolean(breed.trim()) && !liveValid.breed}
              errorText={errors.breed || undefined}
            />
          </View>

          <View style={styles.fieldGroup}>
            <AppText style={typography.supportMedium}>{store.t('genderLabel')}</AppText>
            <View style={styles.segmentRow}>
              {(['Male', 'Female'] as const).map((option) => {
                const active = gender === option;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setGender(option)}
                    style={[styles.segmentBtn, active && styles.chipActive]}
                  >
                    <AppText
                      style={{
                        ...typography.bodyMedium,
                        color: active ? colors.brand.primary : colors.text.primary,
                      }}
                    >
                      {translateGender(store.lang, option)}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <InputField
                label={store.t('dobLabel')}
                placeholder="YYYY-MM-DD"
                value={dob}
                onChangeText={setDob}
              />
            </View>
            <View style={{ flex: 1 }}>
              <InputField
                label={store.t('weightKgLabel')}
                placeholder={store.t('weightKgPlaceholder')}
                keyboardType="decimal-pad"
                value={weightKg}
                onChangeText={(value) => {
                  setWeightKg(value);
                  if (touched.weightKg || submitAttempted || value.trim().length > 0) {
                    setTouched((prev) => ({ ...prev, weightKg: true }));
                    validateField('weightKg', { name, breed, weightKg: value });
                  }
                }}
                onBlur={() => {
                  setTouched((prev) => ({ ...prev, weightKg: true }));
                  validateField('weightKg', { name, breed, weightKg });
                }}
                valid={Boolean(weightKg.trim()) && !liveValid.weightKg}
                errorText={errors.weightKg || undefined}
              />
            </View>
          </View>

          <InputField
            label={store.t('coatColorLabel')}
            placeholder={store.t('coatColorPlaceholder')}
            value={color}
            onChangeText={setColor}
          />

          <InputField
            label={store.t('knownAllergiesLabel')}
            placeholder={store.t('knownAllergiesPlaceholder')}
            value={allergies}
            onChangeText={setAllergies}
          />

          <InputField
            label={store.t('medicalConditionsLabel')}
            placeholder={store.t('medicalConditionsPlaceholder')}
            value={conditions}
            onChangeText={setConditions}
          />

          <InputField
            label={store.t('careNotesLabel')}
            placeholder={store.t('careNotesPlaceholder')}
            multiline
            numberOfLines={3}
            value={notes}
            onChangeText={setNotes}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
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
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  errorSummary: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.status.errorBg,
    borderWidth: 1,
    borderColor: colors.status.error,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  photoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  photoPreview: {
    width: 88,
    height: 88,
    borderRadius: radii.card,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoFallback: {
    width: 88,
    height: 88,
    borderRadius: radii.card,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  photoPickBtn: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.chip,
    backgroundColor: colors.brand.lavenderSoft,
  },
  photoRemoveBtn: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.chip,
    backgroundColor: colors.status.errorBg,
  },
  fieldGroup: {
    gap: spacing.sm,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  breedRow: {
    gap: spacing.sm,
    paddingEnd: spacing.lg,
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
  segmentRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  segmentBtn: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.chip,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
});
