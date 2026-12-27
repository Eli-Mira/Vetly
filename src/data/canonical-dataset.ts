export type PetCategory = 'Dogs' | 'Cats' | 'Birds' | 'Rabbits' | 'Hamsters' | 'Other Pets';
export type AnimalType = 'Dog' | 'Cat' | 'Bird' | 'Rabbit' | 'Hamster' | 'Other';
export type AppointmentStatus = 'Upcoming' | 'Confirmed' | 'Completed' | 'Cancelled';
export type VaccineStatus = 'Up to Date' | 'Due Soon' | 'Overdue';
export type ReminderStatus = 'Pending' | 'Given' | 'Due Soon' | 'Skipped';
export type ReminderCategory =
  | 'Medication'
  | 'Vaccine'
  | 'Deworming'
  | 'Flea & Tick'
  | 'Meal'
  | 'Grooming'
  | 'Weigh-In'
  | 'Custom';

export interface UserProfile {
  firstName: string;
  fullName: string;
  location: string;
  phone: string;
  email: string;
  gender?: 'Female' | 'Male' | 'Prefer not to say';
  avatarUrl: string;
}

export interface WeightEntry {
  id: string;
  date: string;
  kg: number;
}

export interface VaccinationRecord {
  id: string;
  petId: string;
  name: string;
  dateAdministered: string;
  nextDueDate: string;
  status: VaccineStatus;
  clinic: string;
  vet: string;
  batchNumber?: string;
}

export interface MedicalRecord {
  id: string;
  petId: string;
  type: 'Exam' | 'Vaccine Sticker' | 'Lab Report' | 'Clinic Receipt' | 'Handwritten Rx';
  title: string;
  date: string;
  clinic: string;
  vet: string;
  summary: string;
  batchNumber?: string;
  dosage?: string;
  nextDueDate?: string;
  ocrConfidence?: string;
}

export interface PetProfile {
  id: string;
  name: string;
  type: AnimalType;
  breed: string;
  age: string;
  dob: string;
  gender: 'Male' | 'Female';
  weight: string;
  weightKg: number;
  healthyRangeKg: [number, number];
  color: string;
  allergies: string;
  conditions: string;
  notes?: string;
  imageUrl: string;
  lostAlertActive?: boolean;
  weightHistory: WeightEntry[];
}

export interface Doctor {
  id: string;
  name: string;
  title: string;
  specialty: string;
  exp: string;
  expYears: number;
  rating: number;
  reviews: number;
  clinicId: string;
  clinic: string;
  location: string;
  distance: string;
  distanceKm: number;
  fee: string;
  feeAmount: number;
  bookingFee: string;
  nextSlot: string;
  availabilityWindow: 'Today' | 'Tomorrow' | 'This Week';
  verified: boolean;
  syndicateVerified: boolean;
  licenseNo: string;
  clinicInspected: boolean;
  gender: 'Male' | 'Female';
  animalsTreated: AnimalType[];
  about: string;
  education: string[];
  services: string[];
  avatarUrl: string;
}

export interface Clinic {
  id: string;
  name: string;
  location: string;
  address: string;
  rating: number;
  reviews: number;
  distance: string;
  distanceKm: number;
  status: 'Open Now' | 'Closes Soon' | '24/7 ER';
  hours: string;
  phone: string;
  inspected: boolean;
  inspectionDate: string;
  services: string[];
  acceptedAnimals: AnimalType[];
  imageUrl: string;
  mapCoords: { x: number; y: number };
}

export interface Appointment {
  id: string;
  ref: string;
  doctorId: string;
  doctor: string;
  specialty: string;
  petId: string;
  pet: string;
  animalType: AnimalType;
  clinicId: string;
  clinic: string;
  location: string;
  date: string;
  time: string;
  fee: string;
  bookingFee: string;
  status: AppointmentStatus;
  createdAt: string;
  vetQuestions?: string[];
}

export interface Review {
  id: string;
  doctorId: string;
  userName: string;
  petType: AnimalType;
  rating: number;
  comment: string;
  date: string;
  visitVerified: boolean;
}

export interface Caregiver {
  id: string;
  name: string;
  role: 'Owner' | 'Co-Owner' | 'Temporary Sitter';
  avatar: string;
  status: 'Active' | 'Revoked';
  expiresAt?: string;
  guestPass?: boolean;
  guestPassUrl?: string;
}

export interface CareCheckIn {
  id: string;
  caregiverName: string;
  petName: string;
  action: string;
  time: string;
}

export interface CareReminder {
  id: string;
  petId: string;
  title: string;
  dose?: string;
  category: ReminderCategory;
  time?: string;
  dueDate?: string;
  period: 'Morning' | 'Afternoon' | 'Evening' | 'Upcoming';
  schedule: 'Once' | 'Daily' | 'Every X Hours' | 'Weekly' | 'Monthly';
  channels: ('Local Push' | 'Critical Alarm' | 'WhatsApp Reminder')[];
  notifyAllCaregivers: boolean;
  timezone: string;
  status: ReminderStatus;
  loggedBy?: string;
  loggedAt?: string;
}

