import type { AnimalType } from '@/data/canonical-dataset';
import {
  formatPetNamesEn,
  getAppointmentAnimalTypes,
  getAppointmentPetNames,
} from '@/domain/booking';
import {
  type Language,
  translateLocation,
  translatePetLabel,
  translateRecordType,
  translateReminderCategory,
  translateSpecialty,
  translateStatus,
} from './translations';

const AR_DATA_MAP: Record<string, string> = {
  // User & Caregivers
  Sarah: 'سارة',
  'Sarah Mahmoud': 'سارة محمود',
  Karim: 'كريم',
  'Karim Mahmoud': 'كريم محمود',
  'Nour El-Din': 'نور الدين',

  // Pets, Breeds, Colors, Allergies, Conditions & Notes
  Max: 'ماكس',
  Luna: 'لونا',
  'Golden Retriever': 'جولدن ريتريفر',
  'German Shepherd': 'جيرمان شيبرد',
  'Labrador Retriever': 'لابرادور ريتريفر',
  Baladi: 'بلدي',
  Husky: 'هاسكي',
  Poodle: 'بودل',
  Shirazi: 'شيرازي',
  'Egyptian Mau': 'ماو مصري',
  'British Shorthair': 'بريتش شورت هير',
  Siamese: 'سيامي',
  'Scottish Fold': 'سكوتش فولد',
  'Domestic Shorthair': 'قط منزلي قصير الشعر',
  Cockatiel: 'كوكتيل',
  Budgerigar: 'بادجي',
  'African Grey': 'ببغاء رمادي أفريقي',
  Lovebird: 'فيشر (طائر الحب)',
  Canary: 'كناري',
  'Holland Lop': 'هولاند لوب',
  'Netherland Dwarf': 'نيذرلاند دوارف',
  Rex: 'ريكس',
  'Baladi Rabbit': 'أرنب بلدي',
  Syrian: 'هامستر سوري',
  Roborovski: 'روبوروفسكي',
  'Winter White Dwarf': 'هامستر قزم أبيض',
  'Guinea Pig': 'خنزير غينيا',
  Turtle: 'سلحفاة',
  Hedgehog: 'قنفذ',
  Ferret: 'فيرت',
  Golden: 'ذهبي',
  White: 'أبيض',
  'Chicken meal': 'وجبة الدجاج',
  None: 'لا يوجد',
  'Mild seasonal dermatitis': 'التهاب جلدي موسمي خفيف',
  'Calm in clinic rooms; prefers lamb-based treats.': 'هادئ داخل غرف العيادة؛ يفضل مكافآت لحم الضأن.',
  'Indoor cat; requires carrier blanket during visits.': 'قطة منزلية؛ تحتاج بطانية داخل القفص أثناء الزيارات.',

  // Doctors (10 synthetic Egyptian vets)
  'Dr. Ahmed Hassan': 'د. أحمد حسن',
  'Dr. Sarah Mohamed': 'د. سارة محمد',
  'Dr. Omar Khaled': 'د. عمر خالد',
  'Dr. Mariam Ali': 'د. مريم علي',
  'Dr. Youssef Adel': 'د. يوسف عادل',
  'Dr. Nourhan El-Gamal': 'د. نورهان الجمل',
  'Dr. Karim Mostafa': 'د. كريم مصطفى',
  'Dr. Salma Ibrahim': 'د. سلمى إبراهيم',
  'Dr. Tarek El-Masry': 'د. طارق المصري',
  'Dr. Huda Abdelrahman': 'د. هدى عبد الرحمن',

  // Doctor Titles
  'Senior Small Animal Veterinarian': 'استشاري أول طب الحيوانات الأليفة',
  'Veterinary Dermatology Specialist': 'أخصائية الأمراض الجلدية البيطرية',
  'Lead Veterinary Surgeon': 'رئيس قسم الجراحة البيطرية',
  'Veterinary Dentistry Clinician': 'أخصائية طب الأسنان البيطري',
  'Internal Medicine Specialist': 'أخصائي الباطنة البيطرية',
  'Avian & Exotic Companion Veterinarian': 'أخصائية طب الطيور والحيوانات الغريبة',
  'Emergency & Home Visit Veterinarian': 'طبيب الطوارئ والزيارات المنزلية',
  'Clinical Pathology & Lab Diagnostics Lead': 'رئيسة التحاليل والباثولوجيا الإكلينيكية',
  'Orthopedic & Soft Tissue Consultant': 'استشاري العظام وجراحة الأنسجة الرخوة',
  'Family Pet & Pharmacy Care Veterinarian': 'طبيبة الرعاية العامة والصيدلة البيطرية',

  // Doctor Bios
  'Preventive care and diagnostic clinician focused on calm, stress-free physical exams for dogs, cats, and small companions in Sheikh Zayed.':
    'طبيب رعاية وقائية وتشخيصية يركز على فحوصات هادئة بدون توتر للكلاب والقطط والحيوانات الصغيرة في الشيخ زايد.',
  'Specialized in chronic allergies, seasonal dermatitis, coat diagnostics, and gentle dermatological management for cats and dogs.':
    'متخصصة في الحساسية المزمنة والالتهابات الجلدية الموسمية وفحص الفراء والعلاج الجلدي اللطيف للقطط والكلاب.',
  'Twelve years in soft-tissue and orthopedic veterinary surgery with structured pre-anesthetic screening and post-op clinic follow-ups.':
    'اثنا عشر عاماً في جراحة الأنسجة الرخوة والعظام البيطرية مع فحوصات ما قبل التخدير ومتابعة منظمة بعد العمليات.',
  'Focused on oral health, periodontal prevention, and gentle dental procedures for companion animals.':
    'متخصصة في صحة الفم والوقاية من التهابات اللثة وإجراءات تنظيف الأسنان اللطيفة للحيوانات الأليفة.',
  'Diagnostic internal medicine specialist handling gastrointestinal, renal, endocrine, and chronic care plans.':
    'أخصائي باطنة تشخيصية يعالج مشكلات الجهاز الهضمي والكلى والغدد الصماء وخطط الرعاية المزمنة.',
  'Dedicated exotic and avian clinician providing gentle handling, nutrition reviews, and pharmacy guidance for birds, rabbits, and hamsters in Zamalek.':
    'متخصصة في الطيور والحيوانات الصغيرة تقدم فحصاً هادئاً ومراجعة التغذية وإرشاداً صيدلياً للطيور والأرانب والهامستر في الزمالك.',
  'Covers scheduled home visits for anxious pets and 24/7 emergency stabilization across Maadi and South Cairo.':
    'يغطي الزيارات المنزلية المجدولة للحيوانات القلقة وحالات استقرار الطوارئ 24/7 في المعادي وجنوب القاهرة.',
  'Leads diagnostic bloodwork, liver-kidney biochemistry panels, and international travel rabies titer testing in the 5th Settlement.':
    'تقود تحاليل الدم ووظائف الكبد والكلى واختبار الأجسام المضادة للسعار للسفر الدولي في التجمع الخامس.',
  'Orthopedic and mobility specialist in Smouha, Alexandria, offering joint diagnostics, fracture consultations, and post-op rehabilitation plans.':
    'استشاري عظام وحركة في سموحة بالإسكندرية يقدم تشخيص المفاصل واستشارات الكسور وخطط التأهيل بعد العمليات.',
  'General practice and veterinary pharmacy consultant helping families across Heliopolis and Zamalek with parasite prevention, ear care, and home visits.':
    'استشارية طب عام وصيدلة بيطرية تساعد العائلات في مصر الجديدة والزمالك في الوقاية من الطفيليات والعناية بالأذن والزيارات المنزلية.',

  // Doctor Education
  'BVSc, Faculty of Veterinary Medicine, Cairo University': 'بكالوريوس الطب البيطري، كلية الطب البيطري، جامعة القاهرة',
  'Diploma in Small Animal Internal Medicine': 'دبلومة باطنة الحيوانات الأليفة',
  'Member, Egyptian Veterinary Medical Syndicate': 'عضو نقابة الأطباء البيطريين المصرية',
  'BVSc, Cairo University': 'بكالوريوس الطب البيطري، جامعة القاهرة',
  'Certificate in Clinical Veterinary Dermatology': 'شهادة في الأمراض الجلدية البيطرية الإكلينيكية',
  'MVSc Veterinary Surgery, Cairo University': 'ماجستير الجراحة البيطرية، جامعة القاهرة',
  'AO VET Small Animal Orthopedics Course': 'دورة AO VET لجراحة عظام الحيوانات الأليفة',
  'BVSc, Beni-Suef University': 'بكالوريوس الطب البيطري، جامعة بني سويف',
  'Small Animal Dental Prophylaxis Certification': 'شهادة في الوقاية وعلاج أسنان الحيوانات الأليفة',
  'MVSc Internal Medicine, Cairo University': 'ماجستير الباطنة البيطرية، جامعة القاهرة',
  'Abdominal Ultrasound Diagnostic Fellowship': 'زمالة تشخيص السونار البطني البيطري',
  'Diploma in Avian & Exotic Companion Medicine': 'دبلومة طب الطيور والحيوانات الأليفة الغريبة',
  'BVSc, Faculty of Veterinary Medicine, University of Sadat City': 'بكالوريوس الطب البيطري، جامعة مدينة السادات',
  'Certificate in Veterinary Emergency Triage & Stabilization': 'شهادة فرز واستقرار حالات الطوارئ البيطرية',
  'MVSc Clinical Pathology, Cairo University': 'ماجستير الباثولوجيا الإكلينيكية، جامعة القاهرة',
  'MVSc Veterinary Surgery, Faculty of Veterinary Medicine, Alexandria University': 'ماجستير الجراحة البيطرية، كلية الطب البيطري، جامعة الإسكندرية',
  'Small Animal Fracture Repair Fellowship': 'زمالة إصلاح كسور الحيوانات الأليفة',
  'Certificate in Companion Animal Nutrition & Pharmacology': 'شهادة في تغذية وعلم أدوية الحيوانات الأليفة',

  // Clinics (8 synthetic Egyptian clinics/labs/pharmacies)
  'PetCare Veterinary Clinic': 'عيادة بيت كير البيطرية',
  'Happy Paws Veterinary Center': 'مركز هابي بوز البيطري',
  'Vet House Clinic': 'عيادة فيت هاوس البيطرية',
  'Animal Care Center': 'مركز رعاية الحيوان البيطري',
  'Nile Valley 24/7 Veterinary ER': 'طوارئ وادي النيل البيطرية 24/7',
  'Lotus Veterinary Diagnostic Lab': 'معمل لوتس للتحاليل البيطرية',
  'Zamalek Vet Pharmacy & Care Hub': 'صيدلية ومركز الزمالك للرعاية البيطرية',
  'Mediterranean Paws Vet Hospital': 'مستشفى بوز المتوسط البيطري',

  // Clinic Addresses & Hours
  'Beverly Hills Strip, Sheikh Zayed, Giza': 'ممشى بيفرلي هيلز، الشيخ زايد، الجيزة',
  'Central Axis, District 4, 6th of October, Giza': 'المحور المركزي، الحي الرابع، السادس من أكتوبر، الجيزة',
  '24 Syria Street, Mohandessin, Giza': '24 شارع سوريا، المهندسين، الجيزة',
  '11 Mossadak Street, Dokki, Giza': '11 شارع مصدق، الدقي، الجيزة',
  '18 Road 9, Degla, Maadi, Cairo': '18 شارع 9، دجلة، المعادي، القاهرة',
  '5th Settlement, North 90th Street, New Cairo, Cairo': 'التجمع الخامس، شارع التسعين الشمالي، القاهرة الجديدة، القاهرة',
  '14 Brazil Street, Zamalek, Cairo': '14 شارع البرازيل، الزمالك، القاهرة',
  '22 Fawzy Moaz Street, Smouha, Alexandria': '22 شارع فوزي معاذ، سموحة، الإسكندرية',
  '24 Hours (Emergency Ready)': '24 ساعة (جاهز للطوارئ)',
  '09:00 AM – 10:00 PM': '09:00 ص – 10:00 م',
  '10:00 AM – 09:00 PM': '10:00 ص – 09:00 م',
  '10:00 AM – 08:00 PM': '10:00 ص – 08:00 م',
  '08:30 AM – 09:30 PM': '08:30 ص – 09:30 م',
  '09:30 AM – 11:00 PM': '09:30 ص – 11:00 م',

  // Services
  'General Exam': 'فحص عام',
  Vaccination: 'تطعيمات',
  'Internal Medicine': 'باطنة بيطرية',
  'Digital X-Ray': 'أشعة سينية رقمية',
  'In-House Lab': 'معمل تحاليل داخلي',
  Dermatology: 'أمراض جلدية',
  'Allergy Testing': 'اختبارات الحساسية',
  'Grooming Check': 'فحص العناية والفراء',
  '24/7 Emergency': 'طوارئ 24/7',
  'Soft Tissue Surgery': 'جراحة الأنسجة الرخوة',
  Orthopedics: 'جراحة العظام',
  'ICU Monitoring': 'عناية مركزة بيطرية',
  'Veterinary Dentistry': 'طب الأسنان البيطري',
  'Ultrasonic Scaling': 'تنظيف الأسنان بالموجات',
  'Preventive Care': 'رعاية وقائية',
  Ultrasound: 'أشعة سونار',
  'Preventive Screening': 'فحص وقائي شامل',
  'Follow-Up Visit': 'زيارة متابعة',
  'Skin & Coat Exam': 'فحص الجلد والفراء',
  'Allergy Workup': 'تقييم الحساسية',
  'Ear Cytology': 'فحص الأذن الميكروسكوبي',
  'Surgical Consult': 'استشارة جراحية',
  'Orthopedic Assessment': 'تقييم العظام والمفاصل',
  'Post-Op Check': 'متابعة ما بعد الجراحة',
  'Emergency Triage': 'فرز حالات الطوارئ',
  'Dental Exam': 'فحص الأسنان',
  'Scaling Consult': 'استشارة تنظيف الجير',
  'Oral Hygiene Plan': 'خطة نظافة الفم',
  'Internal Medicine Exam': 'كشف باطنة',
  'Lab Review': 'مراجعة نتائج المعمل',
  'Ultrasound Consult': 'استشارة سونار',
  'Emergency Surgery': 'جراحة طوارئ',
  'Home Visit Dispatch': 'توجيه الزيارات المنزلية',
  'Hematology & CBC': 'تحاليل الدم وصورة الدم',
  'Biochemistry Panel': 'تحاليل الكيمياء الحيوية',
  'Rabies Titer Test': 'اختبار أجسام مضادة للسعار',
  'Skin Scraping Culture': 'مزرعة وكشط جلدي',
  'Digital Ultrasound': 'سونار رقمي',
  'Veterinary Pharmacy': 'صيدلية بيطرية',
  'Rx Dispensing': 'صرف الروشتات البيطرية',
  'Home Visit Consult': 'استشارة زيارة منزلية',
  'Exotic Pet Care': 'رعاية الحيوانات الغريبة',
  'Exotic Pet Exam': 'فحص الحيوانات الغريبة',
  'Avian Beak & Wing Check': 'فحص المنقار والجناح للطيور',
  'Rabbit Dental Check': 'فحص أسنان الأرانب',
  'Pharmacy Consult': 'استشارة صيدلية بيطرية',
  'Home Visit Exam': 'كشف منزلي',
  '24/7 Emergency Triage': 'طوارئ 24/7',
  Microchipping: 'تركيب الشريحة التعريفية',
  'Lab Panel Review': 'مراجعة تقارير المعمل',
  'Blood & Urine Diagnostics': 'تشخيص الدم والبول',
  'Rabies Titer Guidance': 'إرشادات تحليل السعار للسفر',
  'Joint Mobility Consult': 'استشارة حركة المفاصل',
  'Digital X-Ray Review': 'مراجعة الأشعة الرقمية',
  'Deworming & Parasite Plan': 'خطة الديدان والطفيليات',

  // Vaccinations, Medical Records & OCR
  'DHPPi + L4 (Nobivac)': 'تطعيم خماسي/ثماني DHPPi + L4 (Nobivac)',
  'Rabies Booster Vaccine': 'الجرعة المعززة لتطعيم السعار',
  'FVRCP (Quad Cat)': 'تطعيم رباعي القطط (FVRCP)',
  'Internal & External Parasite Shield': 'حماية من الطفيليات الداخلية والخارجية',
  'Seasonal Dermatitis Follow-Up': 'متابعة الالتهاب الجلدي الموسمي',
  'Annual core canine booster administered with zero adverse reaction.': 'تم إعطاء الجرعة السنوية الأساسية للكلاب بدون أي آثار جانبية.',
  'Mild dorsal flaking improving; continue fragrance-free grooming routine.': 'تحسن في القشرة الخفيفة بالظهر؛ يُنصح بالاستمرار على روتين تنظيف خالٍ من العطور.',
  'Vaccine Sticker & Clinic Receipt': 'ملصق تطعيم وإيصال عيادة',
  'Annual Preventive Exam Receipt': 'إيصال الفحص الوقائي السنوي',
  'All hematology indices within healthy canine reference intervals.': 'جميع مؤشرات صورة الدم ضمن المعدلات الطبيعية الصحية للكلاب.',
  'In-person physical consultation settled directly at clinic desk (0 EGP booking fee).': 'تم سداد كشف العيادة الحضوري مباشرة في الاستقبال (0 EGP رسوم حجز).',
  'Verify handwritten dosage and follow-up ear recheck after completing the 7-day course.': 'تأكد من الجرعة المكتوبة بخط اليد وإعادة فحص الأذن بعد إتمام كورس 7 أيام.',
  '1.0 mL SC': '1.0 مل تحت الجلد',
  'Normal WBC / RBC': 'كريات دم طبيعية',
  '350 EGP Paid at Clinic': '350 EGP مدفوعة بالعيادة',
  '3 drops per ear · 7 days': '3 قطرات بكل أذن · 7 أيام',

  // Reminders & Check-Ins
  'Apoquel 16mg (Allergy)': 'أبوكويل 16 مجم (للحساسية)',
  '1 tablet with breakfast': 'قرص واحد مع الإفطار',
  'Annual clinic booster': 'جرعة تنشيطية سنوية بالعيادة',
  'Drontal Deworming Tablet': 'قرص درونتل للديدان',
  'Half tablet after evening meal': 'نصف قرص بعد وجبة المساء',
  'Logged Apoquel 16mg dose': 'سجّل جرعة أبوكويل 16 مجم',
  'Morning walk completed · 30 min': 'أتم التمشية الصباحية · 30 دقيقة',
  'Fed dinner & refreshed water bowl': 'قدّم وجبة العشاء وجدّد وعاء المياه',

  // Reviews
  'Nadia El-Sayed': 'نادية السيد',
  'Tarek Mansour': 'طارق منصور',
  'Salma Fouad': 'سلمى فؤاد',
  'Hossam Nabil': 'حسام نبيل',
  'Mona Sherif': 'منى شريف',
  'Ahmed Abdelaziz': 'أحمد عبد العزيز',
  'Dina Hamed': 'دينا حامد',
  'Yasser Lotfy': 'ياسر لطفي',
  'Rana Zaki': 'رنا زكي',
  'Dr. Ahmed handled our Golden Retriever with zero stress and explained the vaccination schedule clearly.':
    'تعامل د. أحمد مع كلبنا الجولدن ريتريفر بهدوء تام وشرح جدول التطعيمات بوضوح.',
  'Clean exam room, transparent 350 EGP consultation fee, and zero waiting beyond our booked slot.':
    'غرفة فحص نظيفة وكشف شفاف بقيمة 350 EGP بدون انتظار بعد موعد الحجز.',
  'Resolved Luna-like seasonal dermatitis in two visits with a practical topical care plan.':
    'عالجت التهاب الجلد الموسمي خلال زيارتين بخطة عناية موضعية عملية.',
  'Thorough surgical consultation and clear post-op recovery instructions.':
    'استشارة جراحية شاملة وتعليمات واضحة للتعافي بعد العملية.',
  'Gentle dental exam and clear scaling plan with transparent EGP pricing.':
    'فحص أسنان لطيف وخطة تنظيف واضحة بأسعار شفافة بالجنيه المصري.',
  'Finally found a specialist in Cairo who handles cockatiels calmly and knowledgeably.':
    'أخيراً وجدنا طبيبة متخصصة في القاهرة تتعامل مع طيور الكوكتيل بهدوء وخبرة.',
  'Punctual home visit in Maadi for our nervous senior cat with zero clinic stress.':
    'زيارة منزلية دقيقة الموعد في المعادي لقطتنا المسنة بدون أي توتر من العيادة.',
  'Fast same-day CBC and biochemistry results explained in plain language.':
    'نتائج سريعة في نفس اليوم لصورة الدم والكيمياء الحيوية مع شرح مبسط.',
  'Detailed joint mobility review and X-ray walkthrough in Smouha.':
    'تقييم مفصّل لحركة المفاصل وشرح واضح للأشعة في سموحة.',

  // Notifications
  'Appointment Confirmed': 'تم تأكيد الموعد',
  'Max is booked with Dr. Ahmed Hassan on 25 December at 05:30 PM (Ref VTL-2026-8419).':
    'تم حجز موعد لماكس مع د. أحمد حسن يوم 25 ديسمبر الساعة 05:30 م (مرجع VTL-2026-8419).',
  'Upcoming Clinic Visit Reminder': 'تذكير بزيارة العيادة القادمة',
  'PetCare Veterinary Clinic is 1.8 km away in Sheikh Zayed. Arrive 10 minutes early.':
    'عيادة بيت كير البيطرية على بُعد 1.8 كم في الشيخ زايد. يُفضل الوصول قبل الموعد بـ 10 دقائق.',
  'Rabies Booster Due Soon': 'اقترب موعد تطعيم السعار',
  'Max is due for his annual Rabies Booster on 10 January 2027.':
    'موعد الجرعة السنوية لتطعيم السعار لماكس يوم 10 يناير 2027.',
  'Rate Your Visit with Dr. Sarah Mohamed': 'قيّم زيارتك مع د. سارة محمد',
  'Share a Visit-Verified review from Luna’s dermatology appointment.':
    'شارك تقييماً موثقاً من زيارة لونا لعيادة الأمراض الجلدية.',
  'Appointment Time Updated': 'تم تحديث وقت الموعد',
  'Your visit with Dr. Ahmed Hassan was moved to 05:30 PM.':
    'تم تعديل موعد زيارتك مع د. أحمد حسن إلى 05:30 م.',
  'Booking Cancelled': 'تم إلغاء الحجز',
  'Dental consultation VTL-2026-7310 was cancelled with 0 EGP cancellation penalty.':
    'تم إلغاء استشارة الأسنان VTL-2026-7310 بدون أي غرامة إلغاء (0 EGP).',
  'Free Caregiver Guest Passes Now Live': 'تصاريح الأوصياء الضيوف المجانية متاحة الآن',
  'Share Max & Luna’s care checklist and anti-double-dose log with family at 0 EGP.':
    'شارك قائمة رعاية ماكس ولونا وسجل منع تكرار الجرعات مع العائلة مجاناً (0 EGP).',
  'Diagnostic Lab Panels Ready in New Cairo': 'باقات التحاليل البيطرية متاحة في القاهرة الجديدة',
  'Compare transparent EGP prices for CBC, biochemistry, and travel rabies titer tests.':
    'قارن أسعار التحاليل الشفافة بـ EGP لصورة الدم والكيمياء الحيوية وتحليل السعار للسفر.',
  'Vet Pharmacy Essentials Available': 'مستلزمات الصيدلية البيطرية متوفرة الآن',
  'Reserve parasite shields, ear cleansers, and prescription drops for pickup at inspected clinics.':
    'احجز واقيات الطفيليات ومنظفات الأذن والقطرات الطبية للاستلام من العيادات المعتمدة.',

  // Addresses
  Home: 'المنزل',
  Work: 'العمل',
  'Beverly Hills Compound, Street 14': 'كمبوند بيفرلي هيلز، شارع 14',
  'Villa 22': 'فيلا 22',
  'Near West Gate': 'بالقرب من البوابة الغربية',
  'Smart Village, Building B12': 'القرية الذكية، مبنى B12',
  'Floor 3': 'الدور الثالث',
  'Main Reception': 'الاستقبال الرئيسي',

  // Toxic Safety & First Aid
  'Grapes & Raisins': 'العنب والزبيب',
  'Can trigger acute kidney injury even in small amounts. Seek in-person vet care immediately.':
    'قد يسبب فشلاً كلوياً حاداً حتى بكميات صغيرة. توجه للعيادة البيطرية فوراً.',
  'Chocolate & Cocoa': 'الشوكولاتة والكاكاو',
  'Contains theobromine and caffeine. Dark and baking chocolate carry the highest risk.':
    'تحتوي على الثيوبرومين والكافيين. الشوكولاتة الداكنة وشوكولاتة الخبز هي الأشد خطورة.',
  'Lilies (True & Daylilies)': 'زهور الزنبق (الليلي)',
  'Extremely toxic to cats—pollen, petals, and vase water can cause kidney failure.':
    'شديدة السمية للقطط — حبوب اللقاح والبتلات وحتى ماء المزهرية قد تسبب فشلاً كلوياً.',
  'Paracetamol / Acetaminophen': 'باراسيتامول / أسيتامينوفين',
  'Never give human painkillers. Highly toxic to cats and dangerous to dogs.':
    'لا تعطِ مسكنات بشرية أبداً. شديدة السمية للقطط وخطيرة جداً على الكلاب.',
  'Onions & Garlic': 'البصل والثوم',
  'Damages red blood cells and causes anemia in raw, cooked, or powdered form.':
    'يدمر كريات الدم الحمراء ويسبب الأنيميا سواء كان نيئاً أو مطبوخاً أو بودرة.',
  'Plain Boiled Chicken (Boneless)': 'دجاج مسلوق سادة (مخلي)',
  'Generally safe for most pets, but AVOID for Max (documented Chicken meal allergy).':
    'آمن عادةً لمعظم الحيوانات، لكن تجنّبه لماكس لوجود حساسية موثقة من وجبة الدجاج.',
  'Plain Cooked Pumpkin': 'قرع عسلي مطبوخ سادة',
  'Gentle fiber source when plain and unsweetened.': 'مصدر ألياف لطيف عند تقديمه سادة وبدون سكر.',
  'Egypt Summer Heatstroke': 'ضربة الشمس وحر الصيف في مصر',
  'Move pet immediately into shade or air-conditioned room.': 'انقل الحيوان فوراً إلى الظل أو غرفة مكيفة.',
  'Cool paws and belly with tepid (not ice-cold) damp towels.': 'برّد الكفوف والبطن بفوط مبللة بماء فاتر (وليس مثلجاً).',
  'Offer small sips of cool water without forcing.': 'قدّم رشفات صغيرة من الماء البارد دون إجبار.',
  'Transport immediately to the nearest 24/7 physical ER clinic.': 'انقله فوراً إلى أقرب عيادة طوارئ بيطرية 24/7.',
  'Suspected Poisoning': 'الاشتباه في التسمم',
  'Remove remaining toxin and photograph packaging or plant.': 'أبعد المادة السامة المتبقية وصوّر العبوة أو النبات.',
  'Do NOT induce vomiting unless instructed in person by a vet.': 'لا تحفّز القيء أبداً إلا بتوجيه مباشر من طبيب بيطري.',
  'Bring your pet and Health Wallet QR directly to a 24/7 ER clinic.': 'أحضر حيوانك ورمز QR للمحفظة الصحية فوراً إلى عيادة طوارئ 24/7.',
  'Choking / Airway Distress': 'الاختناق أو صعوبة التنفس',
  'Keep pet calm and check visible mouth area carefully without getting bitten.':
    'حافظ على هدوء الحيوان وافحص الفم الظاهر بحذر دون التعرض للعض.',
  'Do not push objects deeper.': 'لا تدفع أي جسم عالق للداخل.',
  'Head directly to an emergency veterinary clinic if breathing is labored.':
    'توجّه مباشرة إلى عيادة طوارئ بيطرية إذا كان التنفس متعسراً.',

  // Pharmacy Catalog (8 items)
  'Parasite Control': 'مكافحة الطفيليات',
  'Ear & Skin': 'الأذن والجلد',
  Dental: 'الأسنان',
  Digestive: 'الجهاز الهضمي',
  'Joint Care': 'العناية بالمفاصل',
  Hygiene: 'النظافة اليومية',
  'Broad-Spectrum Deworming Tablets': 'أقراص طاردة للديدان واسعة المجال',
  'Vet-dispensed internal parasite protection against roundworms, hookworms, and tapeworms.':
    'حماية بيطرية معتمدة ضد الطفيليات الداخلية بما يشمل الديدان الأسطوانية والخطافية والشريطية.',
  '4 chewable tablets': '4 أقراص للمضغ',
  'Flea & Tick Spot-On Pipette': 'أمبولات حماية من البراغيث والقراد',
  'Monthly topical shield formulated for Egypt warm-season tick and flea prevention.':
    'حماية موضعية شهرية مخصصة لموسم الحر والوقاية من القراد والبراغيث في مصر.',
  '3 monthly pipettes': '3 أمبولات شهرية',
  'Gentle Veterinary Ear Cleanser': 'منظف أذن بيطري لطيف',
  'Alcohol-free soothing ear wash for routine wax removal and odor control.':
    'غسول أذن لطيف خالٍ من الكحول لتنظيف الشمع الروتيني وتقليل الروائح.',
  '120 mL bottle': 'عبوة 120 مل',
  'Dental Enzymatic Chews': 'مضغات إنزيمية لصحة الأسنان',
  'Daily plaque-reducing enzymatic chews that support healthy gums and fresher breath.':
    'مضغات يومية تقلل الجير وتدعم صحة اللثة ونفساً منعشاً.',
  '14 daily chews': '14 قطعة يومية',
  'Digestive Probiotic Paste': 'معجون بروبيوتيك للهضم',
  'Fast-acting gut flora support for diet transitions or mild digestive upset.':
    'دعم سريع لبكتيريا الأمعاء النافعة أثناء تغيير الطعام أو الاضطرابات الهضمية البسيطة.',
  '30 mL dial syringe': 'محقنة مدرجة 30 مل',
  'Antiseptic Paw Wash': 'غسول مطهّر للكفوف',
  'No-rinse soothing foam wash that cleans city dust and street allergens after walks.':
    'رغوة تنظيف بدون شطف تزيل أتربة الشارع ومسببات الحساسية بعد التمشية.',
  '200 mL foam pump': 'عبوة رغوة 200 مل',
  'Prescription Otitis Ear Drops': 'قطرات أذن طبية لالتهاب الأذن',
  'Targeted antimicrobial ear suspension dispensed strictly with an in-person vet prescription.':
    'قطرة علاجية مضادة للميكروبات تُصرف حصراً بروشتة طبيب بيطري بعد الفحص الحضوري.',
  '15 mL dropper': 'قطّارة 15 مل',
  'Joint Mobility Chews': 'مضغات دعم المفاصل والحركة',
  'Glucosamine and omega-3 soft chews supporting hip and joint comfort for active and senior pets.':
    'مضغات غنية بالجلوكوزامين وأوميجا 3 لدعم راحة المفاصل للحيوانات النشيطة والمسنة.',
  '60 soft chews': '60 قطعة طرية',

  // Lab Panels (6 items)
  Hematology: 'أمراض الدم',
  Biochemistry: 'كيمياء حيوية',
  Serology: 'مناعة وأمصال',
  'Rapid Test': 'فحص سريع',
  'CBC Complete Blood Count': 'صورة دم كاملة (CBC)',
  'Evaluates red and white blood cells and platelets for baseline wellness or infection screening.':
    'يقيّم كريات الدم الحمراء والبيضاء والصفائح للفحص الدوري أو الكشف عن الالتهابات.',
  'Same day (3 hrs)': 'نفس اليوم (3 ساعات)',
  'Full Liver & Kidney Biochemistry': 'تحليل شامل لوظائف الكبد والكلى',
  'Comprehensive organ chemistry profile recommended before surgery or annual senior checkups.':
    'تحليل كيميائي شامل لوظائف الأعضاء يوصى به قبل العمليات أو الفحص السنوي للحيوانات المسنة.',
  'Same day (4 hrs)': 'نفس اليوم (4 ساعات)',
  'Rabies Antibody Titer Test': 'اختبار الأجسام المضادة للسعار (Titer)',
  'Certified rabies neutralizing antibody quantification required for international pet travel.':
    'تحليل معتمد لقياس نسبة الأجسام المضادة للسعار والمطلوب لسفر الحيوانات الأليفة دولياً.',
  '3–5 business days': '3–5 أيام عمل',
  'Canine Parvo Rapid Snap': 'اختبار بارفو السريع للكلاب',
  'Point-of-care parvovirus antigen test for rapid triage of acute canine GI symptoms.':
    'اختبار سريع فوري للكشف عن فيروس البارفو في حالات الأعراض المعوية الحادة للكلاب.',
  '15 minutes': '15 دقيقة',
  'Feline FIV/FeLV Combo Panel': 'فحص FIV/FeLV المزدوج للقطط',
  'Dual feline retrovirus screening recommended for newly adopted or multi-cat households.':
    'فحص مزدوج لفيروسات القطط يوصى به عند التبني الجديد أو المنازل متعددة القطط.',
  '20 minutes': '20 دقيقة',
  'Dermatology Skin Scraping Culture': 'فحص ومزرعة الكشط الجلدي',
  'Microscopic mite, fungal, and bacterial culture panel for persistent itching or coat patches.':
    'فحص ميكروسكوبي ومزرعة للفطريات والبكتيريا والعث لحالات الحكة المستمرة أو تساقط الفراء.',
  '24–48 hours': '24–48 ساعة',

  // Vet Transfer Sections
  'Allergies & Alerts': 'الحساسية والتنبيهات',
  'Active Medications': 'الأدوية الحالية',
  'Vaccine Ledger': 'سجل التطعيمات',
  'Recent Lab Reports': 'تقارير المعامل الأخيرة',
  'Weight Curve': 'منحنى الوزن',

  // Help FAQs
  Booking: 'الحجز',
  Cancellation: 'الإلغاء',
  Account: 'الحساب',
  'Pet Profile': 'ملف الحيوان',
  'Payments & Pricing': 'الدفع والأسعار',
  'Does VETLY charge any booking fee for pet owners?': 'هل يفرض VETLY أي رسوم حجز على أصحاب الحيوانات الأليفة؟',
  'No. VETLY charges 0 EGP owner booking fees. You pay only the transparent clinic consultation fee shown on the doctor profile.':
    'لا. رسوم الحجز في VETLY هي 0 EGP دائماً. تدفع فقط كشف العيادة الشفاف الموضح في ملف الطبيب.',
  'Does VETLY offer online or video vet consultations?': 'هل يقدم VETLY استشارات بيطرية أونلاين أو عبر الفيديو؟',
  'No. VETLY is dedicated strictly to organized, in-person physical veterinary clinic appointments across Egypt.':
    'لا. VETLY مخصص حصراً لحجز المواعيد الفعلية المنظمة داخل العيادات البيطرية في مصر.',
  'Can I reschedule or cancel an appointment?': 'هل يمكنني تغيير موعد الحجز أو إلغاؤه؟',
  'Yes. Open My Bookings, tap your upcoming appointment, and select Reschedule or Cancel with instant confirmation.':
    'نعم. افتح حجوزاتي واضغط على موعدك القادم واختر تغيير الموعد أو الإلغاء بتأكيد فوري.',
  'Can I use VETLY without creating an account?': 'هل يمكنني استخدام VETLY بدون إنشاء حساب؟',
  'Yes. Guest-First Mode lets you browse vets, add 1 pet, and track local reminders immediately. You only sign in when confirming a booking or enabling caregiver sync.':
    'نعم. يتيح لك وضع الضيف تصفح الأطباء وإضافة حيوان واحد ومتابعة التذكيرات المحلية فوراً، وتسجّل الدخول فقط عند تأكيد الحجز أو مزامنة الأوصياء.',
  'Are Health Wallet OCR scanning and Caregiver Sharing free?': 'هل المسح الضوئي للمحفظة الصحية ومشاركة الأوصياء مجانية؟',
  'Yes. Core booking, Pet Health Wallet, AI/OCR scanning, 1-Tap Vet Transfer, Passive QR ID, and Caregiver Sharing are free forever.':
    'نعم. الحجز والمحفظة الصحية ومسح المستندات ونقل الملف للطبيب وبطاقة QR ومشاركة الأوصياء مجانية للأبد.',
  'How are consultation fees paid?': 'كيف يتم سداد رسوم الكشف؟',
  'Consultation fees are listed strictly in EGP and paid directly at the veterinary clinic during your physical visit.':
    'تُعرض رسوم الكشف بوضوح بعملة EGP وتُدفع مباشرة داخل العيادة البيطرية أثناء الزيارة الفعلية.',
};

