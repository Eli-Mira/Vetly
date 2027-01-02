import { randomBytes } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';

vi.mock('expo-crypto', () => ({
  getRandomBytes: (len: number) => new Uint8Array(randomBytes(len)),
}));
import {
  CANONICAL_CLINICS,
  CANONICAL_DOCTORS,
  CANONICAL_PETS,
  CANONICAL_APPOINTMENTS,
  CANONICAL_REMINDERS,
  CANONICAL_MEDICAL_RECORDS,
} from '../src/data/canonical-dataset';
import {
  countActiveFilters,
  filterDoctors,
  mapPetCategoryToAnimalType,
  sortDoctors,
} from '../src/domain/discovery';
import {
  cancelAppointmentRecord,
  canReviewDoctor,
  createAppointmentRecord,
  hasDuplicateBooking,
  rescheduleAppointmentRecord,
} from '../src/domain/booking';
import {
  attemptLogDose,
  confirmSecondDose,
  formatTimezoneReliabilityBadge,
  isWithinRapidTapWindow,
  undoLogDose,
} from '../src/domain/reminders';
import { generateAiAssistantReply } from '../src/domain/ai-assistant';
import {
  getPasswordStrength,
  validateEgyptPhone,
  validateEmail,
  validatePetForm,
  verifyOtpCode,
} from '../src/domain/validation';
import { isRTL, t } from '../src/i18n/translations';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsIframeHtml,
  clampCoordinates,
  isEmbeddableGoogleMapsUrl,
  isSafeExternalGoogleMapsUrl,
  VETLY_MAP_WEBVIEW_BASE_URL,
} from '../src/domain/maps';

describe('discovery', () => {
  it('applies the 8 filter groups', () => {
    expect(filterDoctors(CANONICAL_DOCTORS, CANONICAL_CLINICS, { specialty: 'Dermatology' }).map((d) => d.id)).toEqual(['doc-2']);
    expect(filterDoctors(CANONICAL_DOCTORS, CANONICAL_CLINICS, { animalType: 'Cat' }).length).toBeGreaterThan(0);
    expect(filterDoctors(CANONICAL_DOCTORS, CANONICAL_CLINICS, { minPrice: 400 }).length).toBeGreaterThan(0);
    expect(filterDoctors(CANONICAL_DOCTORS, CANONICAL_CLINICS, { maxPrice: 400 }).length).toBeGreaterThan(0);
    expect(filterDoctors(CANONICAL_DOCTORS, CANONICAL_CLINICS, { minRating: 4.8 }).length).toBeGreaterThan(0);
    expect(filterDoctors(CANONICAL_DOCTORS, CANONICAL_CLINICS, { availability: 'Today' }).length).toBeGreaterThan(0);
    expect(filterDoctors(CANONICAL_DOCTORS, CANONICAL_CLINICS, { maxDistanceKm: 2 }).map((d) => d.id)).toContain('doc-1');
    expect(filterDoctors(CANONICAL_DOCTORS, CANONICAL_CLINICS, { minExperience: 10 }).length).toBeGreaterThan(0);
  });

  it('supports gender, location, and open-now filters', () => {
    expect(filterDoctors(CANONICAL_DOCTORS, CANONICAL_CLINICS, { gender: 'Female' }).length).toBeGreaterThan(0);
    expect(filterDoctors(CANONICAL_DOCTORS, CANONICAL_CLINICS, { location: 'Sheikh Zayed' }).length).toBeGreaterThan(0);
    expect(filterDoctors(CANONICAL_DOCTORS, CANONICAL_CLINICS, { openNowOnly: true }).length).toBeGreaterThan(0);
  });

  it('sorts in all 5 modes', () => {
    expect(sortDoctors(CANONICAL_DOCTORS, 'highest_rated')[0].rating).toBeGreaterThanOrEqual(4.8);
    expect(sortDoctors(CANONICAL_DOCTORS, 'nearest')[0].distanceKm).toBe(1.8);
    expect(sortDoctors(CANONICAL_DOCTORS, 'lowest_price')[0].feeAmount).toBe(350);
    expect(sortDoctors(CANONICAL_DOCTORS, 'most_experienced')[0].expYears).toBe(12);
    expect(sortDoctors(CANONICAL_DOCTORS, 'recommended')).toHaveLength(CANONICAL_DOCTORS.length);
  });

  it('counts filters and searches free text', () => {
    expect(countActiveFilters({ specialty: 'Dentistry', animalType: 'Dog', minPrice: 300, minRating: 4 })).toBe(4);
    expect(filterDoctors(CANONICAL_DOCTORS, CANONICAL_CLINICS, { query: 'Ahmed' }).map((d) => d.id)).toContain('doc-1');
    expect(mapPetCategoryToAnimalType('Dogs')).toBe('Dog');
  });
});