export interface VetTransferPack {
  id: string;
  petId: string;
  shareUrl: string;
  expiresIn: '24 Hours' | '7 Days' | 'One-Time View';
  pinProtected: boolean;
  includedSections: string[];
  createdAt: string;
  revoked?: boolean;
}

export interface AppNotification {
  id: string;
  group: 'Today' | 'Yesterday' | 'Earlier';
  type:
    | 'booking_confirmation'
    | 'appointment_reminder'
    | 'rescheduled'
    | 'cancelled'
    | 'review_reminder'
    | 'vaccination_reminder'
    | 'announcement';
  title: string;
  description: string;
  time: string;
  read: boolean;
  route: string;
}

export interface SavedAddress {
  id: string;
  label: 'Home' | 'Work' | 'Other';
  area: string;
  street: string;
  building: string;
  details?: string;
  isDefault: boolean;
}

export interface ToxicSafetyItem {
  id: string;
  name: string;
  category: 'Food' | 'Plant' | 'Medication';
  safety: 'Toxic' | 'Caution' | 'Safe';
  affected: AnimalType[];
  note: string;
}

export const PET_CATEGORIES: PetCategory[] = [
  'Dogs',
  'Cats',
  'Birds',
  'Rabbits',
  'Hamsters',
  'Other Pets',
];

export const SPECIALTIES: string[] = [
  'General Veterinary Medicine',
  'Dermatology',
  'Dentistry',
  'Surgery',
  'Ophthalmology',
  'Internal Medicine',
  'Orthopedics',
  'Cardiology',
  'Neurology',
  'Vaccination and Preventive Care',
];

export const BREEDS_BY_ANIMAL: Record<AnimalType, string[]> = {
  Dog: ['Golden Retriever', 'German Shepherd', 'Labrador Retriever', 'Baladi', 'Husky', 'Poodle'],
  Cat: ['Shirazi', 'Egyptian Mau', 'British Shorthair', 'Siamese', 'Scottish Fold', 'Domestic Shorthair'],
  Bird: ['Cockatiel', 'Budgerigar', 'African Grey', 'Lovebird', 'Canary'],
  Rabbit: ['Holland Lop', 'Netherland Dwarf', 'Rex', 'Baladi Rabbit'],
  Hamster: ['Syrian', 'Roborovski', 'Winter White Dwarf'],
  Other: ['Guinea Pig', 'Turtle', 'Hedgehog', 'Ferret'],
};

export const EGYPT_GOVERNORATES = [
  'Sheikh Zayed, Giza',
  '6th of October, Giza',
  'Mohandessin, Giza',
  'Dokki, Giza',
  'New Cairo, Cairo',
  'Maadi, Cairo',
  'Zamalek, Cairo',
  'Heliopolis, Cairo',
  'Smouha, Alexandria',
];

export const CANONICAL_USER: UserProfile = {
  firstName: 'Sarah',
  fullName: 'Sarah Mahmoud',
  location: 'Sheikh Zayed, Giza',
  phone: '+20 100 555 0192',
  email: 'sarah.mahmoud@example.com',
  gender: 'Female',
  avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80',
};

export const CANONICAL_PETS: PetProfile[] = [
  {
    id: 'pet-1',
    name: 'Max',
    type: 'Dog',
    breed: 'Golden Retriever',
    age: '3 yrs',
    dob: '2023-05-14',
    gender: 'Male',
    weight: '28 kg',
    weightKg: 28,
    healthyRangeKg: [27, 32],
    color: 'Golden',
    allergies: 'Chicken meal',
    conditions: 'None',
    notes: 'Calm in clinic rooms; prefers lamb-based treats.',
    imageUrl: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=300&q=80',
    lostAlertActive: false,
    weightHistory: [
      { id: 'w-1', date: 'Jul', kg: 26.8 },
      { id: 'w-2', date: 'Aug', kg: 27.2 },
      { id: 'w-3', date: 'Sep', kg: 27.5 },
      { id: 'w-4', date: 'Oct', kg: 27.9 },
      { id: 'w-5', date: 'Nov', kg: 28.1 },
      { id: 'w-6', date: 'Dec', kg: 28.0 },
    ],
  },
  {
    id: 'pet-2',
    name: 'Luna',
    type: 'Cat',
    breed: 'Shirazi',
    age: '2 yrs',
    dob: '2024-08-02',
    gender: 'Female',
    weight: '4.2 kg',
    weightKg: 4.2,
    healthyRangeKg: [3.6, 4.8],
    color: 'White',
    allergies: 'None',
    conditions: 'Mild seasonal dermatitis',
    notes: 'Indoor cat; requires carrier blanket during visits.',
    imageUrl: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=300&q=80',
    lostAlertActive: false,
    weightHistory: [
      { id: 'w-7', date: 'Jul', kg: 3.9 },
      { id: 'w-8', date: 'Aug', kg: 4.0 },
      { id: 'w-9', date: 'Sep', kg: 4.1 },
      { id: 'w-10', date: 'Oct', kg: 4.1 },
      { id: 'w-11', date: 'Nov', kg: 4.2 },
      { id: 'w-12', date: 'Dec', kg: 4.2 },
    ],
  },
];