const AR_MONTHS: Record<string, string> = {
  January: 'يناير',
  Jan: 'يناير',
  February: 'فبراير',
  Feb: 'فبراير',
  March: 'مارس',
  Mar: 'مارس',
  April: 'أبريل',
  Apr: 'أبريل',
  May: 'مايو',
  June: 'يونيو',
  Jun: 'يونيو',
  July: 'يوليو',
  Jul: 'يوليو',
  August: 'أغسطس',
  Aug: 'أغسطس',
  September: 'سبتمبر',
  Sep: 'سبتمبر',
  October: 'أكتوبر',
  Oct: 'أكتوبر',
  November: 'نوفمبر',
  Nov: 'نوفمبر',
  December: 'ديسمبر',
  Dec: 'ديسمبر',
};

const AR_WEEKDAYS: Record<string, string> = {
  Mon: 'الإثنين',
  Tue: 'الثلاثاء',
  Wed: 'الأربعاء',
  Thu: 'الخميس',
  Fri: 'الجمعة',
  Sat: 'السبت',
  Sun: 'الأحد',
};

const MONTH_PATTERN =
  'January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec';

export function localizeMetric(lang: Language, value: string): string {
  if (lang !== 'ar' || !value) return value;
  const trimmed = value.trim();
  if (!trimmed || /\bEGP\b/.test(trimmed) || trimmed === '24/7') {
    return value;
  }

  const yrMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*(?:yrs?|years?)$/i);
  if (yrMatch) {
    const n = Number(yrMatch[1]);
    if (n === 1) return 'سنة واحدة';
    if (n === 2) return 'سنتان';
    if (n >= 3 && n <= 10) return `${yrMatch[1]} سنوات`;
    return `${yrMatch[1]} سنة`;
  }

  const kmMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*km$/i);
  if (kmMatch) return `${kmMatch[1]} كم`;

  const kgMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*kg$/i);
  if (kgMatch) return `${kgMatch[1]} كجم`;

  const minMatch = trimmed.match(/^(\d+)\s*(?:min|mins|minutes?)$/i);
  if (minMatch) return `${minMatch[1]} دقيقة`;

  const hrMatch = trimmed.match(/^(\d+)\s*(?:hr|hrs|hours?)$/i);
  if (hrMatch) {
    const n = Number(hrMatch[1]);
    if (n === 1) return 'ساعة واحدة';
    if (n === 2) return 'ساعتان';
    if (n >= 3 && n <= 10) return `${hrMatch[1]} ساعات`;
    return `${hrMatch[1]} ساعة`;
  }

  return value;
}

