import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Icon, ScreenShell } from '@/components';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const SECTIONS = [
  {
    title: '1. Controller & Scope (Egypt PDPL Law No. 151 of 2020)',
    body: 'This Privacy Policy explains how VETLY ("we", "us") processes personal data in compliance with the Egyptian Personal Data Protection Law No. 151 of 2020 and applicable international privacy principles. Operator: [PLACEHOLDER: Legal Entity Name in Egypt], registered at [PLACEHOLDER: Registered Business Address in Egypt].',
  },
  {
    title: '2. Actual Data Collected (Codebase-Verified)',
    body: 'Based strictly on the active VETLY application codebase, we process only the information you enter directly inside the app:\n- Account & Profile: full name, Egyptian mobile number (+20), email address, optional gender, and avatar reference.\n- Location & Saved Addresses: selected governorate/district (e.g., Sheikh Zayed, Giza) and user-saved street/building addresses. VETLY does NOT perform continuous 24/7 background GPS tracking.\n- Pet Profiles & Health Wallet: pet name, species, breed, date of birth, weight history, allergies, conditions, vaccination records, scanned document fields, care reminders, and caregiver check-in logs.\n- Bookings & Activity: physical clinic appointments, reviews, favorites, recent searches, and app preferences (language EN/AR, alert toggles).',
  },
  {
    title: '3. Local Storage, Security & Device Permissions',
    body: '- Authentication Token: stored exclusively in hardware-backed native storage via expo-secure-store (Apple Keychain / Android Keystore) under key "vetly.auth.token" (memory-only fallback during web QA preview). Auth tokens are never stored in AsyncStorage.\n- App State: non-sensitive app data is stored locally on your device via @react-native-async-storage/async-storage under key "vetly_state_v2".\n- Cookies & Trackers: zero advertising cookies, zero behavioral analytics SDKs, and zero third-party ad trackers.\n- Permissions (Just-in-Time): Camera & Photo Library are requested only when scanning/uploading a pet photo or veterinary record; When-In-Use Location is used only to search nearby physical clinics.',
  },
  {
    title: '4. Purpose & Legal Basis (Explicit Consent)',
    body: 'We process your data strictly on your explicit consent and to deliver requested features: booking in-person physical veterinary appointments (0 EGP owner booking fee), maintaining your Pet Health Wallet, running local care reminders and anti-double-dose checks, and enabling user-initiated caregiver sharing or 1-Tap Vet Transfer packs.',
  },
  {
    title: '5. Third-Party Sharing & Cross-Border Transfers',
    body: '- No third-party payment gateways, cloud analytics, crash-reporting, or ad-network SDKs are active in this build. Consultation fees (EGP) are paid directly at the physical veterinary clinic.\n- User-Initiated External Actions: tapping "Share via WhatsApp" or "Contact Clinic" opens your device dialer (tel:) or WhatsApp (wa.me) only at your direct action. Non-PII sample photography loads over HTTPS from Unsplash (no user or pet data is sent).\n- Any future cross-border data transfer will occur only with your explicit consent and in accordance with Law No. 151 of 2020 safeguards.',
  },
  {
    title: '6. Data Retention & Deletion',
    body: 'Your data remains on your device while you use VETLY (including Guest-First Mode). You may export your complete data as JSON or permanently wipe your auth token and local device state anytime inside Settings -> Privacy & Account -> Delete Account (and uninstalling the app removes all residual OS sandbox storage).',
  },
  {
    title: '7. Your Rights Under Egyptian Law No. 151 of 2020',
    body: 'Under Egyptian Personal Data Protection Law No. 151 of 2020, you have the right to:\n- Know and access all personal data held about you.\n- Correct, update, or complete inaccurate data (Edit Profile & Pet Profile).\n- Withdraw consent at any time without affecting prior lawful processing.\n- Erase/delete your personal data (Settings -> Delete Account).\n- Export your user-owned data in portable JSON format (Settings -> Export My Data).\n- Object to direct marketing or automated profiling (none is performed).',
  },
  {
    title: '8. Contact & Data Protection Officer',
    body: 'For privacy requests or rights inquiries under Law No. 151 of 2020:\nEntity: [PLACEHOLDER: Legal Entity Name in Egypt]\nAddress: [PLACEHOLDER: Registered Business Address in Egypt]\nPrivacy Email: [PLACEHOLDER: Data Protection Contact Email (e.g., elimirabuilds@gmail.com)]',
  },
];

