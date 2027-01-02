import * as Crypto from 'expo-crypto';
import { AnimalType, Appointment, Doctor, PetProfile } from '@/data/canonical-dataset';

export type IdempotentAppointment = Appointment & {
  idempotencyKey?: string;
};

export interface CreateBookingInput {
  doctor: Doctor;
  pet?: PetProfile;
  pets?: ReadonlyArray<PetProfile>;
  date: string;
  time: string;
  vetQuestions?: string[];
  idempotencyKey?: string;
}

export interface OrderValidationInput {
  quantity: number;
  stockAvailable: number;
  serverUnitPriceEgp: number;
  clientUnitPriceEgp?: number;
  couponCode?: string;
  redeemedCoupons?: readonly string[];
  requestedRole?: string;
}

export type OrderValidationResult =
  | {
      ok: true;
      quantity: number;
      unitPriceEgp: number;
      subtotalEgp: number;
      normalizedCouponCode?: string;
    }
  | {
      ok: false;
      code:
        | 'role_escalation_blocked'
        | 'invalid_quantity'
        | 'invalid_server_price'
        | 'price_tampering_detected'
        | 'insufficient_stock'
        | 'invalid_coupon_code'
        | 'coupon_replay_detected';
      error: string;
    };

const MAX_ORDER_QUANTITY = 20;
export const MAX_BOOKING_PETS = 20;
const COUPON_INVISIBLE_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;
const COUPON_CODE_RE = /^[A-Z0-9_-]{3,32}$/;

