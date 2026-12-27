import { Pressable, StyleSheet, View } from 'react-native';
import type { PetProfile } from '@/data/canonical-dataset';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';
import { Icon } from './Icon';
import { AppText, ImageFrame } from './shared';

export interface PetCardProps {
  pet: PetProfile;
  selected?: boolean;
  onPress?: () => void;
  onEdit?: () => void;
}

export function PetCard({ pet, selected = false, onPress, onEdit }: PetCardProps) {
  const content = (
    <>
      <ImageFrame
        uri={pet.imageUrl}
        style={styles.photo}
        fallback={<Icon name={pet.type === 'Cat' ? 'Cat' : pet.type === 'Dog' ? 'Dog' : 'PawPrint'} color={colors.brand.primary} />}
      />
      <View style={styles.details}>
        <View style={styles.heading}>
          <AppText style={typography.cardTitle}>{pet.name}</AppText>
          {onEdit ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Edit ${pet.name}`}
              onPress={onEdit}
              style={styles.edit}
            >
              <Icon name="Edit3" size={18} color={colors.brand.primary} />
            </Pressable>
          ) : null}
        </View>
        <AppText style={{ ...typography.support, color: colors.text.secondary }}>
          {pet.type} · {pet.breed}
        </AppText>
        <AppText style={{ ...typography.support, color: colors.text.secondary }}>
          {pet.age} · {pet.gender} · {pet.weight}
        </AppText>
        {pet.allergies && pet.allergies !== 'None' ? (
          <View style={styles.allergy}>
            <Icon name="AlertTriangle" size={14} color={colors.status.warning} />
            <AppText style={{ ...typography.chip, color: colors.text.primary }} numberOfLines={1}>
              Allergy: {pet.allergies}
            </AppText>
          </View>
        ) : null}
      </View>
    </>
  );
  const cardStyle = [styles.card, selected ? styles.selected : undefined];
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={onPress}
        style={({ pressed }) => [cardStyle, pressed ? { opacity: 0.88 } : undefined]}
      >
        {content}
      </Pressable>
    );
  }
  return <View style={cardStyle}>{content}</View>;
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface.card,
    borderColor: colors.border.subtle,
    borderWidth: 1,
    borderRadius: radii.card,
  },
  selected: { borderColor: colors.brand.primary, borderWidth: 2, backgroundColor: colors.brand.lavenderSoft },
  photo: {
    width: 84,
    height: 84,
    borderRadius: radii.chip,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: { flex: 1, gap: spacing.xs },
  heading: { flexDirection: 'row', alignItems: 'center' },
  edit: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 'auto',
  },
  allergy: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.status.warningBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.chip,
  },
});
