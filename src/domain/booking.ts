import * as Crypto from 'expo-crypto';
import { Appointment, Doctor, PetProfile } from '@/data/canonical-dataset';

export type IdempotentAppointment = Appointment & {
  idempotencyKey?: string;
};

export interface CreateBookingInput {
  doctor: Doctor;
  pet: PetProfile;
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

export function hasDuplicateBooking(
  appointments: ReadonlyArray<Appointment>,
  doctorId: string,
  petId: string,
  date: string,
  time: string,
): boolean {
  return appointments.some(
    (a) =>
      a.status !== 'Cancelled' &&
      a.doctorId === doctorId &&
      a.petId === petId &&
      a.date === date &&
      a.time === time,
  );
}

export function createAppointmentRecord(
  appointments: ReadonlyArray<IdempotentAppointment>,
  input: CreateBookingInput,
):
  | { ok: true; appointment: IdempotentAppointment; deduplicated?: boolean }
  | { ok: false; error: string } {
  const normalizedIdempotencyKey =
    typeof input.idempotencyKey === 'string' && input.idempotencyKey.trim().length > 0
      ? input.idempotencyKey.trim()
      : undefined;

  if (normalizedIdempotencyKey) {
    const existing = appointments.find(
      (a) => a.status !== 'Cancelled' && a.idempotencyKey === normalizedIdempotencyKey,
    );
    if (existing) {
      return { ok: true, appointment: existing, deduplicated: true };
    }
  }

  if (hasDuplicateBooking(appointments, input.doctor.id, input.pet.id, input.date, input.time)) {
    return {
      ok: false,
      error: 'An active appointment already exists for this pet, doctor, date, and time slot.',
    };
  }

  const appointment: IdempotentAppointment = {
    id: `apt-${randomHex(8)}`,
    ref: generateBookingRef(appointments.length),
    doctorId: input.doctor.id,
    doctor: input.doctor.name,
    specialty: input.doctor.specialty,
    petId: input.pet.id,
    pet: input.pet.name,
    animalType: input.pet.type,
    clinicId: input.doctor.clinicId,
    clinic: input.doctor.clinic,
    location: `${input.doctor.location}, Giza`,
    date: input.date,
    time: input.time,
    fee: input.doctor.fee,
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

export function rescheduleAppointmentRecord(
  appointments: Appointment[],
  appointmentId: string,
  newDate: string,
  newTime: string,
): Appointment[] {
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