export const CANONICAL_CLINICS: Clinic[] = [
  {
    id: 'cl-1',
    name: 'PetCare Veterinary Clinic',
    location: 'Sheikh Zayed',
    address: 'Beverly Hills Strip, Sheikh Zayed, Giza',
    rating: 4.9,
    reviews: 210,
    distance: '1.8 km',
    distanceKm: 1.8,
    status: 'Open Now',
    hours: '09:00 AM – 10:00 PM',
    phone: '+20 2 3850 4120',
    inspected: true,
    inspectionDate: 'Nov 2026',
    services: ['General Exam', 'Vaccination', 'Internal Medicine', 'Digital X-Ray', 'In-House Lab'],
    acceptedAnimals: ['Dog', 'Cat', 'Bird', 'Rabbit'],
    imageUrl: 'https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?auto=format&fit=crop&w=600&q=80',
    mapCoords: { x: 28, y: 34 },
  },
  {
    id: 'cl-2',
    name: 'Happy Paws Veterinary Center',
    location: '6th of October',
    address: 'Central Axis, District 4, 6th of October, Giza',
    rating: 4.8,
    reviews: 156,
    distance: '3.4 km',
    distanceKm: 3.4,
    status: 'Open Now',
    hours: '10:00 AM – 09:00 PM',
    phone: '+20 2 3835 9080',
    inspected: true,
    inspectionDate: 'Oct 2026',
    services: ['Dermatology', 'Allergy Testing', 'Vaccination', 'Grooming Check'],
    acceptedAnimals: ['Dog', 'Cat', 'Rabbit', 'Hamster'],
    imageUrl: 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=600&q=80',
    mapCoords: { x: 52, y: 48 },
  },
  {
    id: 'cl-3',
    name: 'Vet House Clinic',
    location: 'Mohandessin',
    address: '24 Syria Street, Mohandessin, Giza',
    rating: 4.7,
    reviews: 134,
    distance: '14.2 km',
    distanceKm: 14.2,
    status: '24/7 ER',
    hours: '24 Hours (Emergency Ready)',
    phone: '+20 2 3304 7711',
    inspected: true,
    inspectionDate: 'Dec 2026',
    services: ['24/7 Emergency', 'Soft Tissue Surgery', 'Orthopedics', 'ICU Monitoring'],
    acceptedAnimals: ['Dog', 'Cat', 'Bird', 'Rabbit', 'Hamster', 'Other'],
    imageUrl: 'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?auto=format&fit=crop&w=600&q=80',
    mapCoords: { x: 74, y: 28 },
  },
  {
    id: 'cl-4',
    name: 'Animal Care Center',
    location: 'Dokki',
    address: '11 Mossadak Street, Dokki, Giza',
    rating: 4.6,
    reviews: 89,
    distance: '15.0 km',
    distanceKm: 15.0,
    status: 'Closes Soon',
    hours: '10:00 AM – 08:00 PM',
    phone: '+20 2 3761 2240',
    inspected: true,
    inspectionDate: 'Sep 2026',
    services: ['Veterinary Dentistry', 'Ultrasonic Scaling', 'Preventive Care', 'Ultrasound'],
    acceptedAnimals: ['Dog', 'Cat', 'Bird'],
    imageUrl: 'https://images.unsplash.com/photo-1601758124510-52d02ddb7cbd?auto=format&fit=crop&w=600&q=80',
    mapCoords: { x: 64, y: 68 },
  },
];

