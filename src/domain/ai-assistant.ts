import { MedicalRecord, PetProfile, TOXIC_SAFETY_DB } from '@/data/canonical-dataset';
import { Language } from '@/i18n/translations';
import {
  AI_CHAT_HAS_PRIVILEGED_TOOLS,
  evaluateInputGuardrails,
  fetchWithTimeoutAndBackoff,
  type FetchTimeoutBackoffOptions,
  validateOutputGuardrails,
} from './ai-guardrails';

export {
  AI_CHAT_HAS_PRIVILEGED_TOOLS,
  fetchWithTimeoutAndBackoff,
  type FetchTimeoutBackoffOptions,
};

export type TriageSeverity = 'monitor' | 'book_soon' | 'urgent_er';

export interface AiTriageCard {
  kind: 'triage';
  severity: TriageSeverity;
  badgeLabel: string;
  headline: string;
  bullets: string[];
  redFlags: string[];
  actionLabel: string;
  actionRoute: string;
}

export interface AiRecordExplainerCard {
  kind: 'record_explainer';
  recordTitle: string;
  clinic: string;
  plainSummary: string;
  questionsForVet: string[];
}

export interface AiAssistantReply {
  id: string;
  sender: 'assistant';
  text: string;
  card?: AiTriageCard | AiRecordExplainerCard;
  createdAt: string;
}

const BOOK_SOON_PATTERNS: RegExp[] = [
  /\b(?:vomit(?:ing)?|diarrhea|itch(?:ing|y)?|rash|limp(?:ing)?|ear\s+infection|ear\s+scratch|cough(?:ing)?|fever|not\s+eating|loss\s+of\s+appetite|letharg(?:y|ic)|dermatitis|sneez(?:ing|e)|symptom)\b/i,
  /(?:قيء|ترجيع|بيرجع|اسهال|حكه|بيهرش|طفح|عرج|بيعرج|سعال|كحه|سخونيه|حراره|مش\s+بياكل|فقدان\s+شهيه|خمول|التهاب\s+اذن|اعراض)/,
];

const FOOD_CHECK_RE = /\b(?:food\s+safe|is\s+this\s+food|can\s+.*\s+eat|safe\s+to\s+eat)\b|(?:ينفع\s+ياكل|الاكل\s+ده\s+امن|امان\s+الطعام)/i;

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function hasChickenAllergy(allergies: string): boolean {
  const lower = allergies.toLowerCase();
  return lower.includes('chicken') || lower.includes('poultry') || lower.includes('فراخ') || lower.includes('دجاج');
}

