import { StyleSheet, View } from 'react-native';
import type { PetProfile } from '@/data/canonical-dataset';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';
import { Icon } from './Icon';
import { AnimatedPressable } from './Motion';
import { PetAnimalIcon } from './PetAnimalIcon';
import { AppText, ImageFrame } from './shared';

export interface PetCardProps {
  pet: PetProfile;
  selected?: boolean;
  onPress?: () => void;
  onViewDetails?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function PetCard({
  pet,
  selected = false,
  onPress,
  onViewDetails,
  onEdit,
  onDelete,
}: PetCardProps) {
  const hasFooterActions = Boolean(onViewDetails || onEdit || onDelete);

  const body = (
    <View style={styles.body}>
      <ImageFrame
        uri={pet.imageUrl}
        style={styles.photo}
        fallback={<PetAnimalIcon category={pet.type} size={32} color={colors.brand.primary} />}
      />
      <View style={styles.details}>
        <AppText style={typography.cardTitle} numberOfLines={1}>
          {pet.name}
        </AppText>
        <AppText style={{ ...typography.support, color: colors.text.secondary }} numberOfLines={1}>
          {pet.type} · {pet.breed}
        </AppText>
        <AppText style={{ ...typography.support, color: colors.text.secondary }} numberOfLines={1}>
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
    </View>
  );

  return (
    <View style={[styles.card, selected ? styles.selected : undefined]}>
      {onPress ? (
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityState={{ selected }}
          onPress={onPress}
          scaleTo={0.985}
        >
          {body}
        </AnimatedPressable>
      ) : (
        body
      )}

      {hasFooterActions ? (
        <View style={styles.footer}>
          {onViewDetails ? (
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={`View details for ${pet.name}`}
              onPress={onViewDetails}
              containerStyle={styles.footerSlot}
              style={styles.footerBtn}
              scaleTo={0.95}
            >
              <Icon name="FileText" size={16} color={colors.brand.primary} />
              <AppText
                numberOfLines={1}
                style={{ ...typography.supportMedium, color: colors.brand.primary }}
              >
                View Details
              </AppText>
            </AnimatedPressable>
          ) : null}

          {onEdit ? (
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={`Edit ${pet.name}`}
              onPress={onEdit}
              containerStyle={styles.footerSlot}
              style={styles.footerBtn}
              scaleTo={0.95}
            >
              <Icon name="Edit3" size={16} color={colors.text.primary} filled />
              <AppText
                numberOfLines={1}
                style={{ ...typography.supportMedium, color: colors.text.primary }}
              >
                Edit
              </AppText>
            </AnimatedPressable>
          ) : null}

          {onDelete ? (
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={`Delete ${pet.name}`}
              onPress={onDelete}
              containerStyle={styles.footerSlot}
              style={styles.footerBtn}
              scaleTo={0.95}
            >
              <Icon name="Trash2" size={16} color={colors.status.error} />
              <AppText
                numberOfLines={1}
                style={{ ...typography.supportMedium, color: colors.status.error }}
              >
                Delete
              </AppText>
            </AnimatedPressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface.card,
    borderColor: colors.border.subtle,
    borderWidth: 1,
    borderRadius: radii.card,
    overflow: 'hidden',
  },
  selected: {
    borderColor: colors.brand.primary,
    borderWidth: 2,
    backgroundColor: colors.brand.lavenderSoft,
  },
  body: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  photo: {
    width: 84,
    height: 84,
    borderRadius: radii.chip,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs,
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
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  footerSlot: {
    flex: 1,
    minWidth: 0,
  },
  footerBtn: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
});
