# VETLY — Architecture & Engineering Plan

## 1. Stack & Deployment Environment
- **Runtime:** React Native + Expo SDK + Expo Router + TypeScript (`strict: true`).
- **Primary Mobile Target:** iOS & Android portrait-only (`orientation: "portrait"`), deployed via **Expo Go** (instant dev testing) and **EAS Build** (`eas.json`: `development`, `preview`, `production`).
- **Automated Visual/E2E QA Target:** Expo Web export (`npx expo export --platform web`) rendered exclusively inside a centered `390×844` portrait smartphone shell (`ScreenShell`) for headless Playwright mobile verification on Windows.

## 2. Directory Layout (Strict Separation)
```
app/                       # Expo Router routes ONLY (zero helpers/components)
  _layout.tsx              # Root stack + SafeAreaProvider + VetlyStoreProvider
  index.tsx                # 01 Splash
  onboarding.tsx           # 02 Onboarding
  (auth)/                  # 03 Login, 04 Sign Up, 05 OTP, 06 Forgot Password
  (tabs)/                  # Strictly 5 Tabs: Home, Search, Bookings, My Pets, Profile
  discovery/               # 09/10 Results+Filters, 11 Doctor, 12 Clinic, 19 Reviews, 20 Favorites, 24 Location
  booking/                 # 13 New Booking (7 steps), 18 Appointment Details
  pets/                    # 14 Add Pet, 16 Pet Profile, 28-35 V2 Pet Modules
  ai/                      # 36 VETLY AI Care Assistant
  account/                 # 21 Notifications, 23 Edit Profile, 25 Addresses, 26 Help, 27 Settings, 37 Localization
  legal/                   # Egyptian PDPL Law No. 151/2020 Privacy Policy + Terms of Service
src/
  theme/tokens.ts          # Exact 10 hex colors, typography, 8pt spacing, radii, shadows
  data/canonical-dataset.ts# Single source of truth (V1 + V2 + safety DB + FAQs)
  i18n/translations.ts     # EN (LTR) + Egyptian AR (RTL) dictionary & direction helpers
  domain/                  # Pure testable engines: discovery, booking, reminders, ai-assistant, validation
  store/                   # secure-auth.ts (expo-secure-store) + vetly-store.tsx (AsyncStorage state + guest migration)
  components/              # VetlyLogo, Icon, ScreenShell, Buttons, InputField, Badges, Cards, Sheets, Modals, SVG Charts/QR/Map
tests/                     # Vitest unit tests for all domain rules & invariants
scripts/                   # verify-vetly.mjs (constraint gate) + e2e-mobile.mjs (390x844 headless QA)
docs/                      # PRIVACY_POLICY.md, TERMS_OF_SERVICE.md
```

## 3. Security & Data Integrity
- **Auth tokens:** `src/store/secure-auth.ts` wraps `expo-secure-store` (Keychain on iOS, Keystore on Android) with a memory-only fallback on web QA. No tokens ever touch `AsyncStorage`.
- **Guest-First Mode:** Browse, 1 local pet, local reminders, AI assistant, and QR ID work with zero forced login; confirming a booking or syncing caregivers opens an inline migration sheet preserving all local data.
- **Double-Dose Guard:** `src/domain/reminders.ts` checks prior completion before logging and forces an explicit `#F2A64B` confirmation modal on duplicate attempts.
- **Zero Telemedicine:** AI Care Assistant engine is strictly non-diagnostic and routes every clinical or urgent query to physical clinic booking or 24/7 ER clinic discovery.