export function localizeDateLabel(lang: Language, dateStr: string): string {
  if (lang !== 'ar' || !dateStr) return dateStr;
  const trimmed = dateStr.trim();
  if (!trimmed) return dateStr;

  if (AR_WEEKDAYS[trimmed]) return AR_WEEKDAYS[trimmed];
  if (AR_MONTHS[trimmed]) return AR_MONTHS[trimmed];

  if (/^just now$/i.test(trimmed)) return 'الآن';

  const minsAgo = trimmed.match(/^(\d+)\s*m\s*ago$/i);
  if (minsAgo) return `منذ ${minsAgo[1]} د`;

  const hrsAgo = trimmed.match(/^(\d+)\s*h\s*ago$/i);
  if (hrsAgo) {
    const n = Number(hrsAgo[1]);
    if (n === 1) return 'منذ ساعة';
    if (n === 2) return 'منذ ساعتين';
    return `منذ ${hrsAgo[1]} س`;
  }

  const daysAgo = trimmed.match(/^(\d+)\s*days?\s*ago$/i);
  if (daysAgo) {
    const n = Number(daysAgo[1]);
    if (n === 1) return 'منذ يوم';
    if (n === 2) return 'منذ يومين';
    if (n >= 3 && n <= 10) return `منذ ${daysAgo[1]} أيام`;
    return `منذ ${daysAgo[1]} يوماً`;
  }

  let out = trimmed;

  // Replace relative day words with Arabic comma when followed by English comma
  out = out
    .replace(/\bToday,\s*/g, 'اليوم، ')
    .replace(/\bTomorrow,\s*/g, 'غداً، ')
    .replace(/\bYesterday,\s*/g, 'أمس، ')
    .replace(/\bToday\b/g, 'اليوم')
    .replace(/\bTomorrow\b/g, 'غداً')
    .replace(/\bYesterday\b/g, 'أمس');

  // Replace month names inside structured date strings (e.g. "25 December", "Nov 2026", "02 Dec")
  const monthRe = new RegExp(`\\b(${MONTH_PATTERN})\\b`, 'g');
  if (
    new RegExp(`(?:\\b\\d{1,2}\\s+(?:${MONTH_PATTERN})\\b|\\b(?:${MONTH_PATTERN})\\s+\\d{4}\\b)`).test(
      out,
    )
  ) {
    out = out.replace(monthRe, (m) => AR_MONTHS[m] ?? m);
    out = out.replace(/,\s*(?=\d{1,2}:\d{2})/, '، ');
  }

  // Replace 12-hour AM/PM suffixes on clock times (e.g. "05:30 PM", "10:00 AM")
  out = out.replace(/(\b\d{1,2}:\d{2})\s*AM\b/g, '$1 ص');
  out = out.replace(/(\b\d{1,2}:\d{2})\s*PM\b/g, '$1 م');

  return out;
}