const SECTIONS_AR = [
  {
    title: '1. المتحكم في البيانات ونطاق التطبيق (قانون حماية البيانات الشخصية المصري رقم 151 لسنة 2020)',
    body: 'توضح سياسة الخصوصية هذه كيفية معالجة تطبيق VETLY («نحن») لبياناتك الشخصية بما يتوافق مع قانون حماية البيانات الشخصية المصري رقم 151 لسنة 2020 ومبادئ الخصوصية الدولية المعمول بها. جهة التشغيل: [PLACEHOLDER: Legal Entity Name in Egypt]، الكائن مقرها في [PLACEHOLDER: Registered Business Address in Egypt].',
  },
  {
    title: '2. البيانات الفعلية التي يتم جمعها (موثقة من الكود البرمجي)',
    body: 'استناداً بدقة إلى الكود الفعلي لتطبيق VETLY، نعالج فقط البيانات التي تدخلها مباشرة داخل التطبيق:\n- الحساب والملف الشخصي: الاسم الكامل، رقم الهاتف المصري (+20)، البريد الإلكتروني، النوع (اختياري)، ومرجع الصورة الشخصية.\n- الموقع والعناوين المحفوظة: المحافظة/المنطقة المختارة (مثل الشيخ زايد، الجيزة) وعناوين الشارع/المبنى التي تحفظها بنفسك. لا يقوم VETLY أبداً بتتبع GPS مستمر في الخلفية على مدار الساعة.\n- ملفات الحيوانات والمحفظة الصحية: اسم الحيوان، النوع، السلالة، تاريخ الميلاد، سجل الوزن، الحساسية، الحالات الطبية، سجل التطعيمات، حقول المستندات الممسوحة ضوئياً، تذكيرات الرعاية، وسجل متابعة الأوصياء.\n- الحجوزات والنشاط: مواعيد العيادات الفعلية، التقييمات، المفضلة، عمليات البحث الأخيرة، وتفضيلات التطبيق (اللغة EN/AR وتنبيهات الرعاية).',
  },
  {
    title: '3. التخزين المحلي والأمان وأذونات الجهاز',
    body: '- رمز المصادقة (Auth Token): يُخزّن حصراً داخل وحدة الأمان العتادية بالجهاز عبر expo-secure-store (Apple Keychain / Android Keystore) تحت المفتاح "vetly.auth.token" (مع حفظ مؤقت في الذاكرة فقط في معاينة الويب). لا تُخزّن رموز الدخول أبداً في AsyncStorage.\n- حالة التطبيق: تُحفظ البيانات غير الحساسة محلياً على جهازك عبر @react-native-async-storage/async-storage تحت المفتاح "vetly_state_v2".\n- ملفات التتبع والإعلانات: صفر ملفات تتبع إعلانية، صفر أدوات تحليل سلوكي، وصفر شبكات إعلانات لطرف ثالث.\n- الأذونات عند الحاجة فقط: يُطلب إذن الكاميرا/المعرض فقط عند مسح سجل بيطري أو إضافة صورة حيوانك؛ ويُستخدم الموقع أثناء الاستخدام فقط للبحث عن العيادات القريبة.',
  },
  {
    title: '4. الغرض والأساس القانوني (الموافقة الصريحة)',
    body: 'نعالج بياناتك استناداً إلى موافقتك الصريحة ولتقديم الميزات التي تطلبها: حجز المواعيد الفعلية داخل العيادات البيطرية (0 EGP رسوم حجز على المالك)، حفظ المحفظة الصحية لحيوانك، تشغيل تذكيرات الرعاية ومنع تكرار الجرعات، وتمكين مشاركة الأوصياء أو نقل الملف للطبيب بضغطة واحدة بناءً على طلبك.',
  },
  {
    title: '5. المشاركة مع أطراف ثالثة ونقل البيانات عبر الحدود',
    body: '- لا توجد بوابات دفع إلكتروني أو أدوات تحليلات سحابية أو تقارير أعطال أو شبكات إعلانية مفعّلة في هذا الإصدار. تُسدّد رسوم الكشف (EGP) مباشرة داخل العيادة البيطرية.\n- الإجراءات الخارجية التي يبدأها المستخدم: عند الضغط على «مشاركة عبر واتساب» أو «الاتصال بالعيادة» يُفتح تطبيق الهاتف (tel:) أو واتساب (wa.me) بإرادتك المباشرة فقط. تُحمّل الصور التوضيحية غير الشخصية عبر HTTPS من Unsplash دون إرسال أي بيانات مستخدم أو حيوان.\n- أي نقل مستقبلي للبيانات عبر الحدود لن يتم إلا بموافقتك الصريحة ووفق ضمانات القانون المصري رقم 151 لسنة 2020.',
  },
  {
    title: '6. الاحتفاظ بالبيانات وحذفها',
    body: 'تبقى بياناتك على جهازك طوال فترة استخدامك لـ VETLY (بما في ذلك وضع الضيف). يمكنك تصدير جميع بياناتك بصيغة JSON أو مسح رمز الدخول والبيانات المحلية نهائياً في أي وقت من الإعدادات ← الخصوصية والبيانات ← حذف الحساب (كما يزيل إلغاء تثبيت التطبيق جميع البيانات المتبقية).',
  },
  {
    title: '7. حقوقك بموجب القانون المصري رقم 151 لسنة 2020',
    body: 'يمنحك قانون حماية البيانات الشخصية المصري رقم 151 لسنة 2020 الحق في:\n- العلم والوصول إلى جميع البيانات الشخصية المحتفظ بها عنك.\n- تصحيح أو تحديث أو إكمال البيانات غير الدقيقة (تعديل الحساب وملف الحيوان).\n- سحب الموافقة في أي وقت دون التأثير على مشروعية المعالجة السابقة.\n- محو وحذف بياناتك الشخصية نهائياً (الإعدادات ← حذف الحساب).\n- تصدير بياناتك بصيغة JSON قابلة للنقل (الإعدادات ← تصدير بياناتي).\n- الاعتراض على التسويق المباشر أو التنميط الآلي (لا يتم تنفيذ أي منهما).',
  },
  {
    title: '8. التواصل ومسؤول حماية البيانات',
    body: 'لطلبات الخصوصية أو ممارسة حقوقك بموجب القانون رقم 151 لسنة 2020:\nالجهة: [PLACEHOLDER: Legal Entity Name in Egypt]\nالعنوان: [PLACEHOLDER: Registered Business Address in Egypt]\nبريد حماية البيانات: [PLACEHOLDER: Data Protection Contact Email (e.g., elimirabuilds@gmail.com)]',
  },
];

export default function PrivacyPolicyScreen() {
  const store = useVetlyStore();
  const sections = store.lang === 'ar' ? SECTIONS_AR : SECTIONS;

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
        <AppText style={typography.section}>{store.t('privacyPolicy')}</AppText>
        <View style={{ width: layout.minTouchTarget }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.banner}>
          <Icon name="ShieldCheck" size={20} color={colors.brand.primary} />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText style={typography.cardTitle}>
              {store.isRTL ? 'قانون حماية البيانات المصري (رقم 151 لسنة 2020)' : 'Egyptian PDPL (Law No. 151 of 2020)'}
            </AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {store.isRTL
                ? 'إفصاح موثق من الكود · آخر تحديث 26 ديسمبر 2026'
                : 'Codebase-verified disclosure · Last updated 26 December 2026'}
            </AppText>
          </View>
        </View>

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
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.brand.lavenderSoft,
    borderRadius: radii.card,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.brand.lavender,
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
