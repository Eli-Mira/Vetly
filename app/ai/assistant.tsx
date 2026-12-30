import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import {
  AppText,
  Avatar,
  BottomSheet,
  Divider,
  Icon,
  PrimaryButton,
  ScreenShell,
  SecondaryButton,
  initialsFromName,
} from '@/components';
import type { MedicalRecord, PetProfile } from '@/data/canonical-dataset';
import {
  generateAiAssistantReply,
  type AiAssistantReply,
  type AiRecordExplainerCard,
  type AiTriageCard,
  type TriageSeverity,
} from '@/domain/ai-assistant';
import { isSafeInternalRoute, MAX_USER_PROMPT_LENGTH } from '@/domain/ai-guardrails';
import { localizeDataText, localizeDateLabel, localizeMetric } from '@/i18n/data-localizer';
import { translatePetLabel, translateRecordType } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  attachedRecordTitle?: string;
  card?: AiAssistantReply['card'];
  createdAt: string;
}

function severityPalette(severity: TriageSeverity) {
  if (severity === 'urgent_er') {
    return { fg: colors.status.error, bg: colors.status.errorBg };
  }
  if (severity === 'book_soon') {
    return { fg: colors.status.warning, bg: colors.status.warningBg };
  }
  return { fg: colors.status.success, bg: colors.status.successBg };
}

function compactAgeLabel(age: string) {
  return age.replace(/\s*yrs?/i, 'y').trim() || 'Pet';
}

