export const APP_VERSION = '2.6.0';

export interface ChangelogRelease {
  version: string;
  date: string;
  title: string;
  titleAr: string;
  highlights: string[];
  highlightsAr: string[];
}

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: '2.6.0',
    date: 'January 2027',
    title: 'Real Phone Camera OCR, Live Google Maps, Full-Card Clinics & Purple Tabs',
    titleAr: 'مسح حقيقي بالكاميرا، خرائط جوجل المباشرة، بطاقات عيادات كاملة وتبويبات بنفسجية',
    highlights: [
      'Real live phone camera + on-device ML Kit OCR to scan prescriptions, vaccine stickers, lab reports & receipts directly from your camera or gallery',
      'Built-in live interactive Google Maps with real Egypt clinic GPS pins and one-tap Google Maps directions',
      'Full-card tap on Veterinary Clinics with sleek non-interactive Open Now status indicators',
      'More circular, deeper Paw Purple Home hero rolled out across Search, Bookings, My Pets, Profile & Login + custom branded VETLY AI icon',
    ],
    highlightsAr: [
      'كاميرا هاتف حقيقية وقراءة نصوص OCR مباشرة على الجهاز للروشتات وملصقات التطعيم والتحاليل والفواتير من الكاميرا أو المعرض',
      'خرائط جوجل التفاعلية المباشرة داخل التطبيق بإحداثيات عيادات مصر الفعلية وفتح الاتجاهات بضغطة واحدة',
      'إمكانية الضغط على أي مكان في بطاقة العيادة البيطرية مع مؤشر حالة مفتوح الآن أنيق وغير قابل للنقر',
      'ترويسة بنفسجية أكثر استدارة وعمقاً في الرئيسية وتعميمها على البحث والحجوزات وحيواناتي والملف الشخصي وتسجيل الدخول مع أيقونة VETLY AI المخصصة',
    ],
  },
  {
    version: '2.5.1',
    date: 'January 2027',
    title: 'Purple Home & SignUp Heroes, Light OCR Studio & Edit Profile Fix',
    titleAr: 'واجهة بنفسجية للرئيسية وإنشاء الحساب، ماسح نهاري وإصلاح أزرار الملف الشخصي',
    highlights: [
      'New Paw Purple curved hero header on Home with straddling search bar and seamless light status bar',
      'Smart Document Scanner (OCR) switched to crisp Light Mode with 44px touch targets and unobstructed scan guides',
      'Fixed Edit Profile Cancel & Save Changes buttons in a pinned bottom bar across all Android screen sizes',
      'Redesigned Create Account upper hero with aligned Egyptian +20 phone field, Mail icons, WCAG AA contrast & live in-app updates',
    ],
    highlightsAr: [
      'ترويسة بنفسجية منحنية جديدة في الرئيسية مع شريط بحث متداخل وشريط حالة متناسق',
      'تحويل ماسح المستندات الذكي (OCR) إلى الوضع النهاري الواضح بأزرار مريحة ودليل مسح غير محجوب',
      'إصلاح ظهور زري إلغاء وحفظ التغييرات في شريط سفلي ثابت داخل تعديل الملف الشخصي على كل مقاسات أندرويد',
      'تطوير الجزء العلوي لإنشاء الحساب ومحاذاة رقم الهاتف المصري (+20) وأيقونات البريد وتباين أفضل وتحديثات فورية داخل التطبيق',
    ],
  },
  {
    version: '2.5.0',
    date: 'December 2026',
    title: 'Smart Scanner Redesign, Visual Polish & Complete Arabic',
    titleAr: 'تصميم جديد للماسح الذكي، تحسينات بصرية وتعريب شامل',
    highlights: [
      'Redesigned Smart Document Scanner (OCR) with animated scan guide, adaptive framing & sleek structured review',
      'Unified Paw Purple favorite hearts, clean outline Edit icons, soft light-purple Add Pet button & crisp haptics',
      'Floating VETLY AI chat icon on Home alongside a cleaner, Egypt-focused Home layout',
      'Seamless matching Android navigation bar & near 1:1 complete Arabic translation across the app',
    ],
    highlightsAr: [
      'إعادة تصميم ماسح المستندات الذكي (OCR) بدليل مسح متحرك وإطار متكيف وشاشة مراجعة أنيقة ومنظمة',
      'توحيد قلوب المفضلة باللون البنفسجي الرسمي، أيقونات تعديل بإطار واضح، زر إضافة حيوان أليف بلون بنفسجي هادئ واهتزازات لمسية سلسة',
      'أيقونة دردشة VETLY AI العائمة في الرئيسية مع تصميم أنظف وأكثر تركيزاً على العيادات في مصر',
      'شريط تنقل متناسق بالكامل على أندرويد وترجمة عربية شاملة تقارب 100% في جميع الشاشات',
    ],
  },
  {
    version: '2.4.0',
    date: 'December 2026',
    title: 'Signed OTA Updates, Family Guardians & Full Arabic RTL',
    titleAr: 'تحديثات موقّعة رقمياً، أوصياء العائلة وتعريب كامل',
    highlights: [
      'End-to-end RSA code-signed in-app updates with automatic crash rollback and localized EN/AR notices',
      'Warmer Family Guardians naming (Primary Guardian, Family Guardian, Guest Sitter) across shared pet care',
      'Complete Arabic RTL across every screen, modal, chevron, booking stepper, and Egyptian phone validation',
      'Deep security hardening: idempotent bookings, optimistic favorite sync, and zero-PII daily encrypted backups',
    ],
    highlightsAr: [
      'تحديثات داخل التطبيق موقّعة رقمياً بشهادة RSA مع استرجاع تلقائي آمن وإشعارات واضحة بالعربية والإنجليزية',
      'تسميات عائلية دافئة (الوصي الرئيسي، وصي عائلي، مرافق ضيف) لمشاركة رعاية الحيوانات الأليفة',
      'تعريب ومحاذاة RTL شاملة لكل الشاشات والنوافذ وأيقونات الرجوع وخطوات الحجز والتحقق من الهاتف المصري',
      'حماية أمنية متقدمة: حجوزات محمية ضد التكرار، تفاعل فوري للمفضلة، ونسخ احتياطي يومي مشفّر',
    ],
  },
  {
    version: '2.3.0',
    date: 'December 2026',
    title: 'Seamless In-App Updates & Visual Polish',
    titleAr: 'تحديثات فورية داخل التطبيق وتحسينات بصرية',
    highlights: [
      'Seamless in-app over-the-air updates with localized English & Arabic notifications—install directly inside VETLY with no external downloads',
      'Crisp white VETLY logo on the splash reveal screen for sharper brand contrast',
      'Completed booking View Details moved inside the card alongside flush Main Services alignment',
      'Consistent bottom-navigation active indicator and smooth Pet Profile sticky header',
    ],
    highlightsAr: [
      'تحديثات فورية مباشرة داخل التطبيق مع إشعارات بلغة المستخدم المختارة (العربية أو الإنجليزية) بدون تحميل ملفات خارجية',
      'شعار VETLY الأبيض الواضح على شاشة البداية لتباين وأناقة أعلى',
      'نقل زر عرض التفاصيل داخل بطاقة الحجوزات المكتملة ومحاذاة دقيقة لقسم الخدمات الرئيسية',
      'مؤشر نشط متناسق لشريط التنقل السفلي وترويسة ثابتة سلسة لملف الحيوان الأليف',
    ],
  },
  {
    version: '2.2.0',
    date: 'December 2026',
    title: 'Main Services, Home AI Chat & Full Arabic Polish',
    titleAr: 'الخدمات الرئيسية، الدردشة الذكية بالرئيسية وتعريب شامل',
    highlights: [
      'New horizontal Main Services strip (Doctors, Pharmacy, Doctor Visit, Labs) & enlarged horizontal Specialties scroll',
      'Standalone purple VETLY logo, Today\'s Care moved up, and interactive VETLY AI Care Chat embedded right on Home',
      'Fixed Booking card overflow, moved Cancel Appointment inside Upcoming cards, moved Pet Edit to top-right, and cleaned up My Pets tools',
      'Complete Arabic translations across Home, Search, Bookings, My Pets, Profile & Settings with crisp outlined bottom-nav icons',
    ],
    highlightsAr: [
      'شريط الخدمات الرئيسية الأفقي الجديد (الأطباء، الصيدلية، زيارة طبيب، المعامل) وتمرير أفقي أكبر للتخصصات',
      'شعار VETLY البنفسجي المستقل، نقل رعاية اليوم للأعلى، وإضافة دردشة VETLY AI التفاعلية مباشرة في الرئيسية',
      'إصلاح تمدد بطاقات الحجوزات، نقل إلغاء الموعد لداخل البطاقة، نقل زر التعديل لأعلى يمين بطاقة الحيوان، وتنظيف أدوات حيواناتي',
      'ترجمة عربية كاملة للرئيسية والبحث والحجوزات وحيواناتي وحسابي والإعدادات مع أيقونات شريط سفلي واضحة',
    ],
  },
  {
    version: '2.1.0',
    date: 'December 2026',
    title: 'Purple Identity, Cairo Font & Safer Care',
    titleAr: 'الهوية البنفسجية الجديدة، خط Cairo ورعاية أكثر أماناً',
    highlights: [
      'Official VETLY purple theme, refreshed brand logo, circular reveal & smooth animations',
      'Faster inside-card My Pets quick actions for vaccines, reminders, and QR tags',
      'Cairo Arabic typography & a warmer, protected AI Pet Care Guide with strict clinic-only safety',
      'Automatic rolling 7-day local data safety snapshots with 1-tap backup in Settings',
    ],
    highlightsAr: [
      'الثيم البنفسجي الرسمي لـ VETLY والشعار الجديد مع حركات انتقال ناعمة وسلسة',
      'أزرار سريعة داخل بطاقات حيواناتي للتطعيمات والتذكيرات وبطاقة QR',
      'خط Cairo العربي الواضح ودليل رعاية ذكي أكثر دفئاً وحماية للزيارات الفعلية فقط',
      'نسخ احتياطي محلي يومي تلقائي لآخر 7 أيام مع زر حفظ فوري من الإعدادات',
    ],
  },
  {
    version: '2.0.1',
    date: 'November 2026',
    title: 'Health Wallet & Caregiver Sharing',
    titleAr: 'المحفظة الصحية ومشاركة الرعاية',
    highlights: [
      'Free Pet Health Wallet with AI/OCR vaccine sticker & prescription scanning',
      'Anti-double-dose medication reminders with 10-second undo and Africa/Cairo alarms',
      '1-Tap Vet Transfer QR handoff packs and zero-GPS Caregiver Guest Passes',
    ],
    highlightsAr: [
      'محفظة صحية مجانية للحيوانات الأليفة مع مسح ذكي لملصقات التطعيمات والروشتات',
      'تذكيرات أدوية تحمي من تكرار الجرعة مع تراجع خلال 10 ثوانٍ بتوقيت القاهرة',
      'مشاركة سجل الطبيب بضغطة واحدة عبر QR وتصاريح مؤقتة للمرافقين بدون تتبع موقع',
    ],
  },
];

const STRICT_SEMVER_RE = /^v?(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function parseSemver(version: string): [number, number, number] {
  const match = STRICT_SEMVER_RE.exec(version.trim());
  if (!match) return [0, 0, 0];
  return [
    Number.parseInt(match[1], 10),
    Number.parseInt(match[2], 10),
    Number.parseInt(match[3], 10),
  ];
}

/** Returns > 0 if a > b, < 0 if a < b, 0 if equal. */
export function compareSemver(a: string, b: string): number {
  const [aMaj, aMin, aPat] = parseSemver(a);
  const [bMaj, bMin, bPat] = parseSemver(b);
  if (aMaj !== bMaj) return aMaj - bMaj;
  if (aMin !== bMin) return aMin - bMin;
  return aPat - bPat;
}

export function getReleasesSince(previousVersion: string): ChangelogRelease[] {
  const newer = CHANGELOG_RELEASES.filter(
    (rel) => compareSemver(rel.version, previousVersion) > 0,
  );
  return newer.length > 0 ? newer : [CHANGELOG_RELEASES[0]];
}
