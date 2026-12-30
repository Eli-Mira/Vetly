import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  AppText,
  Icon,
  InputField,
  PrimaryButton,
  ScreenShell,
  SecondaryButton,
} from '@/components';
import { HELP_FAQS } from '@/data/canonical-dataset';
import { localizeDataText } from '@/i18n/data-localizer';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const FAQ_CATEGORIES = [
  'Booking',
  'Cancellation',
  'Account',
  'Pet Profile',
  'Payments & Pricing',
] as const;

const FAQ_CATEGORY_AR: Record<string, string> = {
  Booking: 'الحجز',
  Cancellation: 'الإلغاء',
  Account: 'الحساب',
  'Pet Profile': 'ملف الحيوان',
  'Payments & Pricing': 'الدفع والأسعار',
};

const SUPPORT_TOPICS = [
  'Booking Issue',
  'Clinic Info Update',
  'App & Health Wallet',
  'Account Access',
] as const;

const SUPPORT_TOPIC_AR: Record<string, string> = {
  'Booking Issue': 'مشكلة في الحجز',
  'Clinic Info Update': 'تحديث بيانات عيادة',
  'App & Health Wallet': 'التطبيق والمحفظة الصحية',
  'Account Access': 'الوصول للحساب',
};

export default function HelpSupportScreen() {
  const store = useVetlyStore();
  const isAr = store.lang === 'ar';
  const tr = (en: string, ar: string) => (isAr ? ar : en);

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(HELP_FAQS[0].id);

  const [topic, setTopic] = useState<string>(SUPPORT_TOPICS[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [ticketRef, setTicketRef] = useState<string | null>(null);

  const filteredFaqs = useMemo(() => {
    if (!selectedCategory) return HELP_FAQS;
    return HELP_FAQS.filter((faq) => faq.category === selectedCategory);
  }, [selectedCategory]);

  const handleOpenWhatsApp = () => {
    const text = encodeURIComponent(
      tr(
        'Hello VETLY Support, I need assistance with my booking or account.',
        'مرحباً دعم VETLY، أحتاج مساعدة بخصوص حجزي أو حسابي.',
      ),
    );
    void Linking.openURL(`https://wa.me/201005550192?text=${text}`);
  };

  const handleSubmitTicket = () => {
    if (message.trim().length < 8) {
      setError(
        tr(
          'Please describe your booking or account question (at least 8 characters). Your text is kept below.',
          'اشرح سؤالك عن الحجز أو الحساب (8 أحرف على الأقل). رسالتك ما زالت محفوظة بالأسفل.',
        ),
      );
      return;
    }
    setError('');
    setTicketRef(`VTL-SUP-${String(Date.now()).slice(-4)}`);
    setMessage('');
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
            {store.t('helpTitle')}
          </AppText>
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
          <View style={styles.escalationCard}>
            <View style={styles.rowBetween}>
              <View style={styles.slaBadge}>
                <Icon name="Clock" size={14} color={colors.status.success} />
                <AppText style={{ ...typography.chip, color: colors.status.success, fontWeight: '600' }}>
                  {tr('< 15 min SLA', 'SLA أقل من 15 دقيقة')}
                </AppText>
              </View>
              <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                {tr('Human Support Desk', 'فريق دعم بشري')}
              </AppText>
            </View>
            <AppText style={typography.cardTitle}>
              {tr('Need Urgent Booking or Account Help?', 'تحتاج مساعدة سريعة في الحجز أو الحساب؟')}
            </AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {store.t('helpSlaNote')}
            </AppText>
            <View style={styles.escalationActions}>
              <PrimaryButton
                label={tr('WhatsApp Support', 'دعم واتساب')}
                leftIcon="Send"
                onPress={handleOpenWhatsApp}
                style={{ flex: 1 }}
              />
              <SecondaryButton
                label={tr('Priority Ticket', 'تذكرة سريعة')}
                leftIcon="HelpCircle"
                onPress={() => setTicketRef(`VTL-PRI-${String(Date.now()).slice(-4)}`)}
                style={{ flex: 1 }}
              />
            </View>
          </View>

          <View style={styles.section}>
            <AppText style={typography.section}>{store.t('helpFaqTitle')}</AppText>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {FAQ_CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <Pressable
                    key={category}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setSelectedCategory(active ? null : category)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <AppText
                      style={{
                        ...typography.supportMedium,
                        color: active ? colors.brand.primary : colors.text.primary,
                      }}
                    >
                      {isAr ? (FAQ_CATEGORY_AR[category] ?? category) : category}
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.faqList}>
              {filteredFaqs.map((faq) => {
                const expanded = expandedId === faq.id;
                return (
                  <View key={faq.id} style={styles.faqCard}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ expanded }}
                      onPress={() => setExpandedId(expanded ? null : faq.id)}
                      style={styles.faqHeader}
                    >
                      <AppText style={{ ...typography.bodyMedium, flex: 1 }}>
                        {localizeDataText(store.lang, faq.question)}
                      </AppText>
                      <Icon
                        name="ChevronDown"
                        size={18}
                        color={colors.text.secondary}
                        style={expanded ? { transform: [{ rotate: '180deg' }] } : undefined}
                      />
                    </Pressable>
                    {expanded ? (
                      <AppText style={{ ...typography.support, color: colors.text.secondary, paddingTop: spacing.xs }}>
                        {localizeDataText(store.lang, faq.answer)}
                      </AppText>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.formCard}>
            <AppText style={typography.section}>{store.t('helpContactTitle')}</AppText>
            <View style={styles.noticePill}>
              <Icon name="ShieldAlert" size={16} color={colors.status.warning} />
              <AppText style={{ ...typography.chip, color: colors.text.primary, flex: 1 }}>
                {tr(
                  'Customer & booking support only. VETLY never offers online vet consultations—for pet health concerns, book an in-person clinic visit.',
                  'دعم العملاء والحجوزات فقط. لا يقدم VETLY استشارات بيطرية أونلاين — لأي قلق صحي احجز زيارة فعلية بالعيادة.',
                )}
              </AppText>
            </View>

            <View style={styles.topicsWrap}>
              {SUPPORT_TOPICS.map((item) => {
                const active = topic === item;
                return (
                  <Pressable
                    key={item}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setTopic(item)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <AppText
                      style={{
                        ...typography.supportMedium,
                        color: active ? colors.brand.primary : colors.text.primary,
                      }}
                    >
                      {isAr ? (SUPPORT_TOPIC_AR[item] ?? item) : item}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            <InputField
              label={tr('How can we help?', 'كيف يمكننا مساعدتك؟')}
              placeholder={tr(
                'Describe your booking reference or account question...',
                'اذكر رقم الحجز أو سؤالك عن الحساب...',
              )}
              multiline
              numberOfLines={4}
              value={message}
              onChangeText={(value) => {
                setMessage(value);
                if (error) setError('');
              }}
              errorText={error || undefined}
            />

            <PrimaryButton
              label={tr('Submit Support Request', 'إرسال طلب الدعم')}
              leftIcon="Send"
              onPress={handleSubmitTicket}
              fullWidth
            />

            {ticketRef ? (
              <View style={styles.ticketConfirm}>
                <Icon name="CheckCircle2" size={18} color={colors.status.success} />
                <AppText style={{ ...typography.supportMedium, color: colors.status.success, flex: 1 }}>
                  {tr(
                    `Ticket ${ticketRef} received. Our support team replies within 15 minutes.`,
                    `تم استلام التذكرة ${ticketRef}. يرد فريق الدعم خلال 15 دقيقة.`,
                  )}
                </AppText>
              </View>
            ) : null}
          </View>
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
    gap: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  escalationCard: {
    backgroundColor: colors.brand.lavenderSoft,
    borderWidth: 1,
    borderColor: colors.brand.lavender,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  slaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.status.successBg,
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  escalationActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  section: {
    gap: spacing.md,
  },
  chipsRow: {
    gap: spacing.sm,
    paddingEnd: spacing.lg,
  },
  topicsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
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
  faqList: {
    gap: spacing.sm,
  },
  faqCard: {
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  faqHeader: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  formCard: {
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  noticePill: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.status.warningBg,
    borderRadius: radii.chip,
    padding: spacing.sm,
  },
  ticketConfirm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.status.successBg,
    borderRadius: radii.chip,
    padding: spacing.md,
  },
});
