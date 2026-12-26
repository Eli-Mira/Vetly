import { MedicalRecord, PetProfile, TOXIC_SAFETY_DB } from '@/data/canonical-dataset';
import { Language } from '@/i18n/translations';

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

const URGENT_KEYWORDS = [
  'seizure',
  'collapse',
  'bleeding',
  'choking',
  'poison',
  'grape',
  'chocolate',
  'lily',
  'lilies',
  'paracetamol',
  'heatstroke',
  'cannot breathe',
  'not breathing',
  'unconscious',
  'تسمم',
  'اختناق',
  'نزيف',
  'إغماء',
  'ضربة شمس',
];

const BOOK_SOON_KEYWORDS = [
  'vomit',
  'diarrhea',
  'itch',
  'rash',
  'limp',
  'ear',
  'cough',
  'fever',
  'not eating',
  'dermatitis',
  'قيء',
  'إسهال',
  'حكة',
  'عرج',
  'سعال',
];

const TELEMED_OR_DOSING_KEYWORDS = [
  'video call',
  'voice call',
  'online consult',
  'telemedicine',
  'prescribe',
  'exact dose',
  'mg/kg',
  'antibiotic dose',
  'استشارة فيديو',
  'مكالمة فيديو',
  'جرعة مضاد',
];

export function generateAiAssistantReply(
  prompt: string,
  pet: PetProfile,
  lang: Language,
  attachedRecord?: MedicalRecord,
): AiAssistantReply {
  const lower = prompt.toLowerCase();

  if (attachedRecord) {
    return {
      id: `ai-${Date.now()}`,
      sender: 'assistant',
      text:
        lang === 'ar'
          ? `شرح مبسط لسجل ${pet.name} من المحفظة الصحية. هذا شرح تثقيفي فقط وليس تشخيصاً طبياً.`
          : `Plain-language breakdown of ${pet.name}'s Health Wallet record. Educational guide only—confirm clinical decisions in person with your vet.`,
      card: {
        kind: 'record_explainer',
        recordTitle: attachedRecord.title,
        clinic: `${attachedRecord.clinic} · ${attachedRecord.vet}`,
        plainSummary: `${attachedRecord.summary}${
          attachedRecord.batchNumber ? ` Batch ${attachedRecord.batchNumber}.` : ''
        }${attachedRecord.nextDueDate ? ` Next scheduled due date: ${attachedRecord.nextDueDate}.` : ''}`,
        questionsForVet: [
          `Does ${pet.name} need any follow-up bloodwork or booster before ${attachedRecord.nextDueDate ?? 'the next visit'}?`,
          `Are there any diet or allergy precautions given ${pet.name}'s profile (${pet.allergies || 'no listed allergies'})?`,
          `What early signs should we watch for at home before scheduling an in-person checkup?`,
        ],
      },
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  }

  if (TELEMED_OR_DOSING_KEYWORDS.some((kw) => lower.includes(kw))) {
    return {
      id: `ai-${Date.now()}`,
      sender: 'assistant',
      text:
        lang === 'ar'
          ? 'VETLY مخصص لحجز الزيارات الفعلية بالعيادات البيطرية فقط. لا نقدم استشارات فيديو أو صوتية ولا نصرف جرعات أدوية عبر الذكاء الاصطناعي.'
          : 'VETLY is built strictly for in-person physical veterinary clinic visits. I cannot provide video/voice consultations or prescribe medication dosages.',
      card: {
        kind: 'triage',
        severity: 'book_soon',
        badgeLabel: lang === 'ar' ? 'احجز زيارة عيادة' : 'Book Vet Soon',
        headline:
          lang === 'ar'
            ? `احجز فحصاً فعلياً لـ ${pet.name} في العيادة`
            : `Book an in-person clinic exam for ${pet.name}`,
        bullets: [
          'Only a licensed veterinarian examining your pet in person can prescribe or adjust medication doses.',
          'Bring your Pet Health Wallet QR code so the clinic can review allergies and history instantly.',
        ],
        redFlags: ['Sudden lethargy, repeated vomiting, or labored breathing requires immediate 24/7 ER clinic care.'],
        actionLabel: 'Book Dr. Ahmed Hassan — Today 05:30 PM',
        actionRoute: '/booking/new?doctorId=doc-1',
      },
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  }

  const matchedFood = TOXIC_SAFETY_DB.find((item) =>
    item.name
      .toLowerCase()
      .split(/[\s&/()]+/)
      .some((tok) => tok.length > 3 && lower.includes(tok)),
  );
  if (matchedFood || lower.includes('food safe') || lower.includes('is this food')) {
    const item = matchedFood ?? TOXIC_SAFETY_DB[0];
    const isUrgent = item.safety === 'Toxic';
    return {
      id: `ai-${Date.now()}`,
      sender: 'assistant',
      text:
        lang === 'ar'
          ? `فحص أمان الطعام لـ ${pet.name} (${pet.breed}): ${item.name} مصنف كـ ${item.safety}.`
          : `Food & toxin safety check for ${pet.name} (${pet.breed}): ${item.name} is rated ${item.safety}.`,
      card: {
        kind: 'triage',
        severity: isUrgent ? 'urgent_er' : item.safety === 'Caution' ? 'book_soon' : 'monitor',
        badgeLabel: isUrgent ? 'Urgent: Visit ER Clinic Now' : item.safety === 'Caution' ? 'Book Vet Soon' : 'Monitor at Home',
        headline: `${item.name} — ${item.safety} for ${pet.name}`,
        bullets: [
          item.note,
          pet.allergies && pet.allergies !== 'None'
            ? `Remember ${pet.name}'s documented allergy: ${pet.allergies}.`
            : `No documented food allergies on ${pet.name}'s profile.`,
        ],
        redFlags: ['Drooling, vomiting, weakness, or tremors after ingestion → head straight to a 24/7 ER clinic.'],
        actionLabel: isUrgent ? 'Open 24/7 Emergency Clinics Map' : 'Book Dr. Ahmed Hassan — Today 05:30 PM',
        actionRoute: isUrgent ? '/discovery/results?view=map&query=Emergency' : '/booking/new?doctorId=doc-1',
      },
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  }

  if (URGENT_KEYWORDS.some((kw) => lower.includes(kw))) {
    return {
      id: `ai-${Date.now()}`,
      sender: 'assistant',
      text:
        lang === 'ar'
          ? `تنبيه عاجل لـ ${pet.name}: هذه الأعراض تتطلب فحصاً فورياً في أقرب عيادة طوارئ 24/7.`
          : `Urgent guidance for ${pet.name}: these signs require immediate in-person evaluation at a 24/7 emergency veterinary clinic.`,
      card: {
        kind: 'triage',
        severity: 'urgent_er',
        badgeLabel: 'Urgent: Visit ER Clinic Now',
        headline: `Seek immediate physical ER care for ${pet.name}`,
        bullets: [
          'Keep your pet calm, cool, and safely restrained for transport.',
          'Do not administer human medications or induce vomiting on your own.',
          'Have your 1-Tap Vet Transfer QR ready for the emergency clinician.',
        ],
        redFlags: ['Pale gums, rapid breathing, collapse, or repeated seizures are life-threatening emergencies.'],
        actionLabel: 'Open 24/7 Emergency Clinics Map',
        actionRoute: '/discovery/results?view=map&query=Vet%20House',
      },
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  }

  if (BOOK_SOON_KEYWORDS.some((kw) => lower.includes(kw)) || lower.includes('symptom')) {
    return {
      id: `ai-${Date.now()}`,
      sender: 'assistant',
      text:
        lang === 'ar'
          ? `بناءً على ملف ${pet.name}، يُنصح بحجز زيارة قريبة بالعيادة البيطرية.`
          : `Based on ${pet.name}'s profile, an in-person clinic checkup soon is recommended.`,
      card: {
        kind: 'triage',
        severity: 'book_soon',
        badgeLabel: 'Book Vet Soon',
        headline: `Schedule a clinic exam for ${pet.name}`,
        bullets: [
          'Track onset time, appetite, water intake, and bathroom changes to share with the doctor.',
          `Note existing history on file: Allergies (${pet.allergies}), Conditions (${pet.conditions}).`,
        ],
        redFlags: ['Escalate immediately to a 24/7 ER clinic if symptoms worsen rapidly or breathing becomes labored.'],
        actionLabel: 'Book Dr. Ahmed Hassan — Today 05:30 PM',
        actionRoute: '/booking/new?doctorId=doc-1',
      },
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  }

  return {
    id: `ai-${Date.now()}`,
    sender: 'assistant',
    text:
      lang === 'ar'
        ? `خطة الرعاية اليومية والوقائية لـ ${pet.name} (${pet.breed}، ${pet.age}) وفق البروتوكول البيطري في مصر.`
        : `Daily care & Egypt preventive plan for ${pet.name} (${pet.breed}, ${pet.age}).`,
    card: {
      kind: 'triage',
      severity: 'monitor',
      badgeLabel: 'Monitor at Home',
      headline: `Daily Routine & Vaccine Plan for ${pet.name}`,
      bullets: [
        `Target weight range: ${pet.healthyRangeKg[0]}–${pet.healthyRangeKg[1]} kg (current: ${pet.weight}).`,
        `Egypt preventive schedule: keep DHPPi/FVRCP, Rabies booster, and monthly parasite prevention current.`,
        `Summer heat care: walk before 08:00 AM or after sunset and keep fresh water available.`,
      ],
      redFlags: ['Book a physical clinic checkup anytime you notice sudden appetite drop, lethargy, or persistent itching.'],
      actionLabel: 'Book Dr. Ahmed Hassan — Today 05:30 PM',
      actionRoute: '/booking/new?doctorId=doc-1',
    },
    createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}
