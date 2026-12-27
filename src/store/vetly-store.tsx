import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Appointment,
  AppNotification,
  CareCheckIn,
  Caregiver,
  CareReminder,
  CANONICAL_ADDRESSES,
  CANONICAL_APPOINTMENTS,
  CANONICAL_CAREGIVERS,
  CANONICAL_CHECKINS,
  CANONICAL_CLINICS,
  CANONICAL_DOCTORS,
  CANONICAL_MEDICAL_RECORDS,
  CANONICAL_NOTIFICATIONS,
  CANONICAL_PETS,
  CANONICAL_REMINDERS,
  CANONICAL_REVIEWS,
  CANONICAL_USER,
  CANONICAL_VACCINATIONS,
  CANONICAL_VET_TRANSFER,
  Clinic,
  Doctor,
  MedicalRecord,
  PetProfile,
  Review,
  SavedAddress,
  UserProfile,
  VaccinationRecord,
  VetTransferPack,
} from '@/data/canonical-dataset';
import { canReviewDoctor, cancelAppointmentRecord, createAppointmentRecord, rescheduleAppointmentRecord } from '@/domain/booking';
import { attemptLogDose, confirmSecondDose, snoozeReminderTime, undoLogDose, LogDoseResult } from '@/domain/reminders';
import { isRTL, Language, t as translate } from '@/i18n/translations';
import { clearAuthToken, setAuthToken } from './secure-auth';

const STATE_KEY = 'vetly_state_v2';

export type AuthMode = 'anonymous' | 'guest' | 'authenticated';

export interface VetlyState {
  authMode: AuthMode;
  onboardingSeen: boolean;
  user: UserProfile;
  pets: PetProfile[];
  doctors: Doctor[];
  clinics: Clinic[];
  appointments: Appointment[];
  reviews: Review[];
  vaccinations: VaccinationRecord[];
  medicalRecords: MedicalRecord[];
  caregivers: Caregiver[];
  checkIns: CareCheckIn[];
  reminders: CareReminder[];
  vetTransfers: VetTransferPack[];
  notifications: AppNotification[];
  addresses: SavedAddress[];
  favoriteDoctorIds: string[];
  favoriteClinicIds: string[];
  recentSearches: string[];
  recentlyViewedDoctorIds: string[];
  lang: Language;
  isRTL: boolean;
  t: (key: string) => string;
  seasonalAlertsEnabled: boolean;
  biometricEnabled: boolean;
  whatsappRemindersEnabled: boolean;
  pendingVetQuestions: string[];
}

export type PetInput = Partial<Omit<PetProfile, 'id' | 'weightHistory'>> &
  Pick<PetProfile, 'name' | 'type' | 'breed' | 'weightKg'>;
export type MedicalRecordInput = Omit<MedicalRecord, 'id'> & Partial<Pick<MedicalRecord, 'id'>>;
export type ReminderInput = Partial<Omit<CareReminder, 'id'>> &
  Pick<CareReminder, 'petId' | 'title' | 'category'> &
  Partial<Pick<CareReminder, 'id'>>;

export interface BookAppointmentInput {
  doctorId?: string;
  petId?: string;
  doctor?: Doctor;
  pet?: PetProfile;
  date: string;
  time: string;
  vetQuestions?: string[];
}

