import { Appointment, Doctor, PetProfile } from '@/data/canonical-dataset';

export interface CreateBookingInput {
  doctor: Doctor;
  pet: PetProfile;
  date: string;
  time: string;
  vetQuestions?: string[];
}

export function generateBookingRef(existingCount: number): string {
  const num = 8420 + existingCount;
  return `VTL-2026-${num}`;
}

export function hasDuplicateBooking(
  appointments: Appointment[],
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
  appointments: Appointment[],
  input: CreateBookingInput,
): { ok: true; appointment: Appointment } | { ok: false; error: string } {
  if (hasDuplicateBooking(appointments, input.doctor.id, input.pet.id, input.date, input.time)) {
    return {
      ok: false,
      error: 'An active appointment already exists for this pet, doctor, date, and time slot.',
    };
  }
  const appointment: Appointment = {
    id: `apt-${Date.now()}-${appointments.length + 1}`,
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
  };
  return { ok: true, appointment };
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
