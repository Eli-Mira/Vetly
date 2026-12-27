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
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const FAQ_CATEGORIES = [
  'Booking',
  'Cancellation',
  'Account',
  'Pet Profile',
  'Payments & Pricing',
] as const;

const SUPPORT_TOPICS = [
  'Booking Issue',
  'Clinic Info Update',
  'App & Health Wallet',
  'Account Access',
] as const;

export default function HelpSupportScreen() {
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
    const text = encodeURIComponent('Hello VETLY Support, I need assistance with my booking or account.');
    void Linking.openURL(`https://wa.me/201005550192?text=${text}`);
  };

  const handleSubmitTicket = () => {
    if (message.trim().length < 8) {
      setError('Please describe your booking or account question (at least 8 characters).');
      return;
    }
    setError('');
    setTicketRef(`VTL-SUP-${String(Date.now()).slice(-4)}`);
    setMessage('');
  };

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
          <AppText style={{ ...typography.section, flex: 1 }}>Help & Support</AppText>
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
                  &lt; 15 min SLA
                </AppText>
              </View>
              <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                Human Support Desk
              </AppText>
            </View>
            <AppText style={typography.cardTitle}>Need Urgent Booking or Account Help?</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              Reach our Cairo customer support team directly for clinic booking changes, account recovery, or Health Wallet questions.
            </AppText>
            <View style={styles.escalationActions}>
              <PrimaryButton
                label="WhatsApp Support"
                leftIcon="Send"
                onPress={handleOpenWhatsApp}
                style={{ flex: 1 }}
              />
              <SecondaryButton
                label="Priority Ticket"
                leftIcon="HelpCircle"
                onPress={() => setTicketRef(`VTL-PRI-${String(Date.now()).slice(-4)}`)}
                style={{ flex: 1 }}
              />
            </View>
          </View>

          <View style={styles.section}>
            <AppText style={typography.section}>Frequently Asked Questions</AppText>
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
                      {category}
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
                        {faq.question}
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
                        {faq.answer}
                      </AppText>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.formCard}>
            <AppText style={typography.section}>Contact Customer Support</AppText>
            <View style={styles.noticePill}>
              <Icon name="ShieldAlert" size={16} color={colors.status.warning} />
              <AppText style={{ ...typography.chip, color: colors.text.primary, flex: 1 }}>
                Customer &amp; booking support only. VETLY never offers online vet consultations—for pet health concerns, book an in-person clinic visit.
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
                      {item}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            <InputField
              label="How can we help?"
              placeholder="Describe your booking reference or account question..."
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
              label="Submit Support Request"
              leftIcon="Send"
              onPress={handleSubmitTicket}
              fullWidth
            />

            {ticketRef ? (
              <View style={styles.ticketConfirm}>
                <Icon name="CheckCircle2" size={18} color={colors.status.success} />
                <AppText style={{ ...typography.supportMedium, color: colors.status.success, flex: 1 }}>
                  Ticket {ticketRef} received. Our support team replies within 15 minutes.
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
    paddingRight: spacing.lg,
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