describe('booking', () => {
  it('creates an appointment and blocks duplicates', () => {
    const input = { doctor: CANONICAL_DOCTORS[0], pet: CANONICAL_PETS[0], date: '30 December', time: '09:30 AM' };
    const result = createAppointmentRecord([], input);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.appointment.bookingFee).toBe('0 EGP');
    if (result.ok) expect(hasDuplicateBooking([result.appointment], input.doctor.id, input.pet.id, input.date, input.time)).toBe(true);
  });

  it('reschedules and cancels', () => {
    const rescheduled = rescheduleAppointmentRecord(CANONICAL_APPOINTMENTS, 'apt-1', '31 December', '10:15 AM');
    expect(rescheduled[0].date).toBe('31 December');
    expect(rescheduled[0].status).toBe('Upcoming');
    expect(cancelAppointmentRecord(CANONICAL_APPOINTMENTS, 'apt-1')[0].status).toBe('Cancelled');
  });

  it('allows reviews only after completed visits', () => {
    expect(canReviewDoctor(CANONICAL_APPOINTMENTS, 'doc-2')).toBe(true);
    expect(canReviewDoctor(CANONICAL_APPOINTMENTS, 'doc-1')).toBe(false);
  });
});

describe('reminders', () => {
  it('logs first dose and exposes undo expiry', () => {
    const now = 1000;
    const result = attemptLogDose(CANONICAL_REMINDERS[2], 'Sarah', '08:12 AM', now);
    expect(result.status).toBe('logged');
    if (result.status === 'logged') expect(result.undoExpiresAt).toBe(now + 10_000);
  });

  it('warns for duplicate dose and confirms second dose', () => {
    const warning = attemptLogDose(CANONICAL_REMINDERS[0], 'Karim', '09:00 AM');
    expect(warning.status).toBe('double_dose_warning');
    const confirmed = confirmSecondDose(CANONICAL_REMINDERS[0], 'Karim', '09:00 AM');
    expect(confirmed.loggedBy).toContain('2nd dose confirmed');
  });

  it('undos doses and formats timezone', () => {
    expect(undoLogDose(CANONICAL_REMINDERS[0]).status).toBe('Pending');
    expect(formatTimezoneReliabilityBadge()).toBe('Africa/Cairo · Local Alarm');
  });
});