export function localizeDataText(lang: Language, text: string): string {
  if (lang !== 'ar' || !text) return text;
  const trimmed = text.trim();
  if (!trimmed) return text;

  const exact = AR_DATA_MAP[text] ?? AR_DATA_MAP[trimmed];
  if (exact) return exact;

  // Reuse existing core i18n lookup tables before regex fallbacks
  const loc = translateLocation(lang, trimmed);
  if (loc !== trimmed) return loc;

  const spec = translateSpecialty(lang, trimmed);
  if (spec !== trimmed) return spec;

  const stat = translateStatus(lang, trimmed);
  if (stat !== trimmed) return stat;

  const pet = translatePetLabel(lang, trimmed);
  if (pet !== trimmed) return pet;

  const rec = translateRecordType(lang, trimmed);
  if (rec !== trimmed) return rec;

  const rem = translateReminderCategory(lang, trimmed);
  if (rem !== trimmed) return rem;

  const metric = localizeMetric(lang, trimmed);
  if (metric !== trimmed) return metric;

  const date = localizeDateLabel(lang, trimmed);
  if (date !== trimmed) return date;

  return text;
}

export function localizeList(lang: Language, items: readonly string[]): string[] {
  if (lang !== 'ar') return [...items];
  return items.map((item) => localizeDataText(lang, item));
}