export const CANONICAL_DOCTORS: Doctor[] = [
  {
    id: 'doc-1',
    name: 'Dr. Ahmed Hassan',
    title: 'Senior Small Animal Veterinarian',
    specialty: 'General Veterinary Medicine',
    exp: '10 yrs',
    expYears: 10,
    rating: 4.9,
    reviews: 142,
    clinicId: 'cl-1',
    clinic: 'PetCare Veterinary Clinic',
    location: 'Sheikh Zayed',
    distance: '1.8 km',
    distanceKm: 1.8,
    fee: '350 EGP',
    feeAmount: 350,
    bookingFee: '0 EGP',
    nextSlot: '25 December, 05:30 PM',
    availabilityWindow: 'Today',
    verified: true,
    syndicateVerified: true,
    licenseNo: 'EG-VET-44921',
    clinicInspected: true,
    gender: 'Male',
    animalsTreated: ['Dog', 'Cat', 'Rabbit'],
    about:
      'Preventive care and diagnostic clinician focused on calm, stress-free physical exams for dogs, cats, and small companions in Sheikh Zayed.',
    education: [
      'BVSc, Faculty of Veterinary Medicine, Cairo University',
      'Diploma in Small Animal Internal Medicine',
      'Member, Egyptian Veterinary Medical Syndicate',
    ],
    services: ['General Exam', 'Vaccination', 'Preventive Screening', 'Follow-Up Visit'],
    avatarUrl: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'doc-2',
    name: 'Dr. Sarah Mohamed',
    title: 'Veterinary Dermatology Specialist',
    specialty: 'Dermatology',
    exp: '8 yrs',
    expYears: 8,
    rating: 4.8,
    reviews: 98,
    clinicId: 'cl-2',
    clinic: 'Happy Paws Veterinary Center',
    location: '6th of October',
    distance: '3.4 km',
    distanceKm: 3.4,
    fee: '400 EGP',
    feeAmount: 400,
    bookingFee: '0 EGP',
    nextSlot: '26 December, 11:00 AM',
    availabilityWindow: 'Tomorrow',
    verified: true,
    syndicateVerified: true,
    licenseNo: 'EG-VET-51803',
    clinicInspected: true,
    gender: 'Female',
    animalsTreated: ['Dog', 'Cat', 'Rabbit', 'Hamster'],
    about:
      'Specialized in chronic allergies, seasonal dermatitis, coat diagnostics, and gentle dermatological management for cats and dogs.',
    education: [
      'BVSc, Cairo University',
      'Certificate in Clinical Veterinary Dermatology',
    ],
    services: ['Skin & Coat Exam', 'Allergy Workup', 'Ear Cytology', 'Follow-Up Visit'],
    avatarUrl: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'doc-3',
    name: 'Dr. Omar Khaled',
    title: 'Lead Veterinary Surgeon',
    specialty: 'Surgery',
    exp: '12 yrs',
    expYears: 12,
    rating: 4.9,
    reviews: 115,
    clinicId: 'cl-3',
    clinic: 'Vet House Clinic',
    location: 'Mohandessin',
    distance: '14.2 km',
    distanceKm: 14.2,
    fee: '500 EGP',
    feeAmount: 500,
    bookingFee: '0 EGP',
    nextSlot: '26 December, 02:00 PM',
    availabilityWindow: 'Tomorrow',
    verified: true,
    syndicateVerified: true,
    licenseNo: 'EG-VET-33108',
    clinicInspected: true,
    gender: 'Male',
    animalsTreated: ['Dog', 'Cat', 'Bird', 'Rabbit'],
    about:
      'Twelve years in soft-tissue and orthopedic veterinary surgery with structured pre-anesthetic screening and post-op clinic follow-ups.',
    education: [
      'MVSc Veterinary Surgery, Cairo University',
      'AO VET Small Animal Orthopedics Course',
    ],
    services: ['Surgical Consult', 'Orthopedic Assessment', 'Post-Op Check', 'Emergency Triage'],
    avatarUrl: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'doc-4',
    name: 'Dr. Mariam Ali',
    title: 'Veterinary Dentistry Clinician',
    specialty: 'Dentistry',
    exp: '7 yrs',
    expYears: 7,
    rating: 4.7,
    reviews: 64,
    clinicId: 'cl-4',
    clinic: 'Animal Care Center',
    location: 'Dokki',
    distance: '15.0 km',
    distanceKm: 15.0,
    fee: '380 EGP',
    feeAmount: 380,
    bookingFee: '0 EGP',
    nextSlot: '25 December, 07:00 PM',
    availabilityWindow: 'Today',
    verified: true,
    syndicateVerified: true,
    licenseNo: 'EG-VET-60412',
    clinicInspected: true,
    gender: 'Female',
    animalsTreated: ['Dog', 'Cat', 'Bird'],
    about:
      'Focused on oral health, periodontal prevention, and gentle dental procedures for companion animals.',
    education: [
      'BVSc, Beni-Suef University',
      'Small Animal Dental Prophylaxis Certification',
    ],
    services: ['Dental Exam', 'Scaling Consult', 'Oral Hygiene Plan', 'Vaccination'],
    avatarUrl: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'doc-5',
    name: 'Dr. Youssef Adel',
    title: 'Internal Medicine Specialist',
    specialty: 'Internal Medicine',
    exp: '9 yrs',
    expYears: 9,
    rating: 4.8,
    reviews: 87,
    clinicId: 'cl-1',
    clinic: 'PetCare Veterinary Clinic',
    location: 'New Cairo',
    distance: '28.5 km',
    distanceKm: 28.5,
    fee: '420 EGP',
    feeAmount: 420,
    bookingFee: '0 EGP',
    nextSlot: '26 December, 04:30 PM',
    availabilityWindow: 'This Week',
    verified: true,
    syndicateVerified: true,
    licenseNo: 'EG-VET-49015',
    clinicInspected: true,
    gender: 'Male',
    animalsTreated: ['Dog', 'Cat'],
    about:
      'Diagnostic internal medicine specialist handling gastrointestinal, renal, endocrine, and chronic care plans.',
    education: [
      'MVSc Internal Medicine, Cairo University',
      'Abdominal Ultrasound Diagnostic Fellowship',
    ],
    services: ['Internal Medicine Exam', 'Lab Review', 'Ultrasound Consult', 'Follow-Up Visit'],
    avatarUrl: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=300&q=80',
  },
];