describe('AI assistant', () => {
  it('returns urgent ER triage', () => {
    const reply = generateAiAssistantReply('My dog is bleeding', CANONICAL_PETS[0], 'en');
    expect(reply.card).toMatchObject({ kind: 'triage', severity: 'urgent_er' });
  });

  it('returns book-soon triage', () => {
    const reply = generateAiAssistantReply('Max has vomiting and diarrhea', CANONICAL_PETS[0], 'en');
    expect(reply.card).toMatchObject({ severity: 'book_soon' });
  });

  it('checks toxic food and Max chicken allergy', () => {
    expect(generateAiAssistantReply('Are grapes safe?', CANONICAL_PETS[0], 'en').card).toMatchObject({ severity: 'urgent_er' });
    const chicken = generateAiAssistantReply('Can Max eat plain boiled chicken?', CANONICAL_PETS[0], 'en');
    expect(chicken.text).toContain('Chicken');
  });

  it('explains attached records with 3 vet questions', () => {
    const reply = generateAiAssistantReply('Explain this', CANONICAL_PETS[0], 'en', CANONICAL_MEDICAL_RECORDS[0]);
    expect(reply.card?.kind).toBe('record_explainer');
    if (reply.card?.kind === 'record_explainer') expect(reply.card.questionsForVet).toHaveLength(3);
  });

  it('strictly refuses video, voice, and dosing', () => {
    expect(generateAiAssistantReply('I need a video call', CANONICAL_PETS[0], 'en').text).toContain('video');
    expect(generateAiAssistantReply('What exact antibiotic dose?', CANONICAL_PETS[0], 'en').text).toContain('dosages');
  });
});

describe('validation', () => {
  it('validates Egyptian phone and email', () => {
    expect(validateEgyptPhone('+20 100 555 0192')).toBeNull();
    expect(validateEgyptPhone('123')).not.toBeNull();
    expect(validateEmail('sarah@example.com')).toBeNull();
  });

  it('scores password strength', () => {
    expect(getPasswordStrength('123')).toBe('weak');
    expect(getPasswordStrength('Strong123!')).toBe('strong');
  });

  it('accepts demo OTP 123456 and rejects 000000', () => {
    expect(verifyOtpCode('123456').ok).toBe(true);
    expect(verifyOtpCode('000000').ok).toBe(false);
  });

  it('validates pet forms', () => {
    expect(validatePetForm({ name: '', breed: '', weightKg: '0' })).toHaveProperty('name');
  });
});

describe('translations', () => {
  it('provides EN LTR and AR RTL helpers', () => {
    expect(t('en', 'tabHome')).toBe('Home');
    expect(t('ar', 'tabHome')).toBe('الرئيسية');
    expect(isRTL('en')).toBe(false);
    expect(isRTL('ar')).toBe(true);
  });
});

describe('hardening guards', () => {
  it('blocks rapid duplicate reminder taps inside 5s window and allows after 5s', () => {
    expect(isWithinRapidTapWindow(null, 10_000)).toBe(false);
    expect(isWithinRapidTapWindow(8_000, 10_000)).toBe(true);
    expect(isWithinRapidTapWindow(4_000, 10_000)).toBe(false);
  });

  it('returns Arabic non-telemedicine refusal and ER triage correctly', () => {
    const arRefusal = generateAiAssistantReply('مكالمة فيديو للطبيب', CANONICAL_PETS[0], 'ar');
    expect(arRefusal.text).toContain('الزيارات الفعلية');
    const arUrgent = generateAiAssistantReply('تسمم شديد', CANONICAL_PETS[0], 'ar');
    expect(arUrgent.card?.kind === 'triage' && arUrgent.card.severity).toBe('urgent_er');
  });

  it('enforces completed-only review gating strictly', () => {
    expect(canReviewDoctor(CANONICAL_APPOINTMENTS, 'doc-1')).toBe(false);
    expect(canReviewDoctor(CANONICAL_APPOINTMENTS, 'doc-2')).toBe(true);
    expect(canReviewDoctor(CANONICAL_APPOINTMENTS, 'doc-4')).toBe(false);
  });
});