export default function AiAssistantScreen() {
  const { petId } = useLocalSearchParams<{ petId?: string }>();
  const store = useVetlyStore();
  const isAr = store.lang === 'ar';
  const [selectedPetId, setSelectedPetId] = useState<string>(petId ?? store.pets[0]?.id ?? '');
  const pet: PetProfile | undefined = useMemo(
    () => store.pets.find((p) => p.id === selectedPetId) ?? store.pets[0],
    [store.pets, selectedPetId],
  );

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [attachedRecord, setAttachedRecord] = useState<MedicalRecord | undefined>();
  const [petPickerOpen, setPetPickerOpen] = useState(false);
  const [recordPickerOpen, setRecordPickerOpen] = useState(false);
  const [savedCardId, setSavedCardId] = useState<string | null>(null);

  const petRecords = useMemo(() => {
    if (!pet) return store.medicalRecords;
    const matching = store.medicalRecords.filter((rec) => rec.petId === pet.id);
    return matching.length > 0 ? matching : store.medicalRecords;
  }, [pet, store.medicalRecords]);

  const starterChips = useMemo(() => {
    const name = pet ? localizeDataText(store.lang, pet.name) : store.t('petFallbackName');
    if (isAr) {
      return [
        { id: 'symptom', label: `فحص عرض سريع لـ ${name}`, prompt: `أشعر بقلق على ${name}: قيء خفيف أو خمول` },
        { id: 'explain', label: 'شرح تحليل أو سجل تطعيم', prompt: `اشرح آخر سجل طبي أو تطعيم لـ ${name}`, attachFirst: true },
        { id: 'food', label: `هل الطعام ده آمن لـ ${name}؟`, prompt: `هل العنب أو الشوكولاتة أو الفراخ آمنة لـ ${name}؟` },
        { id: 'plan', label: 'خطة رعاية يومية وتطعيمات', prompt: `جهز خطة رعاية يومية وتطعيمات لـ ${name}` },
      ];
    }
    return [
      { id: 'symptom', label: 'Check a Symptom (Urgency Triage)', prompt: `Check a symptom for ${name}: mild vomiting or lethargy` },
      { id: 'explain', label: 'Explain a Lab Report or Vaccine Record', prompt: `Explain ${name}'s latest lab report or vaccine record`, attachFirst: true },
      { id: 'food', label: `Is This Food Safe for ${name}?`, prompt: `Is this food safe for ${name}? (grapes, chocolate, or chicken)` },
      { id: 'plan', label: 'Build a Daily Care & Vaccine Plan', prompt: `Build a daily care & vaccine plan for ${name}` },
    ];
  }, [pet, isAr, store.lang, store.t]);

  const handleSafeNavigate = (route: string) => {
    const target = isSafeInternalRoute(route) ? route : '/booking/new?doctorId=doc-1';
    router.push(target as Href);
  };

  const handleSendPrompt = (promptText: string, recordOverride?: MedicalRecord) => {
    if (!pet) return;
    const clean = promptText.trim().slice(0, MAX_USER_PROMPT_LENGTH);
    const recordToUse = recordOverride ?? attachedRecord;
    if (!clean && !recordToUse) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text:
        clean ||
        (isAr
          ? `اشرح السجل المرفق: ${localizeDataText(store.lang, recordToUse?.title ?? '')}`
          : `Explain attached record: ${recordToUse?.title}`),
      attachedRecordTitle: recordToUse?.title,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const reply = generateAiAssistantReply(userMsg.text, pet, store.lang, recordToUse);
    const assistantMsg: ChatMessage = {
      id: reply.id,
      sender: 'assistant',
      text: reply.text,
      card: reply.card,
      createdAt: reply.createdAt,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput('');
    setAttachedRecord(undefined);
  };

  const handleNewChat = () => {
    setMessages([]);
    setInput('');
    setAttachedRecord(undefined);
    setSavedCardId(null);
  };

  const renderTriageCard = (card: AiTriageCard) => {
    const palette = severityPalette(card.severity);
    return (
      <View style={styles.structuredCard}>
        <View style={[styles.severityPill, { backgroundColor: palette.bg }]}>
          <Icon
            name={card.severity === 'urgent_er' ? 'ShieldAlert' : card.severity === 'book_soon' ? 'AlertTriangle' : 'CheckCircle2'}
            size={15}
            color={palette.fg}
          />
          <AppText style={{ ...typography.chip, color: palette.fg, fontWeight: '700' }}>
            {card.badgeLabel}
          </AppText>
        </View>
        <AppText style={typography.cardTitle}>{card.headline}</AppText>
        <View style={styles.bulletList}>
          {card.bullets.map((bullet) => (
            <View key={bullet} style={styles.bulletRow}>
              <Icon name="Check" size={15} color={colors.brand.primary} />
              <AppText style={{ ...typography.support, color: colors.text.secondary, flex: 1 }}>
                {bullet}
              </AppText>
            </View>
          ))}
        </View>
        {card.redFlags.length > 0 ? (
          <View style={styles.redFlagBox}>
            <AppText style={{ ...typography.chip, color: colors.status.error, fontWeight: '700' }}>
              {isAr ? 'علامات تستدعي الطوارئ' : 'Watch for Red Flags'}
            </AppText>
            {card.redFlags.map((flag) => (
              <AppText key={flag} style={{ ...typography.chip, color: colors.text.primary }}>
                {flag}
              </AppText>
            ))}
          </View>
        ) : null}
        <PrimaryButton
          label={card.actionLabel}
          leftIcon={card.severity === 'urgent_er' ? 'MapPin' : 'Calendar'}
          onPress={() => handleSafeNavigate(card.actionRoute)}
          fullWidth
        />
      </View>
    );
  };

  const renderRecordExplainerCard = (cardId: string, card: AiRecordExplainerCard) => {
    const isSaved = savedCardId === cardId;
    return (
      <View style={styles.structuredCard}>
        <View style={styles.recordHeaderRow}>
          <View style={styles.recordIconWrap}>
            <Icon name="FileText" size={18} color={colors.brand.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText style={typography.cardTitle}>
              {localizeDataText(store.lang, card.recordTitle)}
            </AppText>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              {localizeDataText(store.lang, card.clinic)}
            </AppText>
          </View>
        </View>

        <AppText style={{ ...typography.support, color: colors.text.primary }}>
          {localizeDataText(store.lang, card.plainSummary)}
        </AppText>

        <Divider />

        <AppText style={typography.supportMedium}>
          {isAr ? '3 أسئلة جاهزة تسألها لطبيبك البيطري' : '3 Questions to Ask Your Vet'}
        </AppText>
        <View style={styles.bulletList}>
          {card.questionsForVet.map((q, idx) => (
            <View key={q} style={styles.bulletRow}>
              <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
                {idx + 1}.
              </AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary, flex: 1 }}>
                {q}
              </AppText>
            </View>
          ))}
        </View>

        <SecondaryButton
          label={
            isSaved
              ? isAr
                ? 'تم حفظ الأسئلة لزيارتك القادمة'
                : 'Saved Questions to Next Booking'
              : isAr
                ? 'حفظ الأسئلة لزيارتك القادمة'
                : 'Save Questions to Next Booking'
          }
          leftIcon={isSaved ? 'Check' : 'Calendar'}
          success={isSaved}
          onPress={() => {
            store.saveVetQuestionsForBooking(card.questionsForVet);
            setSavedCardId(cardId);
          }}
          fullWidth
        />
      </View>
    );
  };

  const showCharCounter = input.length >= 800;

  return (
    <ScreenShell
      noPadding
      rtl={store.isRTL}
      footer={
        <View style={styles.composerWrap}>
          {attachedRecord ? (
            <View style={styles.attachedPill}>
              <Icon name="FileText" size={15} color={colors.brand.primary} />
              <AppText style={{ ...typography.chip, color: colors.brand.primary, flex: 1 }} numberOfLines={1}>
                {isAr
                  ? `مرفق: ${localizeDataText(store.lang, attachedRecord.title)}`
                  : `Attached: ${attachedRecord.title}`}
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isAr ? 'إزالة السجل المرفق' : 'Remove attached record'}
                onPress={() => setAttachedRecord(undefined)}
                style={styles.removeAttachButton}
              >
                <Icon name="X" size={15} color={colors.brand.primary} />
              </Pressable>
            </View>
          ) : null}
          <View style={styles.inputBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isAr ? 'إرفاق سجل من المحفظة الصحية' : 'Attach Health Wallet record'}
              onPress={() => setRecordPickerOpen(true)}
              style={styles.iconActionButton}
            >
              <Icon name="Paperclip" size={20} color={colors.brand.primary} />
            </Pressable>
            <TextInput
              value={input}
              onChangeText={(text) => setInput(text.slice(0, MAX_USER_PROMPT_LENGTH))}
              maxLength={MAX_USER_PROMPT_LENGTH}
              placeholder={
                isAr
                  ? `اسأل عن رعاية ${pet ? localizeDataText(store.lang, pet.name) : 'حيوانك الأليف'}...`
                  : `Ask about ${pet?.name ?? 'your pet'}...`
              }
              placeholderTextColor={colors.text.secondary}
              style={[
                styles.textInput,
                isAr ? { textAlign: 'right', writingDirection: 'rtl' } : undefined,
              ]}
              returnKeyType="send"
              onSubmitEditing={() => handleSendPrompt(input)}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isAr ? 'إرسال الرسالة' : 'Send message'}
              onPress={() => handleSendPrompt(input)}
              disabled={!input.trim() && !attachedRecord}
              style={({ pressed }) => [
                styles.sendButton,
                (!input.trim() && !attachedRecord) && styles.sendButtonDisabled,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Icon name="Send" size={18} color={colors.text.inverse} flipInRTL />
            </Pressable>
          </View>
          {showCharCounter ? (
            <AppText
              style={{
                ...typography.chip,
                color: input.length >= MAX_USER_PROMPT_LENGTH ? colors.status.warning : colors.text.secondary,
                alignSelf: 'flex-end',
              }}
            >
              {input.length} / {MAX_USER_PROMPT_LENGTH}
            </AppText>
          ) : null}
        </View>
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={store.t('back')}
          onPress={() => router.back()}
          style={styles.headerButton}
        >
          <Icon name="ChevronLeft" size={22} flipInRTL />
        </Pressable>

        <View style={{ flex: 1, gap: 2 }}>
          <AppText style={typography.cardTitle} numberOfLines={1}>
            {isAr ? 'مساعد رعاية VETLY' : 'VETLY Care Assistant'}
          </AppText>
          {pet ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isAr ? 'تبديل الحيوان الأليف' : 'Switch active pet context'}
              onPress={() => setPetPickerOpen(true)}
              style={styles.petContextPill}
            >
              <Icon name={pet.type === 'Cat' ? 'Cat' : 'Dog'} size={13} color={colors.brand.primary} />
              <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }} numberOfLines={1}>
                {localizeDataText(store.lang, pet.name)} · {translatePetLabel(store.lang, pet.type)}
                {isAr ? '، ' : ', '}
                {isAr ? localizeMetric(store.lang, pet.age) : compactAgeLabel(pet.age)}
              </AppText>
              <Icon name="ChevronDown" size={13} color={colors.brand.primary} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isAr ? 'محادثة جديدة' : 'New Chat'}
          onPress={handleNewChat}
          style={styles.newChatButton}
        >
          <Icon name="RotateCcw" size={16} color={colors.brand.primary} />
          <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
            {isAr ? 'محادثة جديدة' : 'New Chat'}
          </AppText>
        </Pressable>
      </View>

      {/* Protected Shield Top Strip */}
      <View style={styles.disclaimerStrip}>
        <Icon name="ShieldCheck" size={15} color={colors.brand.primary} />
        <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600', flex: 1 }}>
          {isAr
            ? 'دليل رعاية آمن لحيوانك · للزيارات الفعلية بالعيادات فقط'
            : 'Protected Pet Care Guide · In-Person Clinics Only'}
        </AppText>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.chatContent}
      >
        {/* Warm Encouraging Welcome Card + Starter Chips */}
        <View style={styles.starterSection}>
          <View style={styles.introBanner}>
            <View style={styles.welcomeIconWrap}>
              <Icon name="Heart" size={20} color={colors.brand.primary} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <AppText style={typography.cardTitle}>
                {isAr
                  ? `أهلاً بك! برافو على اهتمامك بـ ${pet ? localizeDataText(store.lang, pet.name) : 'حيوانك الأليف'}`
                  : `You're doing great looking out for ${pet?.name ?? 'your pet'}!`}
              </AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                {isAr
                  ? 'أنا هنا أساعدك بخطوات هادئة وواضحة: فحص أمان الأكل، شرح سجلات المحفظة الصحية، وتوجيهك لأقرب عيادة بيطرية موثقة.'
                  : 'Ask anything about food safety, Health Wallet records, or everyday care routines—always calmly guided toward trusted in-person clinics.'}
              </AppText>
            </View>
          </View>

          <View style={styles.starterGrid}>
            {starterChips.map((chip) => (
              <Pressable
                key={chip.id}
                accessibilityRole="button"
                onPress={() => {
                  if (chip.attachFirst) {
                    const firstRec = petRecords[0];
                    handleSendPrompt(chip.prompt, firstRec);
                  } else {
                    handleSendPrompt(chip.prompt);
                  }
                }}
                style={({ pressed }) => [styles.starterChip, pressed && { opacity: 0.85 }]}
              >
                <Icon name="Sparkles" size={15} color={colors.brand.primary} />
                <AppText style={{ ...typography.supportMedium, color: colors.brand.primary, flex: 1 }}>
                  {chip.label}
                </AppText>
                <Icon name="ChevronRight" size={16} color={colors.brand.primary} flipInRTL />
              </Pressable>
            ))}
          </View>
        </View>

        {/* Messages */}
        {messages.map((msg) => {
          if (msg.sender === 'user') {
            return (
              <View key={msg.id} style={styles.userBubbleWrap}>
                <View style={styles.userBubble}>
                  {msg.attachedRecordTitle ? (
                    <View style={styles.userAttachment}>
                      <Icon name="FileText" size={13} color={colors.brand.lavenderSoft} />
                      <AppText style={{ ...typography.chip, color: colors.brand.lavenderSoft }}>
                        {localizeDataText(store.lang, msg.attachedRecordTitle)}
                      </AppText>
                    </View>
                  ) : null}
                  <AppText style={{ ...typography.body, color: colors.text.inverse }}>{msg.text}</AppText>
                  <AppText style={{ ...typography.chip, color: colors.brand.lavenderSoft, alignSelf: 'flex-end' }}>
                    {msg.createdAt}
                  </AppText>
                </View>
              </View>
            );
          }

          return (
            <View key={msg.id} style={styles.assistantGroup}>
              <View style={styles.assistantBubble}>
                <AppText style={{ ...typography.body, color: colors.text.primary }}>{msg.text}</AppText>
                <AppText style={{ ...typography.chip, color: colors.text.secondary }}>{msg.createdAt}</AppText>
              </View>
              {msg.card?.kind === 'triage' ? renderTriageCard(msg.card) : null}
              {msg.card?.kind === 'record_explainer'
                ? renderRecordExplainerCard(msg.id, msg.card)
                : null}
            </View>
          );
        })}
      </ScrollView>

      {/* Active Pet Switcher BottomSheet */}
      <BottomSheet
        visible={petPickerOpen}
        onClose={() => setPetPickerOpen(false)}
        title={store.t('aiSelectPetTitle')}
      >
        {store.pets.map((item) => {
          const active = item.id === pet?.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                setSelectedPetId(item.id);
                setPetPickerOpen(false);
              }}
              style={[styles.pickerRow, active && styles.pickerRowActive]}
            >
              <Avatar uri={item.imageUrl} initials={initialsFromName(item.name)} size={40} />
              <View style={{ flex: 1 }}>
                <AppText style={typography.bodyMedium}>
                  {localizeDataText(store.lang, item.name)}
                </AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {translatePetLabel(store.lang, item.type)} · {localizeDataText(store.lang, item.breed)} ·{' '}
                  {localizeMetric(store.lang, item.age)}
                </AppText>
              </View>
              {active ? <Icon name="Check" size={18} color={colors.brand.primary} /> : null}
            </Pressable>
          );
        })}
      </BottomSheet>

      {/* Health Wallet Record Picker BottomSheet */}
      <BottomSheet
        visible={recordPickerOpen}
        onClose={() => setRecordPickerOpen(false)}
        title={store.t('aiAttachRecordTitle')}
      >
        {petRecords.length === 0 ? (
          <AppText style={{ ...typography.support, color: colors.text.secondary }}>
            {isAr
              ? 'لا توجد سجلات طبية محفوظة بعد. امسح سجلاً من المحفظة الصحية أولاً.'
              : 'No medical records saved yet. Scan a record in Pet Health Wallet first.'}
          </AppText>
        ) : (
          petRecords.map((rec) => (
            <Pressable
              key={rec.id}
              accessibilityRole="button"
              onPress={() => {
                setAttachedRecord(rec);
                setRecordPickerOpen(false);
              }}
              style={styles.pickerRow}
            >
              <View style={styles.recordIconWrap}>
                <Icon name="FileText" size={18} color={colors.brand.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={typography.bodyMedium}>
                  {localizeDataText(store.lang, rec.title)}
                </AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {translateRecordType(store.lang, rec.type)} · {localizeDateLabel(store.lang, rec.date)} ·{' '}
                  {localizeDataText(store.lang, rec.clinic)}
                </AppText>
              </View>
              <Icon name="Plus" size={18} color={colors.brand.primary} />
            </Pressable>
          ))
        )}
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  headerButton: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  petContextPill: {
    alignSelf: 'flex-start',
    minHeight: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.brand.lavenderSoft,
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
  },
  newChatButton: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.chip,
  },
  disclaimerStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.brand.lavenderSoft,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  chatContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  starterSection: {
    gap: spacing.md,
  },
  introBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: colors.surface.card,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    padding: spacing.lg,
  },
  welcomeIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starterGrid: {
    gap: spacing.sm,
  },
  starterChip: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface.card,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  userBubbleWrap: {
    alignItems: 'flex-end',
  },
  userBubble: {
    maxWidth: '86%',
    backgroundColor: colors.brand.primary,
    borderRadius: radii.card,
    padding: spacing.md,
    gap: spacing.xs,
  },
  userAttachment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  assistantGroup: {
    gap: spacing.sm,
  },
  assistantBubble: {
    maxWidth: '92%',
    backgroundColor: colors.surface.card,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    padding: spacing.md,
    gap: spacing.xs,
  },
  structuredCard: {
    backgroundColor: colors.surface.card,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    padding: spacing.lg,
    gap: spacing.md,
  },
  severityPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  bulletList: {
    gap: spacing.xs,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  redFlagBox: {
    backgroundColor: colors.status.errorBg,
    borderRadius: radii.input,
    padding: spacing.md,
    gap: spacing.xs,
  },
  recordHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  recordIconWrap: {
    width: 38,
    height: 38,
    borderRadius: radii.chip,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerWrap: {
    backgroundColor: colors.surface.card,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    padding: spacing.md,
    gap: spacing.xs,
  },
  attachedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.brand.lavenderSoft,
    borderRadius: radii.chip,
    paddingStart: spacing.sm,
  },
  removeAttachButton: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  iconActionButton: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.input,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.bg,
    paddingHorizontal: spacing.md,
    ...typography.body,
    color: colors.text.primary,
  },
  sendButton: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.input,
    backgroundColor: colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.45,
  },
  pickerRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.bg,
  },
  pickerRowActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
});