export const CANONICAL_APPOINTMENTS: Appointment[] = [
  {
    id: 'apt-1',
    ref: 'VTL-2026-8419',
    doctorId: 'doc-1',
    doctor: 'Dr. Ahmed Hassan',
    specialty: 'General Veterinary Medicine',
    petId: 'pet-1',
    pet: 'Max',
    animalType: 'Dog',
    clinicId: 'cl-1',
    clinic: 'PetCare Veterinary Clinic',
    location: 'Sheikh Zayed, Giza',
    date: '25 December',
    time: '05:30 PM',
    fee: '350 EGP',
    bookingFee: '0 EGP',
    status: 'Upcoming',
    createdAt: '2026-12-20',
  },
  {
    id: 'apt-2',
    ref: 'VTL-2026-7924',
    doctorId: 'doc-2',
    doctor: 'Dr. Sarah Mohamed',
    specialty: 'Dermatology',
    petId: 'pet-2',
    pet: 'Luna',
    animalType: 'Cat',
    clinicId: 'cl-2',
    clinic: 'Happy Paws Veterinary Center',
    location: '6th of October, Giza',
    date: '10 December',
    time: '11:00 AM',
    fee: '400 EGP',
    bookingFee: '0 EGP',
    status: 'Completed',
    createdAt: '2026-12-04',
  },
  {
    id: 'apt-3',
    ref: 'VTL-2026-7310',
    doctorId: 'doc-4',
    doctor: 'Dr. Mariam Ali',
    specialty: 'Dentistry',
    petId: 'pet-1',
    pet: 'Max',
    animalType: 'Dog',
    clinicId: 'cl-4',
    clinic: 'Animal Care Center',
    location: 'Dokki, Giza',
    date: '02 December',
    time: '07:00 PM',
    fee: '380 EGP',
    bookingFee: '0 EGP',
    status: 'Cancelled',
    createdAt: '2026-11-28',
  },
];

export const CANONICAL_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    doctorId: 'doc-1',
    userName: 'Nadia El-Sayed',
    petType: 'Dog',
    rating: 5,
    comment: 'Dr. Ahmed handled our Golden Retriever with zero stress and explained the vaccination schedule clearly.',
    date: '18 December 2026',
    visitVerified: true,
  },
  {
    id: 'rev-2',
    doctorId: 'doc-1',
    userName: 'Tarek Mansour',
    petType: 'Cat',
    rating: 5,
    comment: 'Clean exam room, transparent 350 EGP consultation fee, and zero waiting beyond our booked slot.',
    date: '11 December 2026',
    visitVerified: true,
  },
  {
    id: 'rev-3',
    doctorId: 'doc-2',
    userName: 'Salma Fouad',
    petType: 'Cat',
    rating: 5,
    comment: 'Resolved Luna-like seasonal dermatitis in two visits with a practical topical care plan.',
    date: '08 December 2026',
    visitVerified: true,
  },
  {
    id: 'rev-4',
    doctorId: 'doc-3',
    userName: 'Hossam Nabil',
    petType: 'Dog',
    rating: 5,
    comment: 'Thorough surgical consultation and clear post-op recovery instructions.',
    date: '05 December 2026',
    visitVerified: true,
  },
];

