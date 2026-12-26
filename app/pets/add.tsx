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

function deriveAgeLabel(dob: string, fallbackAge: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob.trim());
  if (!match) return fallbackAge || '1 yr';
  const birth = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(birth.getTime())) return fallbackAge || '1 yr';
  const now = new Date();
  const months = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  if (months < 1) return 'Newborn';
  if (months < 12) return `${months} mos`;
  const years = Math.floor(months / 12);
  return years === 1 ? '1 yr' : `${years} yrs`;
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

  const handleSelectType = (nextType: AnimalType) => {
    setType(nextType);
    const validBreeds = BREEDS_BY_ANIMAL[nextType];
    if (!validBreeds.includes(breed)) {
      setBreed(validBreeds[0]);
    }
    if (errors.breed) setErrors((prev) => ({ ...prev, breed: '' }));
  };

  const handleSave = () => {
    const nextErrors = validatePetForm({ name, breed, weightKg });
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const numericWeight = Number(weightKg);
    const cleanAllergies = allergies.trim() || 'None';
    const cleanConditions = conditions.trim() || 'None';
    const cleanAge = deriveAgeLabel(dob, existing?.age ?? '');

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

  return (
    <ScreenShell
      noPadding
      header={
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => router.back()}
            style={styles.backBtn}
          >
            <Icon name="ChevronLeft" size={22} flipInRTL />
          </Pressable>
          <AppText style={{ ...typography.section, flex: 1 }}>
            {isEditing ? 'Edit Pet' : 'Add Pet'}
          </AppText>
        </View>
      }
      footer={
        <View style={styles.footer}>
          <SecondaryButton label="Cancel" onPress={() => router.back()} style={{ flex: 1 }} />
          <PrimaryButton
            label={isEditing ? 'Save Changes' : 'Save Pet'}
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
              <AppText style={typography.cardTitle}>Pet Photo</AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                Optional photo for clinic check-in and QR ID card.
              </AppText>
              <View style={styles.photoActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setImageUrl(SAMPLE_PHOTOS[type])}
                  style={styles.photoPickBtn}
                >
                  <Icon name="Camera" size={16} color={colors.brand.primary} />
                  <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
                    {imageUrl ? 'Change Photo' : 'Add Photo'}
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
                      Remove
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </View>

          <InputField
            label="Pet Name *"
            placeholder="e.g. Max"
            value={name}
            onChangeText={(value) => {
              setName(value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
            }}
            errorText={errors.name || undefined}
          />

          <View style={styles.fieldGroup}>
            <AppText style={typography.supportMedium}>Animal Type *</AppText>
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
                      {option}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <AppText style={typography.supportMedium}>Suggested Breeds ({type})</AppText>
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
                      if (errors.breed) setErrors((prev) => ({ ...prev, breed: '' }));
                    }}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <AppText
                      style={{
                        ...typography.supportMedium,
                        color: active ? colors.brand.primary : colors.text.primary,
                      }}
                    >
                      {item}
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>
            <InputField
              label="Breed *"
              placeholder="Select above or type breed"
              value={breed}
              onChangeText={(value) => {
                setBreed(value);
                if (errors.breed) setErrors((prev) => ({ ...prev, breed: '' }));
              }}
              errorText={errors.breed || undefined}
            />
          </View>

          <View style={styles.fieldGroup}>
            <AppText style={typography.supportMedium}>Gender</AppText>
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
                      {option}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <InputField
                label="Date of Birth"
                placeholder="YYYY-MM-DD"
                value={dob}
                onChangeText={setDob}
              />
            </View>
            <View style={{ flex: 1 }}>
              <InputField
                label="Weight (kg) *"
                placeholder="e.g. 28"
                keyboardType="decimal-pad"
                value={weightKg}
                onChangeText={(value) => {
                  setWeightKg(value);
                  if (errors.weightKg) setErrors((prev) => ({ ...prev, weightKg: '' }));
                }}
                errorText={errors.weightKg || undefined}
              />
            </View>
          </View>

          <InputField
            label="Coat / Color"
            placeholder="e.g. Golden or White"
            value={color}
            onChangeText={setColor}
          />

          <InputField
            label="Known Allergies"
            placeholder="None (or list food/med allergies)"
            value={allergies}
            onChangeText={setAllergies}
          />

          <InputField
            label="Medical Conditions"
            placeholder="None (or list chronic conditions)"
            value={conditions}
            onChangeText={setConditions}
          />

          <InputField
            label="Care Notes"
            placeholder="Handling preferences, diet, or clinic notes"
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
    paddingRight: spacing.lg,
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