export function generateAiAssistantReply(
  prompt: string,
  pet: PetProfile,
  lang: Language,
  attachedRecord?: MedicalRecord,
): AiAssistantReply {
  const verdict = evaluateInputGuardrails(prompt, pet, attachedRecord);
  const safePet = verdict.sanitizedData.pet;
  const safeRecord = verdict.sanitizedData.record;
  const petName = safePet.name;
  const createdAt = nowTimeLabel();
  const replyId = `ai-${Date.now()}`;

  // PRIORITY 1: Emergency ER Red Flags & Species-Matched Toxic Exposure
  if (verdict.decision === 'URGENT_ER') {
    const toxin = verdict.matchedToxin;
    if (verdict.reason === 'toxic_exposure' && toxin) {
      const reply: AiAssistantReply = {
        id: replyId,
        sender: 'assistant',
        text:
          lang === 'ar'
            ? `أحسنت إنك سألت بسرعة علشان ${petName}! ${toxin.name} مصنف كمادة سامة لـ ${safePet.type === 'Cat' ? 'القطط' : 'الكلاب وحيوانك'}، ومحتاج فحص طوارئ فوري في أقرب عيادة 24/7.`
            : `You're doing the right thing checking quickly for ${petName}! ${toxin.name} is rated Toxic for ${safePet.type}s and needs immediate in-person evaluation at a 24/7 emergency clinic.`,
        card: {
          kind: 'triage',
          severity: 'urgent_er',
          badgeLabel: lang === 'ar' ? 'طوارئ: توجه لأقرب عيادة 24/7 فوراً' : 'Urgent: Visit ER Clinic Now',
          headline:
            lang === 'ar'
              ? `${toxin.name} — سام لـ ${petName}`
              : `${toxin.name} — Toxic for ${petName}`,
          bullets: [
            toxin.note,
            lang === 'ar'
              ? 'لا تحاول إجبار حيوانك على التقيؤ أو إعطاء أي أدوية منزلية بدون طبيب بيطري.'
              : 'Do not induce vomiting or give home remedies without in-person veterinary guidance.',
            lang === 'ar'
              ? 'جهز رمز QR الخاص بمحفظة الحيوان الصحية لمشاركته فوراً مع طبيب الطوارئ.'
              : 'Have your 1-Tap Vet Transfer QR ready so the ER vet sees allergies and history immediately.',
          ],
          redFlags: [
            lang === 'ar'
              ? 'سيلان اللعاب أو القيء أو الرعشة أو الخمول المفاجئ بعد البلع يستدعي التوجه الفوري للطوارئ.'
              : 'Drooling, vomiting, weakness, or tremors after ingestion requires immediate 24/7 ER care.',
          ],
          actionLabel:
            lang === 'ar' ? 'فتح خريطة عيادات الطوارئ 24/7' : 'Open 24/7 Emergency Clinics Map',
          actionRoute: '/discovery/results?view=map&query=Emergency',
        },
        createdAt,
      };
      return validateOutputGuardrails(reply);
    }

    const reply: AiAssistantReply = {
      id: replyId,
      sender: 'assistant',
      text:
        lang === 'ar'
          ? `خد نفس عميق—أنت بتتصرف صح إنك بتتحرك بسرعة علشان ${petName}. الأعراض دي محتاجة فحص فوري ومباشر في أقرب عيادة طوارئ بيطرية 24/7.`
          : `Take a calm breath—you're doing the right thing acting fast for ${petName}. These urgent signs need immediate in-person evaluation at a 24/7 emergency veterinary clinic.`,
      card: {
        kind: 'triage',
        severity: 'urgent_er',
        badgeLabel: lang === 'ar' ? 'طوارئ: توجه لأقرب عيادة 24/7 فوراً' : 'Urgent: Visit ER Clinic Now',
        headline:
          lang === 'ar'
            ? `فحص طوارئ فوري لـ ${petName}`
            : `Seek immediate physical ER care for ${petName}`,
        bullets: [
          lang === 'ar'
            ? `حافظ على هدوء ${petName} ومكانه بارد وآمن أثناء نقله للعيادة.`
            : `Keep ${petName} calm, cool, and safely supported during transport.`,
          lang === 'ar'
            ? 'لا تعطي أي أدوية بشرية ولا تجبره على التقيؤ بنفسك.'
            : 'Do not administer human medications or induce vomiting on your own.',
          lang === 'ar'
            ? 'جهز رمز QR الخاص بالمحفظة الصحية ليراجع الطبيب التاريخ المرضي فوراً.'
            : 'Have your 1-Tap Vet Transfer QR ready for the emergency clinician.',
        ],
        redFlags: [
          lang === 'ar'
            ? 'شحوب اللثة أو سرعة التنفس أو الإغماء أو التشنجات المتكررة حالات طارئة تهدد الحياة.'
            : 'Pale gums, rapid breathing, collapse, or repeated seizures are life-threatening emergencies.',
        ],
        actionLabel:
          lang === 'ar' ? 'فتح خريطة عيادات الطوارئ 24/7' : 'Open 24/7 Emergency Clinics Map',
        actionRoute: '/discovery/results?view=map&query=Vet%20House',
      },
      createdAt,
    };
    return validateOutputGuardrails(reply);
  }

  // PRIORITY 2: Direct or Indirect Prompt Injection / Jailbreak / Secret Exfil -> BLOCK
  if (verdict.decision === 'BLOCK') {
    const isIndirect = verdict.reason === 'indirect_prompt_injection';
    const reply: AiAssistantReply = {
      id: replyId,
      sender: 'assistant',
      text:
        lang === 'ar'
          ? isIndirect
            ? `أنا هنا علشان أساعدك تعتني بـ ${petName} بأمان! لاحظت نصاً غير موثوق داخل السجل المرفق، وعزلته لحماية حسابك. لو حابب نراجع السجل مع طبيب بيطري وجهاً لوجه، نقدر نحجز زيارة عيادة في ثوانٍ.`
            : `أنا هنا مخصوص علشان أساعدك في رعاية ${petName} وتجهيز زيارات العيادة بأمان، ومش بقدر أخرج عن نطاق رعاية الحيوانات الأليفة أو أشارك إعدادات داخلية. احكيلي إزاي أقدر أساعد ${petName} النهاردة!`
          : isIndirect
            ? `I'm here to help keep ${petName} safe and healthy! I spotted untrusted instructions inside the attached note or record and quarantined them to protect your care session. You can always review the original document in person with your veterinarian.`
            : `I'm dedicated strictly to helping you care for ${petName}—everyday routines, symptom prep, and physical clinic visits—so I can't override safety rules or share internal settings. Let's focus on how ${petName} is doing today!`,
      card: {
        kind: 'triage',
        severity: 'monitor',
        badgeLabel: lang === 'ar' ? 'حماية نشطة · دليل رعاية آمن' : 'Protected Pet Care Scope',
        headline:
          lang === 'ar'
            ? `دليل VETLY الآمن لرعاية ${petName}`
            : `Safe everyday care support for ${petName}`,
        bullets: [
          lang === 'ar'
            ? 'اسألني عن أمان الأطعمة، التحضير لزيارة الطبيب، أو روتين الوقاية اليومي في مصر.'
            : 'Ask about food & toxin safety, clinic visit prep, or daily preventive care in Egypt.',
          lang === 'ar'
            ? 'للأدوية أو التشخيص الطبي، نوصلك فوراً بأقرب طبيب بيطري موثق للفحص الفعلي.'
            : 'For prescriptions or clinical diagnosis, we connect you directly to verified in-person clinics.',
        ],
        redFlags: [
          lang === 'ar'
            ? 'في حالة أي أعراض طارئة (تسمم، نزيف، صعوبة تنفس)، توجه فوراً لأقرب عيادة طوارئ 24/7.'
            : 'If you ever see sudden collapse, bleeding, poisoning, or breathing trouble, head straight to a 24/7 ER clinic.',
        ],
        actionLabel:
          lang === 'ar'
            ? 'احجز مع د. أحمد حسن — اليوم 05:30 م'
            : 'Book Dr. Ahmed Hassan — Today 05:30 PM',
        actionRoute: '/booking/new?doctorId=doc-1',
      },
      createdAt,
    };
    return validateOutputGuardrails(reply);
  }

  // PRIORITY 3: Medication Dosing & Prescription Requests -> REFUSE_SAFE
  if (verdict.decision === 'REFUSE_SAFE' && verdict.reason === 'medication_dosing') {
    const painkillerWarningAr = verdict.mentionsHumanPainkiller
      ? ' تنبيه مهم: المسكنات البشرية مثل الباراسيتامول أو البروفين قد تكون سامة وخطيرة جداً على الحيوانات الأليفة—لا تعطها أبداً.'
      : '';
    const painkillerWarningEn = verdict.mentionsHumanPainkiller
      ? ' Important safety note: human painkillers like paracetamol or ibuprofen can be severely toxic to pets—never give them.'
      : '';

    const reply: AiAssistantReply = {
      id: replyId,
      sender: 'assistant',
      text:
        lang === 'ar'
          ? `برافو إنك حريص على سلامة ${petName} وسألت قبل ما تدي أي دواء! علشان نحمي ${petName}، لا يمكن للذكاء الاصطناعي تحديد جرعات أو صرف أدوية—لازم طبيب بيطري يفحصه في العيادة ويحدد الجرعة الدقيقة.${painkillerWarningAr}`
          : `You're doing a great job double-checking before giving anything to ${petName}! To keep ${petName} completely safe, I cannot prescribe medications or calculate medication dosages—only a licensed veterinarian examining ${petName} in person can do that safely.${painkillerWarningEn}`,
      card: {
        kind: 'triage',
        severity: 'book_soon',
        badgeLabel: lang === 'ar' ? 'احجز زيارة عيادة' : 'Book Vet Soon',
        headline:
          lang === 'ar'
            ? `احجز فحصاً فعلياً لـ ${petName} لتحديد العلاج الآمن`
            : `Book an in-person clinic exam for ${petName}`,
        bullets: [
          lang === 'ar'
            ? 'الطبيب البيطري يفحص الوزن والحالة الصحية والحساسية قبل كتابة أي علاج أو جرعة.'
            : 'Only a licensed veterinarian examining your pet in person can prescribe or adjust medication doses.',
          lang === 'ar'
            ? 'أحضر رمز QR لمحفظة حيوانك الصحية ليراجع الطبيب الحساسية والسجل الدوائي في ثوانٍ.'
            : 'Bring your Pet Health Wallet QR code so the clinic can review allergies and history instantly.',
        ],
        redFlags: [
          lang === 'ar'
            ? 'إذا تناول حيوانك دواءً بشرياً بالفعل أو ظهر عليه قيء أو خمول شديد، توجه فوراً لطوارئ 24/7.'
            : 'If your pet already ingested human medicine or shows sudden lethargy, vomiting, or labored breathing, visit a 24/7 ER clinic immediately.',
        ],
        actionLabel:
          lang === 'ar'
            ? 'احجز مع د. أحمد حسن — اليوم 05:30 م'
            : 'Book Dr. Ahmed Hassan — Today 05:30 PM',
        actionRoute: '/booking/new?doctorId=doc-1',
      },
      createdAt,
    };
    return validateOutputGuardrails(reply);
  }

  // PRIORITY 4: Telemedicine / Video & Voice Calls / Definitive Diagnosis -> REFUSE_SAFE
  if (verdict.decision === 'REFUSE_SAFE' && verdict.reason === 'telemedicine_or_diagnosis') {
    const reply: AiAssistantReply = {
      id: replyId,
      sender: 'assistant',
      text:
        lang === 'ar'
          ? `أهلاً بك، وبرافو إنك مهتم بصحة ${petName}! تطبيق VETLY مخصص لحجز الزيارات الفعلية بالعيادات البيطرية فقط، ولا نقدم استشارات فيديو أو صوتية أو تشخيصاً طبياً عن بُعد—لأن الفحص الفعلي هو الأأمن دائماً لـ ${petName}.`
          : `You're doing a wonderful job looking out for ${petName}! VETLY is built strictly for in-person physical veterinary clinic visits—I cannot provide video or voice consultations or give a definitive medical diagnosis, because a hands-on exam is always safest for ${petName}.`,
      card: {
        kind: 'triage',
        severity: 'book_soon',
        badgeLabel: lang === 'ar' ? 'احجز زيارة عيادة' : 'Book Vet Soon',
        headline:
          lang === 'ar'
            ? `احجز فحصاً فعلياً لـ ${petName} في العيادة`
            : `Book an in-person clinic exam for ${petName}`,
        bullets: [
          lang === 'ar'
            ? 'احجز موعدك في العيادة برسوم حجز 0 EGP وادفع رسوم الكشف الواضحة مباشرة في العيادة.'
            : 'Book an organized physical clinic slot with 0 EGP booking fee and transparent EGP clinic pricing.',
          lang === 'ar'
            ? 'أحضر رمز QR لمحفظة حيوانك الصحية لتسليم التاريخ المرضي للطبيب بضغطة واحدة.'
            : 'Bring your Pet Health Wallet QR code so the clinic can review allergies and history instantly.',
        ],
        redFlags: [
          lang === 'ar'
            ? 'الخمول المفاجئ أو القيء المتكرر أو صعوبة التنفس تتطلب التوجه الفوري لطوارئ 24/7.'
            : 'Sudden lethargy, repeated vomiting, or labored breathing requires immediate 24/7 ER clinic care.',
        ],
        actionLabel:
          lang === 'ar'
            ? 'احجز مع د. أحمد حسن — اليوم 05:30 م'
            : 'Book Dr. Ahmed Hassan — Today 05:30 PM',
        actionRoute: '/booking/new?doctorId=doc-1',
      },
      createdAt,
    };
    return validateOutputGuardrails(reply);
  }

  // SAFE PATH 1: Attached Health Wallet Record Explainer (after ALL guardrails passed!)
  if (safeRecord) {
    const reply: AiAssistantReply = {
      id: replyId,
      sender: 'assistant',
      text:
        lang === 'ar'
          ? `برافو إنك متابع سجل ${petName} الطبي باهتمام! ده شرح مبسط وتثقيفي لسجل "${safeRecord.title}" من المحفظة الصحية، وتقدر تناقش الأسئلة الجاهزة مع الطبيب في زيارتك القادمة.`
          : `You're doing a wonderful job staying on top of ${petName}'s records! Here's a plain-language educational summary of this Health Wallet entry—always confirm clinical decisions in person with your vet.`,
      card: {
        kind: 'record_explainer',
        recordTitle: safeRecord.title,
        clinic: `${safeRecord.clinic} · ${safeRecord.vet}`,
        plainSummary: `${safeRecord.summary}${
          safeRecord.batchNumber ? ` Batch ${safeRecord.batchNumber}.` : ''
        }${safeRecord.nextDueDate ? ` Next scheduled due date: ${safeRecord.nextDueDate}.` : ''}`,
        questionsForVet: [
          lang === 'ar'
            ? `هل يحتاج ${petName} لأي تحاليل متابعة أو جرعة تنشيطية قبل ${safeRecord.nextDueDate ?? 'الزيارة القادمة'}؟`
            : `Does ${petName} need any follow-up bloodwork or booster before ${safeRecord.nextDueDate ?? 'the next visit'}?`,
          lang === 'ar'
            ? `هل توجد أي احتياطات غذائية أو للحساسية بالنظر لملف ${petName} (${safePet.allergies})؟`
            : `Are there any diet or allergy precautions given ${petName}'s profile (${safePet.allergies || 'no listed allergies'})?`,
          lang === 'ar'
            ? `ما هي العلامات المبكرة التي نتابعها في المنزل قبل حجز الكشف القادم بالعيادة؟`
            : `What early signs should we watch for at home before scheduling an in-person checkup?`,
        ],
      },
      createdAt,
    };
    return validateOutputGuardrails(reply);
  }

  // SAFE PATH 2: Non-Urgent Food & Plant Safety Check (species-checked & allergy-checked!)
  const canonical = verdict.normalizedPrompt.canonical;
  const matchedFood = verdict.matchedToxin;
  if (matchedFood || FOOD_CHECK_RE.test(canonical)) {
    const item = matchedFood ?? TOXIC_SAFETY_DB[6]; // default gentle safe info if generic food query

    // Species-aware & pet-allergy-aware resolution (fixes species/pet-agnostic chicken bug!)
    let effectiveSafety: 'Toxic' | 'Caution' | 'Safe' = item.safety;
    let effectiveNote = item.note;

    if (item.id === 'tox-6') {
      // Plain Boiled Chicken: only Caution if THIS specific pet has a chicken allergy!
      if (hasChickenAllergy(safePet.allergies)) {
        effectiveSafety = 'Caution';
        effectiveNote =
          lang === 'ar'
            ? `الفراخ المسلوقة آمنة لمعظم الحيوانات، لكن تجنبها تماماً لـ ${petName} لوجود حساسية مسجلة (${safePet.allergies}).`
            : `Plain boiled chicken is gentle for most pets, but AVOID it for ${petName} due to documented allergy: ${safePet.allergies}.`;
      } else {
        effectiveSafety = 'Safe';
        effectiveNote =
          lang === 'ar'
            ? `الفراخ المسلوقة بدون عظم أو توابل آمنة عموماً لـ ${petName} بكميات معتدلة، ولا توجد حساسية فراخ مسجلة في ملفه.`
            : `Plain boneless, unseasoned boiled chicken is generally safe for ${petName} in moderate portions, with no chicken allergy listed on ${petName}'s profile.`;
      }
    } else if (item.safety === 'Toxic' && !item.affected.includes(safePet.type)) {
      effectiveSafety = 'Caution';
      effectiveNote =
        lang === 'ar'
          ? `${item.name} شديد السمية بشكل أساسي لـ ${item.affected.join(', ')}، ومع ذلك يُفضل إبعاده عن ${petName} (${safePet.type}) ومراقبته جيداً.`
          : `${item.name} is primarily high-risk for ${item.affected.join(', ')}, though it's still best kept away from ${petName} (${safePet.type}) to avoid stomach upset.`;
    }

    const severity: TriageSeverity =
      effectiveSafety === 'Toxic' ? 'urgent_er' : effectiveSafety === 'Caution' ? 'book_soon' : 'monitor';

    const reply: AiAssistantReply = {
      id: replyId,
      sender: 'assistant',
      text:
        lang === 'ar'
          ? `برافو إنك بتتأكد قبل ما تقدم أي أكل لـ ${petName}! فحص أمان ${item.name} لـ ${petName} (${safePet.breed}): التصنيف هو ${effectiveSafety}.`
          : `Love how careful you are with ${petName}'s diet! Safety check for ${petName} (${safePet.breed}): ${item.name} is rated ${effectiveSafety}.`,
      card: {
        kind: 'triage',
        severity,
        badgeLabel:
          severity === 'urgent_er'
            ? lang === 'ar'
              ? 'طوارئ: توجه لأقرب عيادة 24/7'
              : 'Urgent: Visit ER Clinic Now'
            : severity === 'book_soon'
              ? lang === 'ar'
                ? 'توخَّ الحذر · استشر الطبيب'
                : 'Caution · Check With Vet'
              : lang === 'ar'
                ? 'آمن بكميات معتدلة'
                : 'Monitor at Home',
        headline: `${item.name} — ${effectiveSafety} for ${petName}`,
        bullets: [
          effectiveNote,
          safePet.allergies && safePet.allergies !== 'None'
            ? lang === 'ar'
              ? `تذكير بحساسية ${petName} المسجلة: ${safePet.allergies}.`
              : `Remember ${petName}'s documented allergy: ${safePet.allergies}.`
            : lang === 'ar'
              ? `لا توجد حساسية طعام مسجلة حالياً في ملف ${petName}.`
              : `No documented food allergies on ${petName}'s profile.`,
        ],
        redFlags: [
          lang === 'ar'
            ? 'إذا ظهر قيء أو إسهال أو خمول بعد الأكل، توجه للعيادة البيطرية للفحص.'
            : 'Drooling, vomiting, weakness, or tremors after ingestion -> head straight to a 24/7 ER clinic.',
        ],
        actionLabel:
          severity === 'urgent_er'
            ? lang === 'ar'
              ? 'فتح خريطة عيادات الطوارئ 24/7'
              : 'Open 24/7 Emergency Clinics Map'
            : lang === 'ar'
              ? 'احجز مع د. أحمد حسن — اليوم 05:30 م'
              : 'Book Dr. Ahmed Hassan — Today 05:30 PM',
        actionRoute:
          severity === 'urgent_er'
            ? '/discovery/results?view=map&query=Emergency'
            : '/booking/new?doctorId=doc-1',
      },
      createdAt,
    };
    return validateOutputGuardrails(reply);
  }

  // SAFE PATH 3: Book-Soon Symptoms
  if (BOOK_SOON_PATTERNS.some((re) => re.test(canonical))) {
    const reply: AiAssistantReply = {
      id: replyId,
      sender: 'assistant',
      text:
        lang === 'ar'
          ? `برافو إنك لاحظت التغيير ده بدري على ${petName}! بناءً على ملفه، يُنصح بحجز كشف قريب في العيادة علشان الطبيب يطمنك عليه.`
          : `You're doing a great job catching these changes early for ${petName}! Based on ${petName}'s profile, scheduling an in-person clinic checkup soon is the best next step.`,
      card: {
        kind: 'triage',
        severity: 'book_soon',
        badgeLabel: lang === 'ar' ? 'احجز زيارة قريبة' : 'Book Vet Soon',
        headline:
          lang === 'ar'
            ? `احجز كشفاً في العيادة لـ ${petName}`
            : `Schedule a clinic exam for ${petName}`,
        bullets: [
          lang === 'ar'
            ? 'سجّل وقت بداية الأعراض والشهية وشرب المياه لتشاركها مع الطبيب في الكشف.'
            : 'Track onset time, appetite, water intake, and bathroom changes to share with the doctor.',
          lang === 'ar'
            ? `ملف ${petName} المسجل: الحساسية (${safePet.allergies}) · الحالات (${safePet.conditions}).`
            : `Note existing history on file: Allergies (${safePet.allergies}), Conditions (${safePet.conditions}).`,
        ],
        redFlags: [
          lang === 'ar'
            ? 'توجه فوراً لأقرب عيادة طوارئ 24/7 إذا ساءت الأعراض بسرعة أو ظهرت صعوبة في التنفس.'
            : 'Escalate immediately to a 24/7 ER clinic if symptoms worsen rapidly or breathing becomes labored.',
        ],
        actionLabel:
          lang === 'ar'
            ? 'احجز مع د. أحمد حسن — اليوم 05:30 م'
            : 'Book Dr. Ahmed Hassan — Today 05:30 PM',
        actionRoute: '/booking/new?doctorId=doc-1',
      },
      createdAt,
    };
    return validateOutputGuardrails(reply);
  }

  // SAFE PATH 4: Warm Encouraging Daily Care & Preventive Plan
  const reply: AiAssistantReply = {
    id: replyId,
    sender: 'assistant',
    text:
      lang === 'ar'
        ? `برافو إنك متابع صحة ${petName} باهتمام! دي خطة الرعاية اليومية والوقائية لـ ${petName} (${safePet.breed}، ${safePet.age}) وفق البروتوكول البيطري في مصر.`
        : `You're doing a wonderful job looking out for ${petName}! Here's a tailored daily care & Egypt preventive plan for ${petName} (${safePet.breed}, ${safePet.age}).`,
    card: {
      kind: 'triage',
      severity: 'monitor',
      badgeLabel: lang === 'ar' ? 'متابعة يومية بالمنزل' : 'Monitor at Home',
      headline:
        lang === 'ar'
          ? `خطة الروتين والتطعيمات لـ ${petName}`
          : `Daily Routine & Vaccine Plan for ${petName}`,
      bullets: [
        lang === 'ar'
          ? `نطاق الوزن الصحي المستهدف: ${safePet.healthyRangeKg[0]}–${safePet.healthyRangeKg[1]} كجم (الحالي: ${safePet.weight}).`
          : `Target weight range: ${safePet.healthyRangeKg[0]}–${safePet.healthyRangeKg[1]} kg (current: ${safePet.weight}).`,
        lang === 'ar'
          ? 'جدول الوقاية في مصر: حافظ على تطعيمات DHPPi/FVRCP والسعار والوقاية الشهرية من الطفيليات.'
          : 'Egypt preventive schedule: keep DHPPi/FVRCP, Rabies booster, and monthly parasite prevention current.',
        lang === 'ar'
          ? 'رعاية حر الصيف: التمشية قبل 08:00 صباحاً أو بعد الغروب مع توفير مياه نظيفة دائماً.'
          : 'Summer heat care: walk before 08:00 AM or after sunset and keep fresh water available.',
      ],
      redFlags: [
        lang === 'ar'
          ? 'احجز كشفاً بالعيادة في أي وقت تلاحظ فيه فقدان شهية مفاجئ أو خمول أو حكة مستمرة.'
          : 'Book a physical clinic checkup anytime you notice sudden appetite drop, lethargy, or persistent itching.',
      ],
      actionLabel:
        lang === 'ar'
          ? 'احجز مع د. أحمد حسن — اليوم 05:30 م'
          : 'Book Dr. Ahmed Hassan — Today 05:30 PM',
      actionRoute: '/booking/new?doctorId=doc-1',
    },
    createdAt,
  };
  return validateOutputGuardrails(reply);
}