export const CANONICAL_VACCINATIONS: VaccinationRecord[] = [
  {
    id: 'vac-1',
    petId: 'pet-1',
    name: 'DHPPi + L4 (Nobivac)',
    dateAdministered: '2026-12-10',
    nextDueDate: '2027-12-10',
    status: 'Up to Date',
    clinic: 'PetCare Veterinary Clinic',
    vet: 'Dr. Ahmed Hassan',
    batchNumber: 'NB-88412',
  },
  {
    id: 'vac-2',
    petId: 'pet-1',
    name: 'Rabies Booster Vaccine',
    dateAdministered: '2026-01-12',
    nextDueDate: '2027-01-10',
    status: 'Due Soon',
    clinic: 'PetCare Veterinary Clinic',
    vet: 'Dr. Ahmed Hassan',
    batchNumber: 'RB-41092',
  },
  {
    id: 'vac-3',
    petId: 'pet-2',
    name: 'FVRCP (Quad Cat)',
    dateAdministered: '2026-08-05',
    nextDueDate: '2027-08-05',
    status: 'Up to Date',
    clinic: 'Happy Paws Veterinary Center',
    vet: 'Dr. Sarah Mohamed',
    batchNumber: 'FV-20911',
  },
  {
    id: 'vac-4',
    petId: 'pet-2',
    name: 'Internal & External Parasite Shield',
    dateAdministered: '2026-09-15',
    nextDueDate: '2026-12-15',
    status: 'Overdue',
    clinic: 'Happy Paws Veterinary Center',
    vet: 'Dr. Sarah Mohamed',
  },
];

export const CANONICAL_MEDICAL_RECORDS: MedicalRecord[] = [
  {
    id: 'rec-1',
    petId: 'pet-1',
    type: 'Vaccine Sticker',
    title: 'DHPPi + L4 (Nobivac)',
    date: '2026-12-10',
    clinic: 'PetCare Veterinary Clinic',
    vet: 'Dr. Ahmed Hassan',
    summary: 'Annual core canine booster administered with zero adverse reaction.',
    batchNumber: 'NB-88412',
    nextDueDate: '2027-12-10',
    ocrConfidence: '98%',
  },
  {
    id: 'rec-2',
    petId: 'pet-2',
    type: 'Exam',
    title: 'Seasonal Dermatitis Follow-Up',
    date: '2026-12-10',
    clinic: 'Happy Paws Veterinary Center',
    vet: 'Dr. Sarah Mohamed',
    summary: 'Mild dorsal flaking improving; continue fragrance-free grooming routine.',
  },
];

export const CANONICAL_CAREGIVERS: Caregiver[] = [
  { id: 'cg-1', name: 'Sarah Mahmoud', role: 'Owner', avatar: 'SM', status: 'Active' },
  { id: 'cg-2', name: 'Karim Mahmoud', role: 'Co-Owner', avatar: 'KM', status: 'Active' },
  {
    id: 'cg-3',
    name: 'Nour El-Din',
    role: 'Temporary Sitter',
    avatar: 'NE',
    status: 'Active',
    expiresAt: '2026-12-30',
    guestPass: true,
    guestPassUrl: 'https://vetly.app/guest/nour-7d2k',
  },
];

export const CANONICAL_CHECKINS: CareCheckIn[] = [
  { id: 'ci-1', caregiverName: 'Sarah Mahmoud', petName: 'Max', action: 'Logged Apoquel 16mg dose', time: '08:12 AM' },
  { id: 'ci-2', caregiverName: 'Karim Mahmoud', petName: 'Max', action: 'Morning walk completed · 30 min', time: '07:45 AM' },
  { id: 'ci-3', caregiverName: 'Nour El-Din', petName: 'Luna', action: 'Fed dinner & refreshed water bowl', time: 'Yesterday · 07:00 PM' },
];

export const CANONICAL_REMINDERS: CareReminder[] = [
  {
    id: 'rem-1',
    petId: 'pet-1',
    title: 'Apoquel 16mg (Allergy)',
    dose: '1 tablet with breakfast',
    category: 'Medication',
    time: '08:00 AM',
    period: 'Morning',
    schedule: 'Daily',
    channels: ['Local Push', 'Critical Alarm'],
    notifyAllCaregivers: true,
    timezone: 'Africa/Cairo',
    status: 'Given',
    loggedBy: 'Sarah',
    loggedAt: '08:12 AM',
  },
  {
    id: 'rem-2',
    petId: 'pet-1',
    title: 'Rabies Booster Vaccine',
    dose: 'Annual clinic booster',
    category: 'Vaccine',
    dueDate: '2027-01-10',
    period: 'Upcoming',
    schedule: 'Once',
    channels: ['Local Push', 'WhatsApp Reminder'],
    notifyAllCaregivers: true,
    timezone: 'Africa/Cairo',
    status: 'Due Soon',
  },
  {
    id: 'rem-3',
    petId: 'pet-2',
    title: 'Drontal Deworming Tablet',
    dose: 'Half tablet after evening meal',
    category: 'Deworming',
    time: '06:00 PM',
    period: 'Evening',
    schedule: 'Monthly',
    channels: ['Local Push'],
    notifyAllCaregivers: true,
    timezone: 'Africa/Cairo',
    status: 'Pending',
  },
];

export const CANONICAL_OCR_SCAN = {
  sourceType: 'Vaccine Sticker & Clinic Receipt',
  clinicDetected: 'PetCare Veterinary Clinic',
  vetDetected: 'Dr. Ahmed Hassan',
  dateDetected: '2026-12-10',
  vaccine: 'DHPPi + L4 (Nobivac)',
  batchNumber: 'NB-88412',
  dosage: '1.0 mL SC',
  nextDueDate: '2027-12-10',
  confidence: '98%',
};

