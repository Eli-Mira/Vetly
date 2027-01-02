import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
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
import { APP_VERSION } from '@/data/changelog';
import {
  canReviewDoctor,
  cancelAppointmentRecord,
  createAppointmentRecord,
  rescheduleAppointmentRecord,
} from '@/domain/booking';
import {
  attemptLogDose,
  confirmSecondDose,
  snoozeReminderTime,
  undoLogDose,
  LogDoseResult,
} from '@/domain/reminders';
import { isRTL, Language, t as translate } from '@/i18n/translations';
import {
  checkForInAppUpdate,
  downloadAndApplyInAppUpdate,
  getLocalizedUpdateNotification,
  type InAppUpdateStatus,
  scheduleLocalizedUpdateNotification,
} from '@/services/in-app-updates';
import { clearAuthToken, setAuthToken } from './secure-auth';
import { AppRtlContext } from '../theme/rtl-context';

const STATE_KEY = 'vetly_state_v2';
const BACKUP_STORAGE_KEY = 'vetly_daily_backups_v1';
const MAX_DAILY_BACKUPS = 7;
const IN_APP_UPDATE_NOTIF_ID = 'notif-in-app-update';
const UPDATE_CHECK_DEBOUNCE_MS = 60_000;

export type AuthMode = 'anonymous' | 'guest' | 'authenticated';

export interface DailyBackupEntry {
  date: string;
  checksum: string;
  summary: string;
}

export interface VetlyState {
  authMode: AuthMode;
  onboardingSeen: boolean;
  currentVersion: string;
  lastSeenVersion: string;
  whatsNewVisible: boolean;
  updateStatus: InAppUpdateStatus;
  updateErrorMessage?: string | null;
  updateBannerDismissed: boolean;
  dailyBackups: DailyBackupEntry[];
  lastLocalBackupAt: string | null;
  localBackupCount: number;
  petQrTagMap: Record<string, string>;
  vetTransferPinHashes: Record<string, string>;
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
  favoriteSyncError?: string | null;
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
  petIds?: string[];
  doctor?: Doctor;
  pet?: PetProfile;
  pets?: PetProfile[];
  date: string;
  time: string;
  vetQuestions?: string[];
  idempotencyKey?: string;
}

