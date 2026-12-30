import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Icon, ScreenShell } from '@/components';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const TERMS_SECTIONS = [
  {
    title: '1. Scope of Service (In-Person Clinic Visits Only)',
    body: 'VETLY connects pet owners with licensed veterinarians and veterinary clinics in Egypt exclusively for physical, in-person clinic appointments. VETLY does not provide video consultations, voice calls, remote medical diagnoses, or online prescription services.',
  },
  {
    title: '2. Free Core Promise & Transparent EGP Pricing',
    body: 'Core booking, Pet Health Wallet, AI/OCR record scanning, 1-Tap Vet Transfer, Passive QR Pet ID, Care Reminders, and Family/Sitter Sharing carry a 0 EGP platform booking fee for pet owners. Clinic consultation fees are displayed transparently in EGP and settled directly at the clinic.',
  },
  {
    title: '3. AI Care Assistant Disclaimer',
    body: 'The VETLY AI Care Assistant provides general pet care education, plain-language record summaries, and urgency triage guidance only. It is NOT a medical diagnosis, veterinary consultation, or dosing instruction. Always consult a licensed veterinarian in person for clinical decisions.',
  },
  {
    title: '4. User Content & Pet Health Ownership',
    body: 'You retain 100% ownership of all pet profiles, vaccination records, scanned receipts, and notes stored in VETLY. You may export or delete your data at any time from Settings.',
  },
  {
    title: '5. Governing Law & Contact',
    body: 'These Terms are governed by the laws of the Arab Republic of Egypt. Operator: [PLACEHOLDER: Legal Entity Name in Egypt], [PLACEHOLDER: Registered Business Address in Egypt], Contact: [PLACEHOLDER: Support & Legal Email (e.g., elimirabuilds@gmail.com)].',
  },
];

const TERMS_SECTIONS_AR = [
  {
    title: '1. نطاق الخدمة (زيارات العيادات الفعلية فقط)',
    body: 'يربط تطبيق VETLY أصحاب الحيوانات الأليفة بالأطباء والعيادات البيطرية المرخصة في مصر حصراً لحجز المواعيد الفعلية الحضورية داخل العيادة. لا يقدم VETLY استشارات فيديو أو مكالمات صوتية طبية أو تشخيصات عن بُعد أو صرف روشتات أونلاين.',
  },
  {
    title: '2. الوعد الأساسي المجاني والتسعير الشفاف بالجنيه المصري (EGP)',
    body: 'الحجز الأساسي، والمحفظة الصحية للحيوان، ومسح السجلات بالذكاء الاصطناعي/OCR، ونقل الملف للطبيب بضغطة واحدة، وبطاقة QR التعريفية، وتذكيرات الرعاية، ومشاركة العائلة والأوصياء مجانية بالكامل برسم حجز 0 EGP على المالك. تُعرض رسوم الكشف بوضوح بعملة EGP وتُسدّد مباشرة داخل العيادة.',
  },
  {
    title: '3. إخلاء مسؤولية مساعد الرعاية الذكي (AI)',
    body: 'يقدم مساعد رعاية VETLY الذكي إرشادات عامة للعناية بالحيوانات، وشرحاً مبسطاً للسجلات، وتقييماً أولياً لدرجة الاستعجال فقط. لا يُعد ذلك تشخيصاً طبياً أو استشارة بيطرية أو وصفة جرعات دوائية. استشر دائماً طبيباً بيطرياً مرخصاً حضورياً لأي قرار علاجي.',
  },
  {
    title: '4. محتوى المستخدم وملكية السجل الصحي للحيوان',
    body: 'تحتفظ بملكية كاملة بنسبة 100% لجميع ملفات حيواناتك، وسجلات التطعيم، والإيصالات الممسوحة، والملاحظات المحفوظة في VETLY. يمكنك تصدير بياناتك أو حذفها في أي وقت من الإعدادات.',
  },
  {
    title: '5. القانون الحاكم وبيانات التواصل',
    body: 'تخضع هذه الشروط لقوانين جمهورية مصر العربية. جهة التشغيل: [PLACEHOLDER: Legal Entity Name in Egypt]، [PLACEHOLDER: Registered Business Address in Egypt]، التواصل: [PLACEHOLDER: Support & Legal Email (e.g., elimirabuilds@gmail.com)].',
  },
];

export default function TermsScreen() {
  const store = useVetlyStore();
  const sections = store.lang === 'ar' ? TERMS_SECTIONS_AR : TERMS_SECTIONS;

  return (
    <ScreenShell noPadding rtl={store.isRTL}>
      <View style={styles.header}>
        <Pressable
          style={styles.backBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={store.t('back')}
        >
          <Icon name="ChevronLeft" size={22} flipInRTL />
        </Pressable>
        <AppText style={typography.section}>{store.t('termsOfService')}</AppText>
        <View style={{ width: layout.minTouchTarget }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {sections.map((sec) => (
          <View key={sec.title} style={styles.card}>
            <AppText style={typography.cardTitle}>{sec.title}</AppText>
            <AppText style={styles.body}>{sec.body}</AppText>
          </View>
        ))}
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  backBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.full,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  card: {
    backgroundColor: colors.surface.card,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  body: {
    ...typography.body,
    color: colors.text.secondary,
  },
});