export const CANONICAL_VET_TRANSFER: VetTransferPack = {
  id: 'vt-1',
  petId: 'pet-1',
  shareUrl: 'https://vetly.app/handoff/max-9x4k',
  expiresIn: '24 Hours',
  pinProtected: false,
  includedSections: [
    'Allergies & Alerts',
    'Active Medications',
    'Vaccine Ledger',
    'Recent Lab Reports',
    'Weight Curve',
  ],
  createdAt: '2026-12-26',
  revoked: false,
};

export const CANONICAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'n-1',
    group: 'Today',
    type: 'booking_confirmation',
    title: 'Appointment Confirmed',
    description: 'Max is booked with Dr. Ahmed Hassan on 25 December at 05:30 PM (Ref VTL-2026-8419).',
    time: '15m ago',
    read: false,
    route: '/booking/apt-1',
  },
  {
    id: 'n-2',
    group: 'Today',
    type: 'appointment_reminder',
    title: 'Upcoming Clinic Visit Reminder',
    description: 'PetCare Veterinary Clinic is 1.8 km away in Sheikh Zayed. Arrive 10 minutes early.',
    time: '2h ago',
    read: false,
    route: '/booking/apt-1',
  },
  {
    id: 'n-3',
    group: 'Today',
    type: 'vaccination_reminder',
    title: 'Rabies Booster Due Soon',
    description: 'Max is due for his annual Rabies Booster on 10 January 2027.',
    time: '4h ago',
    read: false,
    route: '/pets/reminders',
  },
  {
    id: 'n-4',
    group: 'Yesterday',
    type: 'review_reminder',
    title: 'Rate Your Visit with Dr. Sarah Mohamed',
    description: 'Share a Visit-Verified review from Luna’s dermatology appointment.',
    time: 'Yesterday',
    read: true,
    route: '/discovery/reviews/doc-2',
  },
  {
    id: 'n-5',
    group: 'Yesterday',
    type: 'rescheduled',
    title: 'Appointment Time Updated',
    description: 'Your visit with Dr. Ahmed Hassan was moved to 05:30 PM.',
    time: 'Yesterday',
    read: true,
    route: '/booking/apt-1',
  },
  {
    id: 'n-6',
    group: 'Earlier',
    type: 'cancelled',
    title: 'Booking Cancelled',
    description: 'Dental consultation VTL-2026-7310 was cancelled with 0 EGP cancellation penalty.',
    time: '02 Dec',
    read: true,
    route: '/booking/apt-3',
  },
  {
    id: 'n-7',
    group: 'Earlier',
    type: 'announcement',
    title: 'Free Caregiver Guest Passes Now Live',
    description: 'Share Max & Luna’s care checklist and anti-double-dose log with family at 0 EGP.',
    time: '01 Dec',
    read: true,
    route: '/pets/caregivers',
  },
];

export const CANONICAL_ADDRESSES: SavedAddress[] = [
  {
    id: 'addr-1',
    label: 'Home',
    area: 'Sheikh Zayed, Giza',
    street: 'Beverly Hills Compound, Street 14',
    building: 'Villa 22',
    details: 'Near West Gate',
    isDefault: true,
  },
  {
    id: 'addr-2',
    label: 'Work',
    area: '6th of October, Giza',
    street: 'Smart Village, Building B12',
    building: 'Floor 3',
    details: 'Main Reception',
    isDefault: false,
  },
];

export const TOXIC_SAFETY_DB: ToxicSafetyItem[] = [
  {
    id: 'tox-1',
    name: 'Grapes & Raisins',
    category: 'Food',
    safety: 'Toxic',
    affected: ['Dog', 'Cat'],
    note: 'Can trigger acute kidney injury even in small amounts. Seek in-person vet care immediately.',
  },
  {
    id: 'tox-2',
    name: 'Chocolate & Cocoa',
    category: 'Food',
    safety: 'Toxic',
    affected: ['Dog', 'Cat', 'Bird'],
    note: 'Contains theobromine and caffeine. Dark and baking chocolate carry the highest risk.',
  },
  {
    id: 'tox-3',
    name: 'Lilies (True & Daylilies)',
    category: 'Plant',
    safety: 'Toxic',
    affected: ['Cat'],
    note: 'Extremely toxic to cats—pollen, petals, and vase water can cause kidney failure.',
  },
  {
    id: 'tox-4',
    name: 'Paracetamol / Acetaminophen',
    category: 'Medication',
    safety: 'Toxic',
    affected: ['Cat', 'Dog'],
    note: 'Never give human painkillers. Highly toxic to cats and dangerous to dogs.',
  },
  {
    id: 'tox-5',
    name: 'Onions & Garlic',
    category: 'Food',
    safety: 'Toxic',
    affected: ['Dog', 'Cat'],
    note: 'Damages red blood cells and causes anemia in raw, cooked, or powdered form.',
  },
  {
    id: 'tox-6',
    name: 'Plain Boiled Chicken (Boneless)',
    category: 'Food',
    safety: 'Caution',
    affected: ['Dog', 'Cat'],
    note: 'Generally safe for most pets, but AVOID for Max (documented Chicken meal allergy).',
  },
  {
    id: 'tox-7',
    name: 'Plain Cooked Pumpkin',
    category: 'Food',
    safety: 'Safe',
    affected: ['Dog', 'Cat'],
    note: 'Gentle fiber source when plain and unsweetened.',
  },
];