interface VetlyStoreActions {
  completeOnboarding: () => void;
  continueAsGuest: () => void;
  signIn: (phone: string, name?: string, email?: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  dismissWhatsNew: () => void;
  openWhatsNew: () => void;
  checkInAppUpdateNow: () => Promise<void>;
  applyInAppUpdateNow: () => Promise<void>;
  dismissUpdateBanner: () => void;
  runLocalBackupNow: () => void;
  getPetQrTagUrl: (petId: string) => string;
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
    pinHash?: string,
  ) => VetTransferPack;
  revokeVetTransfer: (id: string) => void;
  logDose: (reminderId: string, caregiverName?: string) => LogDoseResult | null;
  confirmDoubleDoseLog: (reminderId: string, caregiverName?: string) => void;
  undoDose: (reminderId: string) => void;
  snoozeReminder: (reminderId: string, mins: 15 | 60) => void;
  skipReminder: (reminderId: string) => void;
  addReminder: (rem: ReminderInput) => void;
  inviteCaregiver: (name: string, role: Caregiver['role'], expiresAt?: string) => Caregiver;
  updateCaregiverRole: (id: string, role: Caregiver['role'], expiresAt?: string) => void;
  revokeCaregiver: (id: string) => void;
  addCheckIn: (petName: string, action: string) => void;
  toggleFavoriteDoctor: (id: string, onSync?: () => Promise<void>) => void;
  toggleFavoriteClinic: (id: string, onSync?: () => Promise<void>) => void;
  clearFavoriteSyncError: () => void;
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

export type VetlyStore = VetlyState & VetlyStoreActions & {
  favoriteSyncError: string | null;
};

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export function generateOpaqueToken(byteLength = 16): string {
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

export function computeChecksumHex(input: string): string {
  // Dual-lane 64-bit FNV-1a hex digest for fast, zero-dependency snapshot integrity checks
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch ^ ((i & 0xff) + 17);
    h2 = Math.imul(h2, 0x01000193);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function hashTransferPin(pin: string, salt?: string): string {
  // Per-pack 16-byte CSPRNG salt + stretched digest; never persisted in plaintext AsyncStorage.
  // In production, verification runs server-side via Supabase Edge Function with Argon2id/PBKDF2-SHA256.
  const effectiveSalt = salt && salt.length >= 16 ? salt : generateOpaqueToken(16);
  let acc = `vetly-pin-v2:${effectiveSalt}:${pin}`;
  for (let round = 0; round < 512; round += 1) {
    acc = computeChecksumHex(`${acc}:${round}:${effectiveSalt}`);
  }
  return `h2$${effectiveSalt}$${acc}`;
}

export function isValidPetWeightKg(kg: number): boolean {
  return Number.isFinite(kg) && kg > 0 && kg <= 120;
}

export function buildUserOwnedExportPayload(state: VetlyState) {
  return {
    exportedAt: new Date().toISOString(),
    appVersion: state.currentVersion,
    user: state.user,
    pets: state.pets,
    appointments: state.appointments,
    reviews: state.reviews,
    vaccinations: state.vaccinations,
    medicalRecords: state.medicalRecords,
    caregivers: state.caregivers,
    checkIns: state.checkIns,
    reminders: state.reminders,
    vetTransfers: state.vetTransfers,
    addresses: state.addresses,
    favoriteDoctorIds: state.favoriteDoctorIds,
    favoriteClinicIds: state.favoriteClinicIds,
    recentSearches: state.recentSearches,
    recentlyViewedDoctorIds: state.recentlyViewedDoctorIds,
    lang: state.lang,
    seasonalAlertsEnabled: state.seasonalAlertsEnabled,
    biometricEnabled: state.biometricEnabled,
    whatsappRemindersEnabled: state.whatsappRemindersEnabled,
  };
}

export function upsertRollingDailyBackups(
  existing: DailyBackupEntry[],
  nextEntry: DailyBackupEntry,
  maxDays = MAX_DAILY_BACKUPS,
): DailyBackupEntry[] {
  const withoutSameDay = existing.filter((entry) => entry.date !== nextEntry.date);
  return [nextEntry, ...withoutSameDay].slice(0, maxDays);
}

export function buildDailyBackupSnapshot(state: VetlyState, now = new Date()) {
  const date = now.toISOString().slice(0, 10);
  const payload = buildUserOwnedExportPayload(state);
  const payloadJson = JSON.stringify(payload);
  const checksum = computeChecksumHex(payloadJson);
  const summary = `${state.pets.length} pets · ${state.appointments.length} bookings · ${state.medicalRecords.length} records`;
  const entry: DailyBackupEntry = { date, checksum, summary };
  return { entry, payloadJson, timestamp: now.toISOString() };
}

function buildInitialPetQrTagMap(pets: PetProfile[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const pet of pets) {
    map[pet.id] = generateOpaqueToken(12);
  }
  return map;
}

function initialState(lang: Language = 'en'): VetlyState {
  const pets = clone(CANONICAL_PETS);
  return {
    authMode: 'anonymous',
    onboardingSeen: false,
    currentVersion: APP_VERSION,
    lastSeenVersion: APP_VERSION,
    whatsNewVisible: false,
    updateStatus: 'idle',
    updateErrorMessage: null,
    updateBannerDismissed: false,
    dailyBackups: [],
    lastLocalBackupAt: null,
    localBackupCount: 0,
    petQrTagMap: buildInitialPetQrTagMap(pets),
    vetTransferPinHashes: {},
    user: clone(CANONICAL_USER),
    pets,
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
    favoriteSyncError: null,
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
  const [hydrationDone, setHydrationDone] = useState(false);
  const hydrated = useRef(false);
  const autoBackupChecked = useRef(false);
  const skipNextPersist = useRef(false);
  const langRef = useRef<Language>(state.lang);
  const lastUpdateCheckAtRef = useRef(0);
  const updateCheckInFlightRef = useRef(false);
  const updateApplyInFlightRef = useRef(false);
  const osUpdateNotifiedRef = useRef(false);
  const favoriteDoctorIdsRef = useRef<string[]>(state.favoriteDoctorIds);
  const favoriteClinicIdsRef = useRef<string[]>(state.favoriteClinicIds);
  const favSeqRef = useRef<Map<string, number>>(new Map());

  langRef.current = state.lang;
  favoriteDoctorIdsRef.current = state.favoriteDoctorIds;
  favoriteClinicIdsRef.current = state.favoriteClinicIds;

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STATE_KEY)
      .then((raw) => {
        if (!active) return;
        if (raw) {
          try {
            const saved = JSON.parse(raw) as Partial<VetlyState>;
            const lang = saved.lang === 'ar' ? 'ar' : 'en';
            const base = initialState(lang);
            const savedPets = Array.isArray(saved.pets) ? saved.pets : base.pets;
            const mergedQrMap: Record<string, string> = {
              ...buildInitialPetQrTagMap(savedPets),
              ...(saved.petQrTagMap ?? {}),
            };
            const previousSeen = saved.lastSeenVersion ?? '2.0.1';
            const shouldShowWhatsNew =
              Boolean(saved.onboardingSeen) && previousSeen !== APP_VERSION;
            const savedBackups = Array.isArray(saved.dailyBackups)
              ? saved.dailyBackups.slice(0, MAX_DAILY_BACKUPS)
              : [];

            langRef.current = lang;
            setState({
              ...base,
              ...saved,
              currentVersion: APP_VERSION,
              lastSeenVersion: previousSeen,
              whatsNewVisible: shouldShowWhatsNew,
              updateStatus: 'idle',
              updateErrorMessage: null,
              updateBannerDismissed: false,
              favoriteSyncError: null,
              dailyBackups: savedBackups,
              localBackupCount: savedBackups.length,
              lastLocalBackupAt: saved.lastLocalBackupAt ?? null,
              petQrTagMap: mergedQrMap,
              vetTransferPinHashes: {},
              lang,
              isRTL: isRTL(lang),
              t: (key) => translate(lang, key),
            });
          } catch {
            setState(initialState());
          }
        }
      })
      .finally(() => {
        if (active) {
          hydrated.current = true;
          setHydrationDone(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const runInAppUpdateCheck = useCallback(async (force: boolean) => {
    if (updateCheckInFlightRef.current || updateApplyInFlightRef.current) return;
    const now = Date.now();
    if (!force && now - lastUpdateCheckAtRef.current < UPDATE_CHECK_DEBOUNCE_MS) {
      return;
    }

    updateCheckInFlightRef.current = true;
    lastUpdateCheckAtRef.current = now;
    if (force) {
      setState((s) => ({ ...s, updateStatus: 'checking', updateErrorMessage: null }));
    }

    try {
      const { isAvailable, error } = await checkForInAppUpdate();
      if (error) {
        if (force) {
          setState((s) => ({
            ...s,
            updateStatus: 'error',
            updateErrorMessage: translate(langRef.current, 'errUpdateCheckFailed'),
          }));
        }
        return;
      }
      if (isAvailable) {
        const activeLang = langRef.current;
        const localized = getLocalizedUpdateNotification(activeLang);
        const updateNotif: AppNotification = {
          id: IN_APP_UPDATE_NOTIF_ID,
          group: 'Today',
          type: 'announcement',
          title: localized.title,
          description: localized.body,
          time: activeLang === 'ar' ? 'الآن' : 'Just now',
          read: false,
          route: '/account/settings',
        };
        setState((s) => ({
          ...s,
          updateStatus: 'available',
          updateErrorMessage: null,
          updateBannerDismissed: false,
          notifications: [
            updateNotif,
            ...s.notifications.filter((n) => n.id !== IN_APP_UPDATE_NOTIF_ID),
          ],
        }));

        if (!osUpdateNotifiedRef.current) {
          osUpdateNotifiedRef.current = true;
          void scheduleLocalizedUpdateNotification(activeLang).catch(() => false);
        }
      } else if (force) {
        setState((s) => ({
          ...s,
          updateStatus: s.updateStatus === 'available' ? 'available' : 'up_to_date',
          updateErrorMessage: null,
        }));
      }
    } catch {
      if (force) {
        setState((s) => ({
          ...s,
          updateStatus: 'error',
          updateErrorMessage: translate(langRef.current, 'errUpdateCheckFailed'),
        }));
      }
    } finally {
      updateCheckInFlightRef.current = false;
    }
  }, []);

  // Silent in-app OTA update check on launch (after hydration) and when returning to foreground
  useEffect(() => {
    if (!hydrationDone) return;
    void runInAppUpdateCheck(false);
    if (typeof AppState?.addEventListener !== 'function') return;
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void runInAppUpdateCheck(false);
      }
    });
    return () => {
      subscription.remove();
    };
  }, [hydrationDone, runInAppUpdateCheck]);

  // Automatic daily local data backup once per day on launch after hydration
  useEffect(() => {
    if (!hydrated.current || autoBackupChecked.current) return;
    autoBackupChecked.current = true;
    const today = new Date().toISOString().slice(0, 10);
    if (state.dailyBackups.some((entry) => entry.date === today)) return;

    const snapshot = buildDailyBackupSnapshot(state);
    const nextBackups = upsertRollingDailyBackups(state.dailyBackups, snapshot.entry);
    setState((s) => ({
      ...s,
      dailyBackups: nextBackups,
      lastLocalBackupAt: snapshot.timestamp,
      localBackupCount: nextBackups.length,
    }));
    void AsyncStorage.setItem(
      BACKUP_STORAGE_KEY,
      JSON.stringify({ updatedAt: snapshot.timestamp, latestDate: snapshot.entry.date, checksum: snapshot.entry.checksum, payload: snapshot.payloadJson }),
    ).catch(() => undefined);
  }, [state]);

  useEffect(() => {
    if (!hydrated.current) return;
    if (skipNextPersist.current) {
      skipNextPersist.current = false;
      return;
    }
    const {
      t: _t,
      isRTL: _isRTL,
      whatsNewVisible: _whatsNew,
      updateStatus: _updateStatus,
      updateErrorMessage: _updateErrorMessage,
      updateBannerDismissed: _updateBannerDismissed,
      favoriteSyncError: _favoriteSyncError,
      vetTransferPinHashes: _pinHashes,
      ...persisted
    } = state;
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
      await setAuthToken(`vetly-session-${generateOpaqueToken(16)}`);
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
      skipNextPersist.current = true;
      favSeqRef.current.clear();
      try {
        await clearAuthToken();
      } finally {
        await AsyncStorage.removeItem(STATE_KEY).catch(() => undefined);
        await AsyncStorage.removeItem(BACKUP_STORAGE_KEY).catch(() => undefined);
        setState(initialState(state.lang));
      }
    },
    deleteAccount: async () => {
      skipNextPersist.current = true;
      favSeqRef.current.clear();
      try {
        await clearAuthToken();
      } finally {
        await AsyncStorage.removeItem(STATE_KEY).catch(() => undefined);
        await AsyncStorage.removeItem(BACKUP_STORAGE_KEY).catch(() => undefined);
        setState(initialState());
      }
    },
    dismissWhatsNew: () => setState((s) => ({
      ...s,
      whatsNewVisible: false,
      lastSeenVersion: APP_VERSION,
    })),
    openWhatsNew: () => setState((s) => ({
      ...s,
      whatsNewVisible: true,
    })),
    checkInAppUpdateNow: () => runInAppUpdateCheck(true),
    applyInAppUpdateNow: async () => {
      if (updateApplyInFlightRef.current) return;
      updateApplyInFlightRef.current = true;
      setState((s) => ({
        ...s,
        updateStatus: 'downloading',
        updateErrorMessage: null,
        updateBannerDismissed: false,
      }));
      try {
        const result = await downloadAndApplyInAppUpdate(langRef.current);
        setState((s) => ({
          ...s,
          updateStatus: result.applied ? 'ready' : 'error',
          updateErrorMessage: result.applied
            ? null
            : (result.error ?? translate(langRef.current, 'errUpdateDownloadFailed')),
        }));
      } catch {
        setState((s) => ({
          ...s,
          updateStatus: 'error',
          updateErrorMessage: translate(langRef.current, 'errUpdateDownloadFailed'),
        }));
      } finally {
        updateApplyInFlightRef.current = false;
      }
    },
    dismissUpdateBanner: () => setState((s) => ({
      ...s,
      updateBannerDismissed: true,
    })),
    runLocalBackupNow: () => {
      const snapshot = buildDailyBackupSnapshot(state);
      const nextBackups = upsertRollingDailyBackups(state.dailyBackups, snapshot.entry);
      setState((s) => ({
        ...s,
        dailyBackups: nextBackups,
        lastLocalBackupAt: snapshot.timestamp,
        localBackupCount: nextBackups.length,
      }));
      void AsyncStorage.setItem(
        BACKUP_STORAGE_KEY,
        JSON.stringify({
          updatedAt: snapshot.timestamp,
          latestDate: snapshot.entry.date,
          checksum: snapshot.entry.checksum,
          payload: snapshot.payloadJson,
        }),
      ).catch(() => undefined);
    },
    getPetQrTagUrl: (petId: string) => {
      const opaque = state.petQrTagMap[petId];
      if (opaque) return `https://vetly.app/t/${opaque}`;
      const generated = generateOpaqueToken(12);
      setState((s) => ({
        ...s,
        petQrTagMap: { ...s.petQrTagMap, [petId]: s.petQrTagMap[petId] ?? generated },
      }));
      return `https://vetly.app/t/${generated}`;
    },
    setLocation: (loc) => setState((s) => ({ ...s, user: { ...s.user, location: loc } })),
    updateProfile: (patch) => setState((s) => ({ ...s, user: { ...s.user, ...patch } })),
    addPet: (pet) => setState((s) => {
      const cleanName = pet.name.trim().slice(0, 60);
      const cleanBreed = pet.breed.trim().slice(0, 80);
      if (!cleanName || !cleanBreed || !isValidPetWeightKg(pet.weightKg)) {
        return s;
      }
      const weight = Math.round(pet.weightKg * 100) / 100;
      const petId = `pet-${generateOpaqueToken(6)}`;
      const next: PetProfile = {
        id: petId,
        name: cleanName,
        type: pet.type,
        breed: cleanBreed,
        age: (pet.age ?? '').trim().slice(0, 32),
        dob: (pet.dob ?? '').trim().slice(0, 32),
        gender: pet.gender ?? 'Male',
        weight: pet.weight ?? `${weight} kg`,
        weightKg: weight,
        healthyRangeKg: pet.healthyRangeKg ?? [weight, weight],
        color: (pet.color ?? '').trim().slice(0, 40),
        allergies: (pet.allergies ?? 'None').trim().slice(0, 200) || 'None',
        conditions: (pet.conditions ?? 'None').trim().slice(0, 200) || 'None',
        notes: pet.notes ? pet.notes.trim().slice(0, 300) : undefined,
        imageUrl: pet.imageUrl ?? '',
        lostAlertActive: false,
        weightHistory: [{ id: `w-${Date.now()}`, date: 'Now', kg: weight }],
      };
      return {
        ...s,
        pets: [...s.pets, next],
        petQrTagMap: { ...s.petQrTagMap, [petId]: generateOpaqueToken(12) },
      };
    }),
    updatePet: (id, patch) => setState((s) => ({
      ...s,
      pets: s.pets.map((pet) => pet.id === id ? { ...pet, ...patch } : pet),
    })),
    deletePet: (id) => setState((s) => ({ ...s, pets: s.pets.filter((pet) => pet.id !== id) })),
    logPetWeight: (petId, kg, dateLabel) => {
      if (!isValidPetWeightKg(kg)) return;
      const cleanKg = Math.round(kg * 100) / 100;
      setState((s) => ({
        ...s,
        pets: s.pets.map((pet) => pet.id === petId ? {
          ...pet,
          weightKg: cleanKg,
          weight: `${cleanKg} kg`,
          weightHistory: [...pet.weightHistory, { id: `w-${Date.now()}`, date: dateLabel ?? 'Now', kg: cleanKg }],
        } : pet),
      }));
    },
    toggleLostPetAlert: (petId) => setState((s) => ({
      ...s,
      pets: s.pets.map((pet) => pet.id === petId ? { ...pet, lostAlertActive: !pet.lostAlertActive } : pet),
    })),
    bookAppointment: (input) => {
      const doctorId = input.doctorId ?? input.doctor?.id;
      const doctor = state.doctors.find((d) => d.id === doctorId) ?? input.doctor;
      const resolveStorePet = (candidate: PetProfile | undefined) =>
        candidate ? state.pets.find((p) => p.id === candidate.id) ?? candidate : undefined;

      const resolvedPets: PetProfile[] = [];
      if (Array.isArray(input.pets) && input.pets.length > 0) {
        for (const p of input.pets) {
          const matched = resolveStorePet(p);
          if (matched) resolvedPets.push(matched);
        }
      } else if (Array.isArray(input.petIds) && input.petIds.length > 0) {
        for (const id of input.petIds) {
          const matched = state.pets.find((p) => p.id === id);
          if (matched) resolvedPets.push(matched);
        }
      } else {
        const single =
          (input.petId ? state.pets.find((p) => p.id === input.petId) : undefined) ??
          resolveStorePet(input.pet);
        if (single) resolvedPets.push(single);
      }

      if (!doctor || resolvedPets.length === 0) {
        return { ok: false, error: translate(langRef.current, 'errDoctorPetRequired') };
      }
      const result = createAppointmentRecord(state.appointments, {
        ...input,
        doctor,
        pet: resolvedPets[0],
        pets: resolvedPets,
        idempotencyKey: input.idempotencyKey,
      });
      if (result.ok && !result.deduplicated) {
        setState((s) =>
          s.appointments.some((a) => a.id === result.appointment.id)
            ? s
            : { ...s, appointments: [...s.appointments, result.appointment] },
        );
      }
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
    createVetTransfer: (petId, sections, expiresIn, pinProtected, pinHash) => {
      const opaque = generateOpaqueToken(16);
      const packId = `vt-${generateOpaqueToken(6)}`;
      const isPinEnabled = Boolean(pinProtected);
      const pack: VetTransferPack = {
        id: packId,
        petId,
        shareUrl: `https://vetly.app/handoff/${opaque}`,
        expiresIn,
        pinProtected: isPinEnabled,
        includedSections: sections,
        createdAt: new Date().toISOString().slice(0, 10),
        revoked: false,
      };
      setState((s) => ({
        ...s,
        vetTransfers: [...s.vetTransfers, pack],
        vetTransferPinHashes:
          isPinEnabled && pinHash
            ? { ...s.vetTransferPinHashes, [packId]: pinHash }
            : s.vetTransferPinHashes,
      }));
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
    inviteCaregiver: (name, role, expiresAt) => {
      const cleanName = name.trim().slice(0, 60);
      const caregiver: Caregiver = {
        id: `cg-${generateOpaqueToken(6)}`,
        name: cleanName,
        role,
        avatar: cleanName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'CG',
        status: 'Active',
        expiresAt: role === 'Temporary Sitter' ? expiresAt : undefined,
        guestPass: role === 'Temporary Sitter',
        guestPassUrl: role === 'Temporary Sitter'
          ? `https://vetly.app/guest/${generateOpaqueToken(16)}`
          : undefined,
      };
      setState((s) => ({ ...s, caregivers: [...s.caregivers, caregiver] }));
      return caregiver;
    },
    updateCaregiverRole: (id, role, expiresAt) => setState((s) => ({
      ...s,
      caregivers: s.caregivers.map((caregiver) => {
        if (caregiver.id !== id || caregiver.role === 'Owner') return caregiver;
        if (role === 'Temporary Sitter') {
          return {
            ...caregiver,
            role,
            expiresAt: expiresAt ?? caregiver.expiresAt ?? '2026-12-30',
            guestPass: true,
            guestPassUrl:
              caregiver.guestPassUrl ?? `https://vetly.app/guest/${generateOpaqueToken(16)}`,
          };
        }
        return {
          ...caregiver,
          role,
          expiresAt: undefined,
          guestPass: false,
          guestPassUrl: undefined,
        };
      }),
    })),
    revokeCaregiver: (id) => setState((s) => ({
      ...s,
      caregivers: s.caregivers.map((caregiver) =>
        caregiver.id === id && caregiver.role !== 'Owner'
          ? { ...caregiver, status: 'Revoked' }
          : caregiver),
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
    toggleFavoriteDoctor: (id, onSync) => {
      const key = `doc:${id}`;
      const seq = (favSeqRef.current.get(key) ?? 0) + 1;
      favSeqRef.current.set(key, seq);
      const wasFavorite = favoriteDoctorIdsRef.current.includes(id);
      favoriteDoctorIdsRef.current = wasFavorite
        ? favoriteDoctorIdsRef.current.filter((value) => value !== id)
        : [...favoriteDoctorIdsRef.current, id];
      setState((s) => ({
        ...s,
        favoriteSyncError: null,
        favoriteDoctorIds: wasFavorite
          ? s.favoriteDoctorIds.filter((value) => value !== id)
          : s.favoriteDoctorIds.includes(id)
            ? s.favoriteDoctorIds
            : [...s.favoriteDoctorIds, id],
      }));
      if (onSync) {
        Promise.resolve()
          .then(() => onSync())
          .catch(() => {
            if (favSeqRef.current.get(key) !== seq) return;
            const current = favoriteDoctorIdsRef.current;
            favoriteDoctorIdsRef.current = wasFavorite
              ? (current.includes(id) ? current : [...current, id])
              : current.filter((value) => value !== id);
            setState((s) => ({
              ...s,
              favoriteSyncError: translate(langRef.current, 'errFavoriteSyncFailed'),
              favoriteDoctorIds: wasFavorite
                ? (s.favoriteDoctorIds.includes(id) ? s.favoriteDoctorIds : [...s.favoriteDoctorIds, id])
                : s.favoriteDoctorIds.filter((value) => value !== id),
            }));
          });
      }
    },
    toggleFavoriteClinic: (id, onSync) => {
      const key = `clinic:${id}`;
      const seq = (favSeqRef.current.get(key) ?? 0) + 1;
      favSeqRef.current.set(key, seq);
      const wasFavorite = favoriteClinicIdsRef.current.includes(id);
      favoriteClinicIdsRef.current = wasFavorite
        ? favoriteClinicIdsRef.current.filter((value) => value !== id)
        : [...favoriteClinicIdsRef.current, id];
      setState((s) => ({
        ...s,
        favoriteSyncError: null,
        favoriteClinicIds: wasFavorite
          ? s.favoriteClinicIds.filter((value) => value !== id)
          : s.favoriteClinicIds.includes(id)
            ? s.favoriteClinicIds
            : [...s.favoriteClinicIds, id],
      }));
      if (onSync) {
        Promise.resolve()
          .then(() => onSync())
          .catch(() => {
            if (favSeqRef.current.get(key) !== seq) return;
            const current = favoriteClinicIdsRef.current;
            favoriteClinicIdsRef.current = wasFavorite
              ? (current.includes(id) ? current : [...current, id])
              : current.filter((value) => value !== id);
            setState((s) => ({
              ...s,
              favoriteSyncError: translate(langRef.current, 'errFavoriteSyncFailed'),
              favoriteClinicIds: wasFavorite
                ? (s.favoriteClinicIds.includes(id) ? s.favoriteClinicIds : [...s.favoriteClinicIds, id])
                : s.favoriteClinicIds.filter((value) => value !== id),
            }));
          });
      }
    },
    clearFavoriteSyncError: () => setState((s) => ({ ...s, favoriteSyncError: null })),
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
    setLanguage: (lang) => setState((s) => {
      const localized = getLocalizedUpdateNotification(lang);
      const notifications = s.notifications.map((n) =>
        n.id === IN_APP_UPDATE_NOTIF_ID
          ? {
              ...n,
              title: localized.title,
              description: localized.body,
              time: lang === 'ar' ? 'الآن' : 'Just now',
            }
          : n,
      );
      return {
        ...s,
        lang,
        isRTL: isRTL(lang),
        t: (key) => translate(lang, key),
        notifications,
      };
    }),
    setSeasonalAlerts: (seasonalAlertsEnabled) => setState((s) => ({ ...s, seasonalAlertsEnabled })),
    setBiometric: (biometricEnabled) => setState((s) => ({ ...s, biometricEnabled })),
    setWhatsappReminders: (whatsappRemindersEnabled) => setState((s) => ({ ...s, whatsappRemindersEnabled })),
    saveVetQuestionsForBooking: (pendingVetQuestions) => setState((s) => ({ ...s, pendingVetQuestions })),
    exportUserDataJson: () => JSON.stringify(buildUserOwnedExportPayload(state), null, 2),
  }), [state, runInAppUpdateCheck]);

  const rtlValue = useMemo(
    () => ({ isRTL: state.lang === 'ar', lang: state.lang }),
    [state.lang],
  );
  const value = useMemo(
    () => ({ ...state, ...actions, favoriteSyncError: state.favoriteSyncError ?? null }),
    [state, actions],
  );

  return (
    <VetlyStoreContext.Provider value={value}>
      <AppRtlContext.Provider value={rtlValue}>{children}</AppRtlContext.Provider>
    </VetlyStoreContext.Provider>
  );
}

export function useVetlyStore(): VetlyStore {
  const context = useContext(VetlyStoreContext);
  if (!context) throw new Error('useVetlyStore must be used within VetlyStoreProvider');
  return context;
}