function randomHex(byteLength: number): string {
  let bytes: Uint8Array;
  if (typeof Crypto?.getRandomBytes === 'function') {
    bytes = Crypto.getRandomBytes(byteLength);
  } else if (typeof globalThis.crypto?.getRandomValues === 'function') {
    bytes = new Uint8Array(byteLength);
    globalThis.crypto.getRandomValues(bytes);
  } else {
    throw new Error('CSPRNG unavailable: expo-crypto or WebCrypto is required.');
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function createIdempotencyKey(): string {
  return `idem_${randomHex(16)}`;
}

export function generateBookingRef(_existingCount = 0): string {
  return `VTL-2026-${randomHex(4).toUpperCase()}`;
}

export function getAppointmentPetIds(
  appointment: Pick<Appointment, 'petId' | 'petIds'>,
): string[] {
  if (Array.isArray(appointment.petIds) && appointment.petIds.length > 0) {
    return Array.from(new Set(appointment.petIds.filter((id) => typeof id === 'string' && id.trim().length > 0)));
  }
  return appointment.petId ? [appointment.petId] : [];
}

export function getAppointmentPetNames(
  appointment: Pick<Appointment, 'pet' | 'petNames'>,
): string[] {
  if (Array.isArray(appointment.petNames) && appointment.petNames.length > 0) {
    return appointment.petNames.filter((name) => typeof name === 'string' && name.trim().length > 0);
  }
  return appointment.pet ? [appointment.pet] : [];
}

export function getAppointmentAnimalTypes(
  appointment: Pick<Appointment, 'animalType' | 'animalTypes'>,
): AnimalType[] {
  if (Array.isArray(appointment.animalTypes) && appointment.animalTypes.length > 0) {
    return Array.from(new Set(appointment.animalTypes));
  }
  return [appointment.animalType];
}

export function getAppointmentSpeciesIcon(
  appointment: Pick<Appointment, 'animalType' | 'animalTypes'>,
): 'Cat' | 'Dog' | 'PawPrint' {
  const types = getAppointmentAnimalTypes(appointment);
  if (types.length > 1) return 'PawPrint';
  if (types[0] === 'Cat') return 'Cat';
  if (types[0] === 'Dog') return 'Dog';
  return 'PawPrint';
}

export function buildBookAgainRoute(
  appointment: Pick<Appointment, 'doctorId' | 'petId' | 'petIds'>,
): string {
  const petIds = getAppointmentPetIds(appointment);
  const petQuery =
    petIds.length > 1
      ? `petIds=${encodeURIComponent(petIds.join(','))}`
      : `petId=${encodeURIComponent(appointment.petId)}`;
  return `/booking/new?doctorId=${encodeURIComponent(appointment.doctorId)}&${petQuery}`;
}

export function formatPetNamesEn(names: readonly string[]): string {
  const clean = names.filter((n) => n.trim().length > 0);
  if (clean.length === 0) return '';
  if (clean.length === 1) return clean[0];
  if (clean.length === 2) return `${clean[0]} & ${clean[1]}`;
  return `${clean.slice(0, -1).join(', ')} & ${clean[clean.length - 1]}`;
}

export function computeAppointmentFee(doctor: Pick<Doctor, 'fee' | 'feeAmount'>, petCount: number): string {
  const safeCount =
    Number.isInteger(petCount) && petCount > 1 ? Math.min(petCount, MAX_BOOKING_PETS) : 1;
  if (safeCount === 1) return doctor.fee;
  if (Number.isFinite(doctor.feeAmount) && doctor.feeAmount > 0) {
    const total = Math.round(doctor.feeAmount * safeCount);
    if (Number.isSafeInteger(total) && total > 0) {
      return `${total} EGP`;
    }
  }
  return doctor.fee;
}

export function getConflictingPetIds(
  appointments: ReadonlyArray<Appointment>,
  doctorId: string,
  petIdOrIds: string | readonly string[],
  date: string,
  time: string,
): string[] {
  const requested = Array.isArray(petIdOrIds) ? petIdOrIds : [petIdOrIds];
  if (requested.length === 0) return [];
  const conflicts = new Set<string>();
  for (const a of appointments) {
    if (a.status === 'Cancelled' || a.doctorId !== doctorId || a.date !== date || a.time !== time) {
      continue;
    }
    const bookedIds = getAppointmentPetIds(a);
    for (const id of requested) {
      if (bookedIds.includes(id)) {
        conflicts.add(id);
      }
    }
  }
  return Array.from(conflicts);
}

export function hasDuplicateBooking(
  appointments: ReadonlyArray<Appointment>,
  doctorId: string,
  petIdOrIds: string | readonly string[],
  date: string,
  time: string,
): boolean {
  return getConflictingPetIds(appointments, doctorId, petIdOrIds, date, time).length > 0;
}

function resolveBookingPets(input: Pick<CreateBookingInput, 'pet' | 'pets'>): PetProfile[] {
  const rawList = input.pets && input.pets.length > 0 ? input.pets : input.pet ? [input.pet] : [];
  const seen = new Set<string>();
  const unique: PetProfile[] = [];
  for (const pet of rawList) {
    if (pet && typeof pet.id === 'string' && pet.id.trim().length > 0 && !seen.has(pet.id)) {
      seen.add(pet.id);
      unique.push(pet);
    }
  }
  return unique;
}

export function createAppointmentRecord(
  appointments: ReadonlyArray<IdempotentAppointment>,
  input: CreateBookingInput,
):
  | { ok: true; appointment: IdempotentAppointment; deduplicated?: boolean }
  | { ok: false; error: string } {
  const selectedPets = resolveBookingPets(input);
  if (selectedPets.length === 0) {
    return {
      ok: false,
      error: 'At least one pet is required to create an appointment.',
    };
  }
  if (selectedPets.length > MAX_BOOKING_PETS) {
    return {
      ok: false,
      error: `At most ${MAX_BOOKING_PETS} pets can be included in a single appointment.`,
    };
  }

  const normalizedIdempotencyKey =
    typeof input.idempotencyKey === 'string' && input.idempotencyKey.trim().length > 0
      ? input.idempotencyKey.trim()
      : undefined;

  const petIds = selectedPets.map((p) => p.id);

  if (normalizedIdempotencyKey) {
    const existing = appointments.find(
      (a) => a.status !== 'Cancelled' && a.idempotencyKey === normalizedIdempotencyKey,
    );
    if (existing) {
      const existingIds = [...getAppointmentPetIds(existing)].sort().join(',');
      const requestedIds = [...petIds].sort().join(',');
      const sameRequest =
        existing.doctorId === input.doctor.id &&
        existing.date === input.date &&
        existing.time === input.time &&
        existingIds === requestedIds;
      if (sameRequest) {
        return { ok: true, appointment: existing, deduplicated: true };
      }
      return {
        ok: false,
        error: 'Idempotency key was already used for a different booking selection.',
      };
    }
  }

  if (hasDuplicateBooking(appointments, input.doctor.id, petIds, input.date, input.time)) {
    return {
      ok: false,
      error:
        selectedPets.length > 1
          ? 'An active appointment already exists for one of the selected pets with this doctor, date, and time slot.'
          : 'An active appointment already exists for this pet, doctor, date, and time slot.',
    };
  }

  const primaryPet = selectedPets[0];
  const petNames = selectedPets.map((p) => p.name);
  const animalTypes = selectedPets.map((p) => p.type);
  const isMultiPet = selectedPets.length > 1;

  const appointment: IdempotentAppointment = {
    id: `apt-${randomHex(8)}`,
    ref: generateBookingRef(appointments.length),
    doctorId: input.doctor.id,
    doctor: input.doctor.name,
    specialty: input.doctor.specialty,
    petId: primaryPet.id,
    pet: isMultiPet ? formatPetNamesEn(petNames) : primaryPet.name,
    animalType: primaryPet.type,
    ...(isMultiPet ? { petIds, petNames, animalTypes } : {}),
    clinicId: input.doctor.clinicId,
    clinic: input.doctor.clinic,
    location: `${input.doctor.location}, Giza`,
    date: input.date,
    time: input.time,
    fee: computeAppointmentFee(input.doctor, selectedPets.length),
    bookingFee: '0 EGP',
    status: 'Upcoming',
    createdAt: new Date().toISOString().slice(0, 10),
    vetQuestions: input.vetQuestions,
    ...(normalizedIdempotencyKey ? { idempotencyKey: normalizedIdempotencyKey } : {}),
  };

  return { ok: true, appointment };
}

export function validateOrderRequest(input: OrderValidationInput): OrderValidationResult {
  if (
    input.requestedRole !== undefined &&
    (typeof input.requestedRole !== 'string' ||
      input.requestedRole.trim().toLowerCase() !== 'user')
  ) {
    return {
      ok: false,
      code: 'role_escalation_blocked',
      error: 'Privileged roles cannot be self-assigned by client requests.',
    };
  }

  if (
    typeof input.quantity !== 'number' ||
    !Number.isInteger(input.quantity) ||
    input.quantity <= 0 ||
    input.quantity > MAX_ORDER_QUANTITY
  ) {
    return {
      ok: false,
      code: 'invalid_quantity',
      error: `Order quantity must be a whole number between 1 and ${MAX_ORDER_QUANTITY}.`,
    };
  }

  if (
    typeof input.serverUnitPriceEgp !== 'number' ||
    !Number.isFinite(input.serverUnitPriceEgp) ||
    input.serverUnitPriceEgp <= 0
  ) {
    return {
      ok: false,
      code: 'invalid_server_price',
      error: 'Item pricing is unavailable. Please refresh and try again.',
    };
  }

  if (
    input.clientUnitPriceEgp !== undefined &&
    input.clientUnitPriceEgp !== input.serverUnitPriceEgp
  ) {
    return {
      ok: false,
      code: 'price_tampering_detected',
      error: 'Price mismatch detected; server catalog pricing is strictly enforced.',
    };
  }

  if (
    typeof input.stockAvailable !== 'number' ||
    !Number.isInteger(input.stockAvailable) ||
    input.stockAvailable < 0 ||
    input.quantity > input.stockAvailable
  ) {
    return {
      ok: false,
      code: 'insufficient_stock',
      error: 'Requested quantity exceeds available pharmacy stock.',
    };
  }

  let normalizedCouponCode: string | undefined;
  if (input.couponCode !== undefined) {
    if (typeof input.couponCode !== 'string') {
      return {
        ok: false,
        code: 'invalid_coupon_code',
        error: 'Coupon code must be 3–32 characters using letters, numbers, hyphens, or underscores.',
      };
    }
    const cleanedCoupon = input.couponCode.replace(COUPON_INVISIBLE_RE, '').trim().toUpperCase();
    if (cleanedCoupon.length > 0) {
      if (!COUPON_CODE_RE.test(cleanedCoupon)) {
        return {
          ok: false,
          code: 'invalid_coupon_code',
          error: 'Coupon code must be 3–32 characters using letters, numbers, hyphens, or underscores.',
        };
      }
      normalizedCouponCode = cleanedCoupon;
    }
  }

  if (normalizedCouponCode && Array.isArray(input.redeemedCoupons)) {
    const redeemedSet = new Set(
      input.redeemedCoupons
        .filter((c): c is string => typeof c === 'string')
        .map((c) => c.replace(COUPON_INVISIBLE_RE, '').trim().toUpperCase()),
    );
    if (redeemedSet.has(normalizedCouponCode)) {
      return {
        ok: false,
        code: 'coupon_replay_detected',
        error: 'This coupon code has already been redeemed on your account.',
      };
    }
  }

  return {
    ok: true,
    quantity: input.quantity,
    unitPriceEgp: input.serverUnitPriceEgp,
    subtotalEgp: input.quantity * input.serverUnitPriceEgp,
    ...(normalizedCouponCode ? { normalizedCouponCode } : {}),
  };
}

export function hasRescheduleConflict(
  appointments: ReadonlyArray<Appointment>,
  appointmentId: string,
  newDate: string,
  newTime: string,
): boolean {
  const target = appointments.find((a) => a.id === appointmentId);
  if (!target) return false;
  const others = appointments.filter((a) => a.id !== appointmentId);
  return hasDuplicateBooking(others, target.doctorId, getAppointmentPetIds(target), newDate, newTime);
}

export function rescheduleAppointmentRecord(
  appointments: Appointment[],
  appointmentId: string,
  newDate: string,
  newTime: string,
): Appointment[] {
  if (hasRescheduleConflict(appointments, appointmentId, newDate, newTime)) {
    return appointments;
  }
  return appointments.map((a) =>
    a.id === appointmentId ? { ...a, date: newDate, time: newTime, status: 'Upcoming' } : a,
  );
}

export function cancelAppointmentRecord(
  appointments: Appointment[],
  appointmentId: string,
): Appointment[] {
  return appointments.map((a) => (a.id === appointmentId ? { ...a, status: 'Cancelled' } : a));
}

export function canReviewDoctor(appointments: Appointment[], doctorId: string): boolean {
  return appointments.some((a) => a.doctorId === doctorId && a.status === 'Completed');
}