export const FIRST_AID_CARDS = [
  {
    id: 'fa-1',
    title: 'Egypt Summer Heatstroke',
    urgency: 'Urgent' as const,
    steps: [
      'Move pet immediately into shade or air-conditioned room.',
      'Cool paws and belly with tepid (not ice-cold) damp towels.',
      'Offer small sips of cool water without forcing.',
      'Transport immediately to the nearest 24/7 physical ER clinic.',
    ],
  },
  {
    id: 'fa-2',
    title: 'Suspected Poisoning',
    urgency: 'Urgent' as const,
    steps: [
      'Remove remaining toxin and photograph packaging or plant.',
      'Do NOT induce vomiting unless instructed in person by a vet.',
      'Bring your pet and Health Wallet QR directly to a 24/7 ER clinic.',
    ],
  },
  {
    id: 'fa-3',
    title: 'Choking / Airway Distress',
    urgency: 'Urgent' as const,
    steps: [
      'Keep pet calm and check visible mouth area carefully without getting bitten.',
      'Do not push objects deeper.',
      'Head directly to an emergency veterinary clinic if breathing is labored.',
    ],
  },
];

export const BOOKING_DATES = [
  { id: 'd-1', day: 'Thu', num: '25', month: 'Dec', full: '25 December', available: true },
  { id: 'd-2', day: 'Fri', num: '26', month: 'Dec', full: '26 December', available: true },
  { id: 'd-3', day: 'Sat', num: '27', month: 'Dec', full: '27 December', available: true },
  { id: 'd-4', day: 'Sun', num: '28', month: 'Dec', full: '28 December', available: false },
  { id: 'd-5', day: 'Mon', num: '29', month: 'Dec', full: '29 December', available: true },
  { id: 'd-6', day: 'Tue', num: '30', month: 'Dec', full: '30 December', available: true },
];

export const TIME_SLOTS = {
  Morning: [
    { time: '09:30 AM', available: true },
    { time: '10:15 AM', available: false },
    { time: '11:00 AM', available: true },
  ],
  Afternoon: [
    { time: '01:00 PM', available: true },
    { time: '02:00 PM', available: true },
    { time: '03:30 PM', available: false },
  ],
  Evening: [
    { time: '05:30 PM', available: true },
    { time: '06:15 PM', available: true },
    { time: '07:00 PM', available: true },
  ],
};

export const HELP_FAQS = [
  {
    id: 'faq-1',
    category: 'Booking',
    question: 'Does VETLY charge any booking fee for pet owners?',
    answer: 'No. VETLY charges 0 EGP owner booking fees. You pay only the transparent clinic consultation fee shown on the doctor profile.',
  },
  {
    id: 'faq-2',
    category: 'Booking',
    question: 'Does VETLY offer online or video vet consultations?',
    answer: 'No. VETLY is dedicated strictly to organized, in-person physical veterinary clinic appointments across Egypt.',
  },
  {
    id: 'faq-3',
    category: 'Cancellation',
    question: 'Can I reschedule or cancel an appointment?',
    answer: 'Yes. Open My Bookings, tap your upcoming appointment, and select Reschedule or Cancel with instant confirmation.',
  },
  {
    id: 'faq-4',
    category: 'Account',
    question: 'Can I use VETLY without creating an account?',
    answer: 'Yes. Guest-First Mode lets you browse vets, add 1 pet, and track local reminders immediately. You only sign in when confirming a booking or enabling caregiver sync.',
  },
  {
    id: 'faq-5',
    category: 'Pet Profile',
    question: 'Are Health Wallet OCR scanning and Caregiver Sharing free?',
    answer: 'Yes. Core booking, Pet Health Wallet, AI/OCR scanning, 1-Tap Vet Transfer, Passive QR ID, and Caregiver Sharing are free forever.',
  },
  {
    id: 'faq-6',
    category: 'Payments & Pricing',
    question: 'How are consultation fees paid?',
    answer: 'Consultation fees are listed strictly in EGP and paid directly at the veterinary clinic during your physical visit.',
  },
];