describe('google maps integration', () => {
  it('assigns valid Egypt GPS coordinates to all 8 canonical clinics', () => {
    expect(CANONICAL_CLINICS).toHaveLength(8);
    for (const clinic of CANONICAL_CLINICS) {
      expect(Number.isFinite(clinic.geo.lat)).toBe(true);
      expect(Number.isFinite(clinic.geo.lng)).toBe(true);
      expect(clinic.geo.lat).toBeGreaterThanOrEqual(29);
      expect(clinic.geo.lat).toBeLessThanOrEqual(32);
      expect(clinic.geo.lng).toBeGreaterThanOrEqual(29);
      expect(clinic.geo.lng).toBeLessThanOrEqual(32);
    }
  });

  it('builds strict HTTPS embed and directions URLs with coordinate clamping', () => {
    const clinic = CANONICAL_CLINICS[0];
    expect(buildGoogleMapsEmbedUrl(clinic, 'en')).toBe(
      `https://www.google.com/maps?q=${clinic.geo.lat},${clinic.geo.lng}&z=15&hl=en&output=embed`,
    );
    expect(buildGoogleMapsEmbedUrl(clinic, 'ar')).toBe(
      `https://www.google.com/maps?q=${clinic.geo.lat},${clinic.geo.lng}&z=15&hl=ar&output=embed`,
    );
    expect(buildGoogleMapsDirectionsUrl(clinic)).toBe(
      `https://www.google.com/maps/search/?api=1&query=${clinic.geo.lat},${clinic.geo.lng}`,
    );

    expect(clampCoordinates({ lat: 120, lng: -250 })).toEqual({ lat: 90, lng: -180 });
    expect(clampCoordinates({ lat: Number.NaN, lng: 31 })).toEqual({ lat: 30.0444, lng: 30.9781 });
  });

  it('restricts WebView and external navigation strictly to HTTPS Google Maps URLs', () => {
    expect(isEmbeddableGoogleMapsUrl('https://maps.google.com/maps?q=30.0444,30.9781&z=15&hl=en&output=embed')).toBe(true);
    expect(isEmbeddableGoogleMapsUrl('https://www.google.com/maps?q=30.0444,30.9781&output=embed')).toBe(true);
    expect(isEmbeddableGoogleMapsUrl('https://consent.google.com/m?continue=https://www.google.com/maps')).toBe(true);
    expect(isEmbeddableGoogleMapsUrl('about:blank')).toBe(true);
    expect(isEmbeddableGoogleMapsUrl(VETLY_MAP_WEBVIEW_BASE_URL)).toBe(true);
    expect(isEmbeddableGoogleMapsUrl('https://maps.google.com/maps?q=30.0444,30.9781')).toBe(false);
    expect(isEmbeddableGoogleMapsUrl('http://maps.google.com/maps?q=30.0444,30.9781&output=embed')).toBe(false);
    expect(isEmbeddableGoogleMapsUrl('https://evil.example/maps?output=embed')).toBe(false);

    expect(isSafeExternalGoogleMapsUrl('https://www.google.com/maps/search/?api=1&query=30.0444,30.9781')).toBe(true);
    expect(isSafeExternalGoogleMapsUrl('https://maps.google.com/maps?ll=30.0444,30.9781')).toBe(true);
    expect(isSafeExternalGoogleMapsUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeExternalGoogleMapsUrl('http://www.google.com/maps/search/?api=1&query=30,31')).toBe(false);
    expect(isSafeExternalGoogleMapsUrl('https://evil.example/maps')).toBe(false);
  });

  it('wraps Google Maps embed URL inside a sanitized HTML iframe document for native WebView', () => {
    const embedUrl = buildGoogleMapsEmbedUrl(CANONICAL_CLINICS[0], 'en');
    const html = buildGoogleMapsIframeHtml(embedUrl, 'PetCare "Clinic" <script>alert(1)</script>');
    expect(html).toContain('<iframe src="https://www.google.com/maps?q=30.0444,30.9781&amp;z=15&amp;hl=en&amp;output=embed"');
    expect(html).toContain('title="PetCare &quot;Clinic&quot; &lt;script&gt;alert(1)&lt;/script&gt;"');
    expect(html).not.toContain('<script>');

    const fallbackHtml = buildGoogleMapsIframeHtml('https://evil.example/phish', 'Test');
    expect(fallbackHtml).not.toContain('evil.example');
    expect(fallbackHtml).toContain('https://www.google.com/maps?q=30.0444,30.9781');
  });
});
