import { StyleSheet, View } from 'react-native';
import type { PetProfile } from '@/data/canonical-dataset';
import { localizeDataText, localizeMetric } from '@/i18n/data-localizer';
import { t, translateGender, translatePetLabel, type Language } from '@/i18n/translations';
import { useAppRtl } from '@/theme/rtl-context';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';
import { Icon } from './Icon';
import { AnimatedPressable } from './Motion';
import { PetAnimalIcon } from './PetAnimalIcon';
import { AppText, ImageFrame } from './shared';

export interface PetCardProps {
  pet: PetProfile;
  selected?: boolean;
  selectionMode?: 'single' | 'multiple';
  onPress?: () => void;
  onViewDetails?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  lang?: Language;
}

export function PetCard({
  pet,
  selected = false,
  selectionMode = 'single',
  onPress,
  onViewDetails,
  onEdit,
  onDelete,
  lang,
}: PetCardProps) {
  const appRtl = useAppRtl();
  const activeLang = lang ?? appRtl.lang;
  const isAr = activeLang === 'ar';
  const petName = localizeDataText(activeLang, pet.name);
  const hasFooterActions = Boolean(onViewDetails || onDelete);
  const isMultiSelect = selectionMode === 'multiple';

  const body = (
    <View style={styles.body}>
      <ImageFrame
        uri={pet.imageUrl}
        style={styles.photo}
        fallback={<PetAnimalIcon category={pet.type} size={32} color={colors.brand.primary} />}
      />
      <View style={styles.details}>
        <View style={[styles.topRow, onEdit ? (isAr ? styles.topRowWithEditRtl : styles.topRowWithEdit) : undefined]}>
          <AppText style={[typography.cardTitle, styles.petName]} numberOfLines={1}>
            {petName}
          </AppText>
        </View>
        <AppText style={{ ...typography.support, color: colors.text.secondary }} numberOfLines={1}>
          {translatePetLabel(activeLang, pet.type)} · {localizeDataText(activeLang, pet.breed)}
        </AppText>
        <AppText style={{ ...typography.support, color: colors.text.secondary }} numberOfLines={1}>
          {localizeMetric(activeLang, pet.age)} · {translateGender(activeLang, pet.gender)} · {localizeMetric(activeLang, pet.weight)}
        </AppText>
        {pet.allergies && pet.allergies !== 'None' ? (
          <View style={styles.allergy}>
            <Icon name="AlertTriangle" size={14} color={colors.status.warning} />
            <AppText style={{ ...typography.chip, color: colors.text.primary }} numberOfLines={1}>
              {t(activeLang, 'allergyPrefix')} {localizeDataText(activeLang, pet.allergies)}
            </AppText>
          </View>
        ) : null}
      </View>
      {isMultiSelect ? (
        <View
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.checkbox, selected ? styles.checkboxSelected : undefined]}
        >
          {selected ? (
            <Icon name="Check" size={15} color={colors.text.inverse} strokeWidth={2.8} />
          ) : null}
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={[styles.card, selected ? styles.selected : undefined]}>
      <View style={styles.mainArea}>
        {onPress ? (
          <AnimatedPressable
            accessibilityRole={isMultiSelect ? 'checkbox' : 'button'}
            accessibilityState={isMultiSelect ? { checked: selected } : { selected }}
            aria-checked={isMultiSelect ? selected : undefined}
            onPress={onPress}
            scaleTo={0.985}
          >
            {body}
          </AnimatedPressable>
        ) : (
          body
        )}

        {onEdit ? (
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={`${t(activeLang, 'edit')} ${petName}`}
            haptic
            onPress={onEdit}
            scaleTo={0.94}
            containerStyle={[
              styles.editCornerWrap,
              isAr ? styles.editCornerRtl : styles.editCornerLtr,
            ]}
            style={styles.editCornerBtn}
          >
            <Icon name="Edit3" size={18} color={colors.brand.primary} filled={false} strokeWidth={2} />
          </AnimatedPressable>
        ) : null}
      </View>

      {hasFooterActions ? (
        <View style={styles.footer}>
          {onViewDetails ? (
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={`${t(activeLang, 'viewDetails')} — ${petName}`}
              onPress={onViewDetails}
              containerStyle={styles.footerSlot}
              style={styles.footerBtn}
              scaleTo={0.96}
            >
              <Icon name="FileText" size={16} color={colors.brand.primary} />
              <AppText
                numberOfLines={1}
                style={{ ...typography.supportMedium, color: colors.brand.primary }}
              >
                {t(activeLang, 'viewDetails')}
              </AppText>
            </AnimatedPressable>
          ) : null}

          {onViewDetails && onDelete ? <View style={styles.footerDivider} /> : null}

          {onDelete ? (
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={`${t(activeLang, 'delete')} ${petName}`}
              onPress={onDelete}
              containerStyle={styles.footerSlot}
              style={styles.footerBtn}
              scaleTo={0.96}
            >
              <Icon name="Trash2" size={16} color={colors.status.error} />
              <AppText
                numberOfLines={1}
                style={{ ...typography.supportMedium, color: colors.status.error }}
              >
                {t(activeLang, 'delete')}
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
  mainArea: {
    position: 'relative',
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 24,
  },
  topRowWithEdit: {
    paddingRight: layout.minTouchTarget + spacing.xs,
  },
  topRowWithEditRtl: {
    paddingLeft: layout.minTouchTarget + spacing.xs,
  },
  petName: {
    flex: 1,
    minWidth: 0,
  },
  editCornerWrap: {
    position: 'absolute',
    top: spacing.sm,
    zIndex: 2,
  },
  editCornerLtr: {
    right: spacing.sm,
  },
  editCornerRtl: {
    left: spacing.sm,
  },
  editCornerBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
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
    paddingHorizontal: spacing.sm,
  },
  footerDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.border.subtle,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.primary,
  },
});