export function formatLocalizedNameList(lang: Language, names: readonly string[]): string {
  const localized = names
    .map((n) => localizeDataText(lang, n).trim())
    .filter((n) => n.length > 0);
  if (localized.length === 0) return '';
  if (localized.length === 1) return localized[0];
  if (lang === 'ar') {
    if (localized.length === 2) return `${localized[0]} و${localized[1]}`;
    return `${localized.slice(0, -1).join('، ')} و${localized[localized.length - 1]}`;
  }
  return formatPetNamesEn(localized);
}

export function formatPetCountLabel(
  lang: Language,
  count: number,
  caseForm: 'nom' | 'acc' = 'nom',
): string {
  if (lang === 'ar') {
    if (count === 1) return 'حيوان واحد';
    if (count === 2) return caseForm === 'acc' ? 'حيوانين' : 'حيوانان';
    if (count >= 3 && count <= 10) return `${count} حيوانات`;
    return `${count} حيواناً`;
  }
  return count === 1 ? '1 pet' : `${count} pets`;
}

export function localizeAppointmentPetNames(
  lang: Language,
  appointment: { pet: string; petNames?: string[] },
): string {
  const names = getAppointmentPetNames(appointment);
  return formatLocalizedNameList(lang, names);
}

export function localizeAppointmentAnimalTypes(
  lang: Language,
  appointment: { animalType: AnimalType; animalTypes?: AnimalType[] },
): string {
  const rawTypes = getAppointmentAnimalTypes(appointment);
  return rawTypes.map((type) => translatePetLabel(lang, type)).join(lang === 'ar' ? '، ' : ', ');
}