interface VetlyStoreActions {
  completeOnboarding: () => void;
  continueAsGuest: () => void;
  signIn: (phone: string, name?: string, email?: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  setLocation: (loc: string) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  addPet: (pet: PetInput) => void;
  updatePet: (id: string, patch: Partial<PetProfile>) => void;
  deletePet: (id: string) => void;
  logPetWeight: (petId: string, kg: number, dateLabel?: string) => void;
  toggleLostPetAlert: (petId: string) => void;
  bookAppointment: (input: BookAppointmentInput) => { ok: true; appointment: Appointment } | { ok: false; error: string };
  rescheduleAppointment: (id: string, date: string, time: string) => void;
  cancelAppointment: (id: string) => void;
  addReview: (doctorId: string, rating: number, comment: string, petType: PetProfile['type']) => Review | null;
  addMedicalRecord: (
    record: MedicalRecordInput,
    autoReminder?: { title: string; dueDate: string; petId: string },
  ) => void;
  createVetTransfer: (
    petId: string,
    sections: string[],
    expiresIn: VetTransferPack['expiresIn'],
    pinProtected: boolean,
  ) => VetTransferPack;
  revokeVetTransfer: (id: string) => void;
  logDose: (reminderId: string, caregiverName?: string) => LogDoseResult | null;
  confirmDoubleDoseLog: (reminderId: string, caregiverName?: string) => void;
  undoDose: (reminderId: string) => void;
  snoozeReminder: (reminderId: string, mins: 15 | 60) => void;
  skipReminder: (reminderId: string) => void;
  addReminder: (rem: ReminderInput) => void;
  inviteCaregiver: (name: string, role: Caregiver['role'], expiresAt?: string) => void;
  revokeCaregiver: (id: string) => void;
  addCheckIn: (petName: string, action: string) => void;
  toggleFavoriteDoctor: (id: string) => void;
  toggleFavoriteClinic: (id: string) => void;
  addRecentSearch: (q: string) => void;
  removeRecentSearch: (q: string) => void;
  markRecentlyViewed: (doctorId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addAddress: (addr: Omit<SavedAddress, 'id'> & Partial<Pick<SavedAddress, 'id'>>) => void;
  updateAddress: (id: string, patch: Partial<SavedAddress>) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  setLanguage: (lang: Language) => void;
  setSeasonalAlerts: (v: boolean) => void;
  setBiometric: (v: boolean) => void;
  setWhatsappReminders: (v: boolean) => void;
  saveVetQuestionsForBooking: (questions: string[]) => void;
  exportUserDataJson: () => string;
}

export type VetlyStore = VetlyState & VetlyStoreActions;

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function initialState(lang: Language = 'en'): VetlyState {
  return {
    authMode: 'anonymous',
    onboardingSeen: false,
    user: clone(CANONICAL_USER),
    pets: clone(CANONICAL_PETS),
    doctors: clone(CANONICAL_DOCTORS),
    clinics: clone(CANONICAL_CLINICS),
    appointments: clone(CANONICAL_APPOINTMENTS),
    reviews: clone(CANONICAL_REVIEWS),
    vaccinations: clone(CANONICAL_VACCINATIONS),
    medicalRecords: clone(CANONICAL_MEDICAL_RECORDS),
    caregivers: clone(CANONICAL_CAREGIVERS),
    checkIns: clone(CANONICAL_CHECKINS),
    reminders: clone(CANONICAL_REMINDERS),
    vetTransfers: [clone(CANONICAL_VET_TRANSFER)],
    notifications: clone(CANONICAL_NOTIFICATIONS),
    addresses: clone(CANONICAL_ADDRESSES),
    favoriteDoctorIds: ['doc-1'],
    favoriteClinicIds: ['cl-1'],
    recentSearches: ['Dr. Ahmed Hassan', 'Dermatology', 'Sheikh Zayed'],
    recentlyViewedDoctorIds: ['doc-1', 'doc-2'],
    lang,
    isRTL: isRTL(lang),
    t: (key: string) => translate(lang, key),
    seasonalAlertsEnabled: true,
    biometricEnabled: false,
    whatsappRemindersEnabled: true,
    pendingVetQuestions: [],
  };
}

const VetlyStoreContext = createContext<VetlyStore | null>(null);

export function VetlyStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<VetlyState>(() => initialState());
  const hydrated = useRef(false);
  const skipNextPersist = useRef(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STATE_KEY)
      .then((raw) => {
        if (!active) return;
        if (raw) {
          try {
            const saved = JSON.parse(raw) as Partial<VetlyState>;
            const lang = saved.lang === 'ar' ? 'ar' : 'en';
            setState({ ...initialState(lang), ...saved, lang, isRTL: isRTL(lang), t: (key) => translate(lang, key) });
          } catch {
            setState(initialState());
          }
        }
      })
      .finally(() => {
        if (active) hydrated.current = true;
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    if (skipNextPersist.current) {
      skipNextPersist.current = false;
      return;
    }
    const { t: _t, isRTL: _isRTL, ...persisted } = state;
    void AsyncStorage.setItem(STATE_KEY, JSON.stringify(persisted)).catch(() => undefined);
  }, [state]);

  const actions: VetlyStoreActions = useMemo(() => ({
    completeOnboarding: () => setState((s) => ({ ...s, onboardingSeen: true })),
    continueAsGuest: () => setState((s) => ({
      ...s,
      authMode: 'guest',
      onboardingSeen: true,
      pets: s.pets.length > 0 ? s.pets : [clone(CANONICAL_PETS[0])],
    })),
    signIn: async (phone, name, email) => {
      await setAuthToken('vetly-demo-session');
      setState((s) => ({
        ...s,
        authMode: 'authenticated',
        onboardingSeen: true,
        user: {
          ...s.user,
          phone,
          ...(name ? { fullName: name, firstName: name.split(' ')[0] } : {}),
          ...(email ? { email } : {}),
        },
      }));
    },
    signOut: async () => {
      await clearAuthToken();
      setState((s) => ({ ...s, authMode: 'anonymous' }));
    },
    deleteAccount: async () => {
      skipNextPersist.current = true;
      await clearAuthToken();
      await AsyncStorage.setItem(STATE_KEY, '').catch(() => undefined);
      await AsyncStorage.removeItem(STATE_KEY).catch(() => undefined);
      setState(initialState());
    },
    setLocation: (loc) => setState((s) => ({ ...s, user: { ...s.user, location: loc } })),
    updateProfile: (patch) => setState((s) => ({ ...s, user: { ...s.user, ...patch } })),
    addPet: (pet) => setState((s) => {
      const weight = pet.weightKg;
      const next: PetProfile = {
        id: `pet-${Date.now()}`,
        name: pet.name,
        type: pet.type,
        breed: pet.breed,
        age: pet.age ?? '',
        dob: pet.dob ?? '',
        gender: pet.gender ?? 'Male',
        weight: pet.weight ?? `${weight} kg`,
        weightKg: weight,
        healthyRangeKg: pet.healthyRangeKg ?? [weight, weight],
        color: pet.color ?? '',
        allergies: pet.allergies ?? 'None',
        conditions: pet.conditions ?? 'None',
        notes: pet.notes,
        imageUrl: pet.imageUrl ?? '',
        lostAlertActive: false,
        weightHistory: [{ id: `w-${Date.now()}`, date: 'Now', kg: weight }],
      };
      return { ...s, pets: [...s.pets, next] };
    }),
    updatePet: (id, patch) => setState((s) => ({
      ...s,
      pets: s.pets.map((pet) => pet.id === id ? { ...pet, ...patch } : pet),
    })),
    deletePet: (id) => setState((s) => ({ ...s, pets: s.pets.filter((pet) => pet.id !== id) })),
    logPetWeight: (petId, kg, dateLabel) => setState((s) => ({
      ...s,
      pets: s.pets.map((pet) => pet.id === petId ? {
        ...pet,
        weightKg: kg,
        weight: `${kg} kg`,
        weightHistory: [...pet.weightHistory, { id: `w-${Date.now()}`, date: dateLabel ?? 'Now', kg }],
      } : pet),
    })),
    toggleLostPetAlert: (petId) => setState((s) => ({
      ...s,
      pets: s.pets.map((pet) => pet.id === petId ? { ...pet, lostAlertActive: !pet.lostAlertActive } : pet),
    })),
    bookAppointment: (input) => {
      const doctor = input.doctor ?? state.doctors.find((d) => d.id === input.doctorId);
      const pet = input.pet ?? state.pets.find((p) => p.id === input.petId);
      if (!doctor || !pet) return { ok: false, error: 'A doctor and pet are required.' };
      const result = createAppointmentRecord(state.appointments, { ...input, doctor, pet });
      if (result.ok) setState((s) => ({ ...s, appointments: [...s.appointments, result.appointment] }));
      return result;
    },
    rescheduleAppointment: (id, date, time) => setState((s) => ({
      ...s,
      appointments: rescheduleAppointmentRecord(s.appointments, id, date, time),
    })),
    cancelAppointment: (id) => setState((s) => ({
      ...s,
      appointments: cancelAppointmentRecord(s.appointments, id),
    })),
    addReview: (doctorId, rating, comment, petType) => {
      if (!canReviewDoctor(state.appointments, doctorId)) return null;
      const review: Review = {
        id: `rev-${Date.now()}`,
        doctorId,
        userName: state.user.fullName,
        petType,
        rating,
        comment,
        date: new Date().toISOString().slice(0, 10),
        visitVerified: true,
      };
      setState((s) => ({ ...s, reviews: [...s.reviews, review] }));
      return review;
    },
    addMedicalRecord: (record, autoReminder) => setState((s) => {
      const nextRecord: MedicalRecord = { ...record, id: record.id ?? `rec-${Date.now()}` };
      let vaccinations = s.vaccinations;
      let reminders = s.reminders;
      if (autoReminder) {
        vaccinations = [...vaccinations, {
          id: `vac-${Date.now()}`,
          petId: autoReminder.petId,
          name: nextRecord.title,
          dateAdministered: nextRecord.date,
          nextDueDate: autoReminder.dueDate,
          status: 'Up to Date',
          clinic: nextRecord.clinic,
          vet: nextRecord.vet,
          batchNumber: nextRecord.batchNumber,
        }];
        reminders = [...reminders, {
          id: `rem-${Date.now()}`,
          petId: autoReminder.petId,
          title: autoReminder.title,
          category: 'Vaccine',
          dueDate: autoReminder.dueDate,
          period: 'Upcoming',
          schedule: 'Once',
          channels: ['Local Push', 'WhatsApp Reminder'],
          notifyAllCaregivers: true,
          timezone: 'Africa/Cairo',
          status: 'Due Soon',
        }];
      }
      return { ...s, medicalRecords: [...s.medicalRecords, nextRecord], vaccinations, reminders };
    }),
    createVetTransfer: (petId, sections, expiresIn, pinProtected) => {
      const pack: VetTransferPack = {
        id: `vt-${Date.now()}`,
        petId,
        shareUrl: `https://vetly.app/handoff/pet-${petId}-${Date.now()}`,
        expiresIn,
        pinProtected,
        includedSections: sections,
        createdAt: new Date().toISOString().slice(0, 10),
        revoked: false,
      };
      setState((s) => ({ ...s, vetTransfers: [...s.vetTransfers, pack] }));
      return pack;
    },
    revokeVetTransfer: (id) => setState((s) => ({
      ...s,
      vetTransfers: s.vetTransfers.map((pack) => pack.id === id ? { ...pack, revoked: true } : pack),
    })),
    logDose: (reminderId, caregiverName = state.user.fullName) => {
      const reminder = state.reminders.find((rem) => rem.id === reminderId);
      if (!reminder) return null;
      const result = attemptLogDose(reminder, caregiverName, new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      if (result.status === 'logged') {
        setState((s) => ({ ...s, reminders: s.reminders.map((rem) => rem.id === reminderId ? result.reminder : rem) }));
      }
      return result;
    },
    confirmDoubleDoseLog: (reminderId, caregiverName = state.user.fullName) => setState((s) => ({
      ...s,
      reminders: s.reminders.map((rem) => rem.id === reminderId
        ? confirmSecondDose(rem, caregiverName, new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
        : rem),
    })),
    undoDose: (reminderId) => setState((s) => ({
      ...s,
      reminders: s.reminders.map((rem) => rem.id === reminderId ? undoLogDose(rem) : rem),
    })),
    snoozeReminder: (reminderId, mins) => setState((s) => ({
      ...s,
      reminders: s.reminders.map((rem) => rem.id === reminderId ? snoozeReminderTime(rem, mins) : rem),
    })),
    skipReminder: (reminderId) => setState((s) => ({
      ...s,
      reminders: s.reminders.map((rem) => rem.id === reminderId ? { ...rem, status: 'Skipped' } : rem),
    })),
    addReminder: (rem) => setState((s) => ({
      ...s,
      reminders: [...s.reminders, {
        ...rem,
        id: rem.id ?? `rem-${Date.now()}`,
        period: rem.period ?? 'Upcoming',
        schedule: rem.schedule ?? 'Once',
        channels: rem.channels ?? ['Local Push'],
        notifyAllCaregivers: rem.notifyAllCaregivers ?? true,
        timezone: rem.timezone ?? 'Africa/Cairo',
        status: rem.status ?? 'Pending',
      } as CareReminder],
    })),
    inviteCaregiver: (name, role, expiresAt) => setState((s) => ({
      ...s,
      caregivers: [...s.caregivers, {
        id: `cg-${Date.now()}`,
        name,
        role,
        avatar: name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase(),
        status: 'Active',
        expiresAt,
        guestPass: role === 'Temporary Sitter',
        guestPassUrl: role === 'Temporary Sitter' ? `https://vetly.app/guest/${Date.now()}` : undefined,
      }],
    })),
    revokeCaregiver: (id) => setState((s) => ({
      ...s,
      caregivers: s.caregivers.map((caregiver) => caregiver.id === id ? { ...caregiver, status: 'Revoked' } : caregiver),
    })),
    addCheckIn: (petName, action) => setState((s) => ({
      ...s,
      checkIns: [{
        id: `ci-${Date.now()}`,
        caregiverName: s.user.fullName,
        petName,
        action,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }, ...s.checkIns],
    })),
    toggleFavoriteDoctor: (id) => setState((s) => ({
      ...s,
      favoriteDoctorIds: s.favoriteDoctorIds.includes(id)
        ? s.favoriteDoctorIds.filter((value) => value !== id)
        : [...s.favoriteDoctorIds, id],
    })),
    toggleFavoriteClinic: (id) => setState((s) => ({
      ...s,
      favoriteClinicIds: s.favoriteClinicIds.includes(id)
        ? s.favoriteClinicIds.filter((value) => value !== id)
        : [...s.favoriteClinicIds, id],
    })),
    addRecentSearch: (q) => setState((s) => {
      const clean = q.trim();
      if (!clean) return s;
      return { ...s, recentSearches: [clean, ...s.recentSearches.filter((value) => value !== clean)].slice(0, 20) };
    }),
    removeRecentSearch: (q) => setState((s) => ({
      ...s,
      recentSearches: s.recentSearches.filter((value) => value !== q),
    })),
    markRecentlyViewed: (doctorId) => setState((s) => ({
      ...s,
      recentlyViewedDoctorIds: [doctorId, ...s.recentlyViewedDoctorIds.filter((id) => id !== doctorId)].slice(0, 20),
    })),
    markNotificationRead: (id) => setState((s) => ({
      ...s,
      notifications: s.notifications.map((notification) => notification.id === id ? { ...notification, read: true } : notification),
    })),
    markAllNotificationsRead: () => setState((s) => ({
      ...s,
      notifications: s.notifications.map((notification) => ({ ...notification, read: true })),
    })),
    addAddress: (addr) => setState((s) => {
      const address: SavedAddress = { ...addr, id: addr.id ?? `addr-${Date.now()}` };
      return {
        ...s,
        addresses: address.isDefault
          ? [...s.addresses.map((item) => ({ ...item, isDefault: false })), address]
          : [...s.addresses, address],
      };
    }),
    updateAddress: (id, patch) => setState((s) => ({
      ...s,
      addresses: s.addresses.map((address) => address.id === id ? { ...address, ...patch } : address),
    })),
    deleteAddress: (id) => setState((s) => ({
      ...s,
      addresses: s.addresses.filter((address) => address.id !== id),
    })),
    setDefaultAddress: (id) => setState((s) => ({
      ...s,
      addresses: s.addresses.map((address) => ({ ...address, isDefault: address.id === id })),
    })),
    setLanguage: (lang) => setState((s) => ({
      ...s,
      lang,
      isRTL: isRTL(lang),
      t: (key) => translate(lang, key),
    })),
    setSeasonalAlerts: (seasonalAlertsEnabled) => setState((s) => ({ ...s, seasonalAlertsEnabled })),
    setBiometric: (biometricEnabled) => setState((s) => ({ ...s, biometricEnabled })),
    setWhatsappReminders: (whatsappRemindersEnabled) => setState((s) => ({ ...s, whatsappRemindersEnabled })),
    saveVetQuestionsForBooking: (pendingVetQuestions) => setState((s) => ({ ...s, pendingVetQuestions })),
    exportUserDataJson: () => JSON.stringify(
      (({ t: _t, isRTL: _isRTL, ...persisted }) => persisted)(state),
      null,
      2,
    ),
  }), [state]);

  const value = useMemo(() => ({ ...state, ...actions }), [state, actions]);

  return <VetlyStoreContext.Provider value={value}>{children}</VetlyStoreContext.Provider>;
}

export function useVetlyStore(): VetlyStore {
  const context = useContext(VetlyStoreContext);
  if (!context) throw new Error('useVetlyStore must be used within VetlyStoreProvider');
  return context;
}
