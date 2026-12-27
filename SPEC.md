# VETLY — Consolidated Master Specification (V1 + V2 + Egyptian PDPL)

> **Product:** VETLY — *"Better Veterinary Care, Made Simple."*  
> **Platform:** iOS & Android Native Portrait Mobile App (React Native + Expo Router + TypeScript, `390×844` baseline).  
> **Scope:** Physical in-person veterinary clinic discovery, booking, multi-pet health wallet, AI/OCR scanning, 1-tap vet transfer, anti-double-dose care reminders, free caregiver sharing, passive QR pet ID, non-telemedicine AI care assistant, EN/AR (RTL) localization, and Egyptian PDPL Law No. 151 of 2020 Privacy Policy.

---

## 1. Design System (Exact Tokens)
| Token | Hex | Role |
|---|---|---|
| `brand.primary` | `#4D2BCF` | Primary CTAs, active tabs, selected chips/dates/slots |
| `brand.lavender` | `#CEBFFF` | Soft brand surfaces, selected pet cards, AI pill fill |
| `surface.card` | `#FFFFFF` | Cards, inputs, modals, bottom sheets |
| `surface.bg` | `#F8F7FC` | Main screen background canvas |
| `text.primary` | `#211B32` | Primary headings & labels (WCAG AA+) |
| `text.secondary` | `#777386` | Subtitles, metadata, inactive icons |
| `border.subtle` | `#EBE8F3` | Hairline dividers, card & input borders |
| `status.success` | `#20A675` | Confirmed bookings, up-to-date vaccines, logged doses |
| `status.warning` | `#F2A64B` | Due-soon reminders, double-dose guard modal |
| `status.error` | `#E34D59` | Errors, cancellations, destructive actions, ER triage |

- **Spacing:** 8pt scale (`4, 8, 12, 16, 20, 24, 32`).
- **Radii:** Chips `8px` · Inputs `12px` · Cards `16px` · Large containers `20px` · Bottom sheets `24px` (top only) · Avatars `50%`.
- **Touch targets:** `>= 44×44px` everywhere.
- **Icons:** Lucide outline (`1.75px` stroke), zero raw UI emojis, zero double-nested cards.

## 2. Canonical Single-Source Dataset
- **User:** Sarah Mahmoud · `Sheikh Zayed, Giza` · `+20 100 555 0192` · `sarah.mahmoud@example.com`
- **Pets:** `Max` (Dog, Golden Retriever, 3 yrs, Male, 28 kg, Golden, Allergies: Chicken meal) & `Luna` (Cat, Shirazi, 2 yrs, Female, 4.2 kg, White, Conditions: Mild seasonal dermatitis)
- **Doctors (5):** Dr. Ahmed Hassan (`350 EGP`, PetCare Veterinary Clinic, Sheikh Zayed, `EG-VET-44921`), Dr. Sarah Mohamed (`400 EGP`), Dr. Omar Khaled (`500 EGP`), Dr. Mariam Ali (`380 EGP`), Dr. Youssef Adel (`420 EGP`) — all `0 EGP booking fee`.
- **Clinics (4):** PetCare Veterinary Clinic, Happy Paws Veterinary Center, Vet House Clinic, Animal Care Center.
- **Canonical Booking:** `VTL-2026-8419` (Dr. Ahmed Hassan, Max, PetCare Veterinary Clinic, 25 December, 05:30 PM, 350 EGP, Upcoming).
- **V2 Extensions:** Caregivers (`Sarah Mahmoud`, `Karim Mahmoud`, `Nour El-Din`), Reminders (`Apoquel 16mg`, `Rabies Booster Vaccine`, `Drontal Deworming Tablet`), OCR Scan (`DHPPi + L4 (Nobivac)`, `NB-88412`, `98%`), Vet Transfer (`https://vetly.app/handoff/max-9x4k`, 24h expiry).

## 3. Complete Screen Inventory (37 Product Screens + 2 Legal Routes)
- **V1 Entry & Auth (01–06):** `01` Splash, `02` Onboarding (3 slides + Guest), `03` Login (+ Guest/Biometric), `04` Sign Up (+ Privacy/Terms links), `05` OTP Verification, `06` Forgot Password (4 steps).
- **V1 Discovery & Profiles (07–12, 20, 24):** `07` Home (+ V2 Today's Care & Ask VETLY AI), `08` Search Main, `09` Advanced Filters (8 groups), `10` Search Results (List/Map + Trust/0 EGP badges), `11` Vet Profile (+ Syndicate Verified sheet), `12` Clinic Profile (+ Clinic Inspected sheet), `20` Favorites, `24` Location Selection.
- **V1 Booking & Pets (13–18):** `13` 7-Step Booking Flow (+ Guest migration gate), `14` Add/Edit Pet, `15` My Pets Dashboard, `16` Pet Profile (4 V2 sub-tabs: Overview, Care & Reminders, Health Wallet, History), `17` My Bookings (Upcoming/Completed/Cancelled), `18` Appointment Details (Reschedule + Cancel Modal).
- **V1 Reviews, Notifications & Account (19, 21–23, 25–27):** `19` Reviews & Ratings (completed-only review gating), `21` Notifications Center (7 types), `22` User Profile (A–E groups), `23` Edit Profile, `25` Saved Addresses, `26` Help & Support (+ Human Escalation SLA), `27` Settings (+ Free Core Plan & Account Deletion).
- **V2 Differentiators (28–37):** `28` Smart Document Scanner (AI/OCR), `29` OCR Extraction Review & 1-Tap Save, `30` 1-Tap Vet Transfer (QR + Link + WhatsApp + Bilingual PDF + Revoke), `31` Pet Care & Reminders Hub (+ Double-Dose Guard + Undo), `32` Add/Edit Reminder, `33` Caregiver Sharing & Guest Pass (100% Free, zero GPS tracking), `34` Daily Pet Care Hub (Checklist, Weight SVG Chart, Egypt Vaccines, Toxic Safety DB, First-Aid), `35` Passive Smart QR Pet ID Tag (+ Finder Preview), `36` VETLY AI Care Assistant (Triage + Record Explainer, zero telemedicine), `37` Language (EN LTR / AR RTL) & Localization Settings.
- **Legal Compliance (Egyptian PDPL Law No. 151 of 2020):** `app/legal/privacy-policy.tsx` + `app/legal/terms.tsx` + `docs/PRIVACY_POLICY.md` + `docs/TERMS_OF_SERVICE.md` (strictly grounded in codebase scan).
