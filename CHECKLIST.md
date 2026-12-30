# VETLY — Master Verification Checklist (V1 + V2 + PDPL + QA)

## Loop 0 — Environment & Governance
- [x] Working branch `agent/vetly-full-v1-v2` created from `main`
- [x] `AGENTS.md` and `CLAUDE.md` include verbatim `EXECUTION DIRECTIVE: MAX CAPABILITY, MINIMUM COST`
- [x] `SPEC.md`, `PLAN.md`, `LOOPS.md`, `CHECKLIST.md`, `DEPLOYMENT.md`, `SUBAGENTS.md` created
- [x] `.github/workflows/auto-review-merge.yml` installed via EliMira QA Bot kit
- [x] Expo SDK 53 + Expo Router + TypeScript + `eas.json` scaffolded and builds cleanly (`npx expo export --platform web`)

## V1 Phase 7 — Non-Negotiable Quality Gates
- [x] Portrait mobile application only (`390×844` baseline), zero website/desktop layouts
- [x] Exact `VETLY` branding, unmodified `VetlyLogo` (with `assets/images/vetly-logo.png` drop-in), exact 10 official hex tokens
- [x] Homepage hierarchy, search, 8-group filters, doctor/clinic profiles, 7-step booking, multi-pet profiles, medical records, booking management complete
- [x] Navigation, reusable components, button/input states, validation, skeletons, empty states, and error states consistent across all 27 V1 screens
- [x] Canonical dataset (`Sarah Mahmoud`, `Max`, `Luna`, `Dr. Ahmed Hassan`, `350 EGP`, `Sheikh Zayed`, `VTL-2026-8419`) 100% consistent everywhere
- [x] Zero video, voice, or telemedicine features anywhere; zero raw UI emojis; zero double-nested cards

## V2 Phase 12 — Competitive Expansion QA Gates
- [x] Strictly 5 Bottom Nav tabs preserved (`Home`, `Search`, `Bookings`, `My Pets`, `Profile`)
- [x] Guest-First Mode works with zero forced login wall before booking/sync + seamless data migration
- [x] OCR Scan (`28`) → Review (`29`) → Save → Auto-Reminder → 1-Tap Vet Transfer QR/Link/PDF (`30`) works end-to-end
- [x] Double-Dose Guard modal (`#F2A64B`) visibly blocks duplicate caregiver logging (`31`); `Africa/Cairo · Local Alarm` badge shown
- [x] Caregiver Guest Pass (`33`) & Passive QR Pet ID (`35`) work with 0 EGP paywall and zero invasive GPS surveillance
- [x] VETLY AI Care Assistant (`36`) shows persistent non-diagnostic notice and routes clinical issues strictly to physical clinic booking or 24/7 ER clinics
- [x] Full Arabic (RTL) mirroring + `EGP` + Egypt local vaccine schedule verified (`37`)

## Screen Inventory (37 Product + 2 Legal = 41 Expo Router Files)
- [x] `01` Splash (`app/index.tsx`)
- [x] `02` Onboarding 3-slide + Guest (`app/onboarding.tsx`)
- [x] `03` Login (`app/(auth)/login.tsx`)
- [x] `04` Sign Up + Legal Links (`app/(auth)/signup.tsx`)
- [x] `05` OTP Verification (`app/(auth)/otp.tsx`)
- [x] `06` Forgot Password 4-step (`app/(auth)/forgot-password.tsx`)
- [x] `07` Home + Today's Care + Ask VETLY AI (`app/(tabs)/home.tsx`)
- [x] `08` Search Main (`app/(tabs)/search.tsx`)
- [x] `09` Advanced Filters 8-group Sheet & `10` Search Results List/Map (`app/discovery/results.tsx`)
- [x] `11` Veterinarian Profile + Syndicate Verified (`app/discovery/doctor/[id].tsx`)
- [x] `12` Clinic Profile + Clinic Inspected (`app/discovery/clinic/[id].tsx`)
- [x] `13` 7-Step Appointment Booking Flow (`app/booking/new.tsx`)
- [x] `14` Add / Edit Pet (`app/pets/add.tsx`)
- [x] `15` My Pets Dashboard (`app/(tabs)/pets.tsx`)
- [x] `16` Pet Profile 4-tab Unified Hub (`app/pets/[id].tsx`)
- [x] `17` My Bookings (`app/(tabs)/bookings.tsx`)
- [x] `18` Appointment Details + Reschedule/Cancel (`app/booking/[id].tsx`)
- [x] `19` Reviews & Ratings (`app/discovery/reviews/[doctorId].tsx`)
- [x] `20` Favorites (`app/discovery/favorites.tsx`)
- [x] `21` Notifications Center (`app/account/notifications.tsx`)
- [x] `22` User Profile (`app/(tabs)/profile.tsx`)
- [x] `23` Edit Profile (`app/account/edit-profile.tsx`)
- [x] `24` Location Selection (`app/discovery/location.tsx`)
- [x] `25` Saved Addresses (`app/account/addresses.tsx`)
- [x] `26` Help & Support + Human Escalation (`app/account/help.tsx`)
- [x] `27` Settings + Free Core Billing + Delete Account (`app/account/settings.tsx`)
- [x] `28` Smart Document Scanner OCR (`app/pets/ocr-scanner.tsx`)
- [x] `29` OCR Extraction Review (`app/pets/ocr-review.tsx`)
- [x] `30` 1-Tap Vet Transfer (`app/pets/vet-transfer.tsx`)
- [x] `31` Pet Care & Reminders Hub (`app/pets/reminders.tsx`)
- [x] `32` Add / Edit Reminder (`app/pets/add-reminder.tsx`)
- [x] `33` Caregiver Sharing & Guest Pass (`app/pets/caregivers.tsx`)
- [x] `34` Daily Pet Care Hub (`app/pets/daily-care.tsx`)
- [x] `35` Passive Smart QR Pet ID Tag (`app/pets/qr-tag.tsx`)
- [x] `36` VETLY AI Care Assistant (`app/ai/assistant.tsx`)
- [x] `37` Language & Localization Settings (`app/account/localization.tsx`)
- [x] `L1` Privacy Policy — Egyptian PDPL Law No. 151 of 2020 (`app/legal/privacy-policy.tsx`, `docs/PRIVACY_POLICY.md`)
- [x] `L2` Terms of Service (`app/legal/terms.tsx`, `docs/TERMS_OF_SERVICE.md`)

## Automated Verification & Cross-Family Review
- [x] `npm run typecheck` — **0 errors**
- [x] `npm test` — **23/23 passed** (`tests/domain.test.ts`, incl. rapid-tap guard, AR non-telemedicine triage, completed-only reviews)
- [x] `npm run verify:constraints` — **PASSED** (41 routes, 10 official hex tokens, 5 tabs, 0 emojis, 0 telemedicine, 0 token leaks)
- [x] `npm run build:web` — **PASSED** (`Exported: dist`, 3002 modules)
- [x] `npm run e2e:mobile` (`390×844` headless Chromium) — **PASSED** (27/27 routes verified, 0 page errors, 0 console errors)
- [x] HarnessXGate v2 Native Workflow (`vetly-v1-v2-f72a70`): `fleet_context_seed` (4 sources via `freellmapi:mistral-code-latest`), `fleet_skills(select)` per role, `team_project(plan/run)` 3-mission DAG, `team_mission(escalations)` -> 0 open escalations
- [x] `deleteAccount()` hardened with overwrite-before-remove + `skipNextPersist` ref guard; `isWithinRapidTapWindow` exported in `src/domain/reminders.ts`
- [x] HarnessXGate Cross-Family Review #1 (Security & Egyptian PDPL Law 151/2020) — exact token key (`vetly.auth.token`), Unsplash non-PII disclosure, and local erasure clarification applied
- [x] HarnessXGate Cross-Family Review #2 & #3 (RN/Expo RTL, Tab Bar Hit-Area, Accessibility) — RTL inner container mirroring & 60dp tab bar hit-area applied
- [x] Clean commit & push to `agent/vetly-full-v1-v2` + GitHub PR opened

## v2.1.0 Upgrade — Official Theme, Motion, Security & Free Cloud Stack (`agent/vetly-v2-1-upgrade`)
- [x] Official VETLY logo (`#4C2CCF`) & Paw Purple (`#4D26E0` 50–900 + Amber `#FF9F1C` + Coral `#FF5A5F` + Emerald `#10B981` + Sky `#0EA5E9`) applied app-wide
- [x] `PetCard` redesigned with inside-card `View Details`, single solid `Edit`, and `Delete` bar (zero duplicate edit icon) + Android status-bar clearance; `DoctorCard` 50/50 split buttons fixed for zero right-edge overflow
- [x] App launch circular reveal animation + spring micro-interactions (`Motion.tsx`, `AnimatedHeartButton`, `AnimatedStarRating`, `FadeSlideIn`) + solid filled active tab, favorite heart, star, and edit icons
- [x] Consistent face-only solid SVG animal icons (`PetAnimalIcon.tsx`) across all 6 pet categories
- [x] Minimal Language & Region screen + real `@expo-google-fonts/cairo` Arabic typography (`AppText` auto-applies Cairo on Arabic script)
- [x] Warm, encouraging, unhackable AI Pet Care Guide (`src/domain/ai-guardrails.ts` 6-stage engine: EN/AR/Egyptian/Franco/homoglyph/zero-width/BiDi/Unicode-tag/Base64/Hex/ROT13/URL/HTML/leetspeak/split-token/indirect-injection + output secret/dosage scrubbing + strict internal route allowlist)
- [x] In-app What's New bottom sheet (`WhatsNewModal.tsx` + `src/data/changelog.ts`) showing concise user summary since previous version + hardened GitHub Releases update check
- [x] Pre-work & Post-implementation Security Audits (all 10 security skills in `06_SECURITY_HARDENING_AND_AUDITING`) completed; all 6 P1 blockers closed (`expo-crypto` CSPRNG, per-pack salted PIN hashing out of `AsyncStorage`, strict release URL anchoring, PostgreSQL `FORCE RLS` + appointment integrity trigger + `pet_access_role` revoke + read-only `audit_logs`, Android `allowBackup="false"` / `fullBackupContent="false"` / `usesCleartextTraffic="false"` / v2+v3 signing)
- [x] Free `$0/mo` production deployment blueprint (`docs/FREE_PRODUCTION_STACK.md`), 18-table `FORCE RLS` migration (`supabase/migrations/0001_vetly_production_schema.sql`), automated daily `age`-encrypted R2 backup workflow (`.github/workflows/daily-data-backup.yml`), rolling 7-day local backup snapshots in Settings, and custom Semgrep SAST rulepack (`.semgrep/vetly-rules.yaml`)
- [x] Fresh verification: `npm run typecheck` (0 err) · `npm test` (**88/88 passed**: 65 adversarial security + 23 domain) · `npm run verify:constraints` (41 routes, 15 official hex tokens, 0 issues) · `npm run build:web` · `npm run e2e:mobile` (27/27 routes + 4 interactive click journeys, 0 errors) · Hermes `.hbc` Android export + Android prebuild verified + live `390×844` visual pixel inspection passed

## v2.2.0 Upgrade — Main Services, Home AI Chat, Bookings/Pets Polish & Complete Arabic i18n (`agent/vetly-v2-2-upgrade`)
- [x] Standalone transparent purple VETLY logo mark (`assets/images/vetly-logo-mark.png`) rendered cleanly on white Home header; `variant="boxed"` preserved for purple circular-reveal splash
- [x] New horizontally scrollable **Main Services** carousel (`MainServicesCarousel.tsx`: Doctors, Pharmacy, Doctor Visit, Labs) matching reference layout with active solid Paw Purple fill, white top-start circular icon badge, bold title & subtitle
- [x] Home hierarchy refined: Today's Care moved up under Search, Main Services added, Explore Specialties enlarged & converted to horizontal scroll, Ask VETLY AI moved down with embedded interactive protected chatbot (`generateAiAssistantReply` + `isSafeInternalRoute`), favorite heart switched to Paw Purple `#4D26E0`
- [x] Fixed `AppointmentCard` right-edge button overflow (`flex: 1, minWidth: 0`), moved `Cancel Appointment` inside Upcoming booking cards
- [x] Polished My Pets: crisp `+ Add Pet` pill button, `Caregivers` renamed to `Family`, `QR Tag` removed from tools bar (clean 2×2 grid), single solid `Edit` button moved to top-end corner of `PetCard` (zero overlap in LTR & RTL)
- [x] Arabic & Navigation polish: `العربية · Cairo` -> `العربية`, 100% Arabic translation + RTL across Home, Search, Bookings, My Pets, Profile, Settings & all cards, outlined active bottom-nav icons with soft lavender pill (zero obscured shapes)
- [x] Global Mira Skill Vault mandate (`D:\MIRA_HUB\05_MIRA_BUSINESS\06_SKILL_SETS\`) codified across `GEMINI.md`, `CLAUDE.md`, `AGENTS.md`, `SUBAGENTS.md`
- [x] Post-implementation Security Audit (all 10 skills): **0 P0 · 0 P1**, all 3 P2 polish items closed; `npm run typecheck` (0 err) · `npm test` (88/88) · `verify:constraints` (PASS) · `e2e:mobile` (27/27 + 4 clicks) · EN + AR RTL `390×844` visual QA verified

## v2.3.0 Upgrade — White Splash Contrast Fix, 4 UI Bug Fixes & Seamless In-App OTA Updates (`agent/vetly-v2-3-upgrade`)
- [x] Splash circular reveal contrast fixed: pure white transparent `assets/images/vetly-logo-white.png` (`variant="white"`) on `#4D26E0` with sequential choreography (zero box, zero contrast issue)
- [x] Bookings Completed card fixed: `View Details` moved inside `AppointmentCard` footer slot (`extraActionRow` removed)
- [x] Home `Main Services` (and all horizontal rows) flush left-edge aligned (`marginHorizontal: -spacing.lg` full-bleed track)
- [x] Bottom navigation top active indicator rendered deterministically on every active tab with crisp spacing above the icon pill
- [x] Pet Profile (`Max`) sticky header hardened with solid opaque background, `zIndex: 20` / `elevation: 6`, and `overflow: 'hidden'` scroll container bounds in `ScreenShell` + `[id].tsx`
- [x] Seamless in-app OTA updates (`expo-updates`, fixed `runtimeVersion: "2.3.0"`) + localized OS & in-app update notifications (`expo-notifications`, `UpdateNotificationBanner`, `WhatsNewModal`, Settings `App Updates` row) — zero external websites or full APK re-downloads for future updates
- [x] Fresh verification: `npm run typecheck` (0 err) · `npm test` (**89/89 passed**) · `verify:constraints` (PASS) · `e2e:mobile` (27/27 + 4 clicks) · Hermes `.hbc` + Android prebuild (`expo-updates`, `POST_NOTIFICATIONS`, `allowBackup="false"`, `v2+v3` signing) + 6 targeted `390×844` visual QA screenshots verified

## v2.4.0 Production Hardening — 5-Pillar Security, Resilience, OTA ADR, Friendly Guardians & Complete Arabic RTL (`agent/vetly-v2-4-hardening`, Local Commits Only)
- [x] **Pillar 1 (Deep Security & Abuse Hardening):**
  - `supabase/migrations/0002_vetly_production_hardening.sql`: 6 new `ENABLE+FORCE RLS` tables (24 total), 2 `WITH (security_invoker = true)` views, non-nullable `COALESCE(..., false)` RBAC helpers, `SECURITY INVOKER` fail-closed `enforce_profile_no_role_escalation` & `enforce_appointment_integrity` (PostgREST v10+ `request.jwt.claims` JSON aware), `book_appointment_atomic` (64-bit `hashtextextended` canonical `v_time::text` lock + `idempotency_key` + active clinic check), `place_pharmacy_order_atomic` (`FOR UPDATE` stock + single-use coupon replay guard + `requires_rx` rejection), `trg_appointments_idempotency_immutable`, `trg_favorites_target_exists`, and 7 composite performance indexes
  - `src/domain/ai-guardrails.ts` & `src/domain/ai-assistant.ts`: EN/AR/Franco privileged-action / refund / booking-cancel / cross-tenant-exfil blocks, `AI_CHAT_HAS_PRIVILEGED_TOOLS = false`, `fetchWithTimeoutAndBackoff`
  - `src/domain/booking.ts` & `src/store/vetly-store.tsx`: `expo-crypto` CSPRNG IDs, `createIdempotencyKey()`, deduplicated `bookAppointment`, `validateOrderRequest` (negative/zero qty, price tampering, zero-width coupon smuggling, role escalation)
  - `src/domain/validation.ts`: `normalizeIdentityKey` (NFKC + Unicode Tag stripping + canonical E.164 Egyptian phone folding), `constantTimeEqual`, `validateJwtAlgorithm` (rejects `alg: none` & `HS256`), fail-closed `sanitizePlainObject`, bounded `createIdentityRateLimiter` (`lockoutMs < windowMs` safe) & `createOtpReplayGuard`, ReDoS-safe linear email regex
- [x] **Pillar 2 (Production Proof & Resilience):**
  - `.github/workflows/daily-data-backup.yml`: automated `verify-migrations-restore` job on `postgres:16-alpine` (runs on PRs touching `supabase/migrations/**` and daily schedule) restoring `0001`+`0002` through `pg_dump | age | age -d | pg_restore`, asserting `>=23` tables, 100% `FORCE RLS`, 100% `security_invoker=true` views, AND runtime `SET LOCAL ROLE authenticated` role-escalation + cross-tenant RPC rejection smoke tests
  - `src/domain/pagination.ts` (cursor/page helper + bounded FIFO/refresh catalog cache), `src/services/media-prep.ts` (pixel-flood bomb `<=8192px` & `<=25M px` guard + `<=1280px` resize plan), `src/services/monitoring.ts` (PII/secret scrubber + error-spike alert window)
  - `docs/FREE_PRODUCTION_STACK.md`: Cairo → `eu-central-1` Frankfurt co-location, `vetly_backup_ro` sequence grants, verified restore drill, 1-command DB & OTA rollback runbook
- [x] **Pillar 3 (OTA Hardening & Zero-Limit ADR):**
  - `src/services/in-app-updates.ts`, `UpdateNotificationBanner.tsx`, `WhatsNewModal.tsx`: 100% localized EN/AR update errors, canonical `Eli-Mira/Vetly` native APK runtime-bump fallback with clamped timeout, `getOtaCodeSigningStatus()`, `.gitignore` `!certs/ota/certificate.pem`
  - `docs/ADR-002-ZERO-LIMIT-OTA.md`: compares `open-ota`/`xprem` vs `gronxb/hot-updater` + EAS code signing & 1-command rollback
- [x] **Pillar 4 (Friendly Guardians, Complete Arabic RTL & Zero-Slop UX):**
  - Friendly Guardian naming (`Primary Guardian` / `الوصي الرئيسي`, `Family Guardian` / `وصي عائلي`, `Guest Sitter` / `مرافق ضيف`, `Guardian Tag Preview`)
  - **653 EN / 653 AR** matched keys (0 drift) across all secondary screens (`pets/*`, `booking/*`, `discovery/*`, `account/*`, `(auth)/*`, `onboarding`, `ai/assistant`, `legal/*`)
  - Shared `AppRtlContext` (`src/theme/rtl-context.ts`) fixing all 52 `flipInRTL` icons (`Icon.tsx`), `BottomSheet`, `ConfirmationModal`, `EmptyErrorState`, `MobileMapPreview`, `ReviewCard`, `Buttons`, `InputField`, `Skeleton`, `PetCard`; zero double-RTL `rowRtl` reversals; optimistic Paw Purple favorite hearts with race-safe `favSeqRef` rollback; connected 6-node booking stepper; `SkeletonFade` wired on Home; honest clipboard/Share in `caregivers.tsx`; client-side defense-in-depth rate limiter & OTP replay guard wired into auth flows
- [x] **Pillar 5 (Determinism & Multi-Agent Review Loops):**
  - Round 1: 3 independent read-only reviewers (Security, RN/RTL, Supabase/Backend) -> every Critical (2), High (6+), Medium (12+), and Low finding fixed with permanent regression tests + `.semgrep/vetly-rules.yaml` (12 ERROR rules) + `scripts/verify-vetly.mjs` invariants
  - Round 2: Fresh-Context Re-Review Auditor -> **VERDICT: CLEAN** (0 Critical, 0 High, 0 Medium; remaining 2 LOW polish items applied)
  - Final Verification: `npm run typecheck` (0 err) · `npm test` (**144/144 passed**: 23 domain + 121 security/regression) · `npm run verify:constraints` (PASS, 653 EN/AR parity keys) · `npm run build:web` · `npm run e2e:mobile` (27/27 routes + 4 clicks, 0 errors) · 19 EN + AR RTL `390×844` visual screenshots verified · **Local commits only (not pushed)**

## v2.5.0 Release — OCR Studio Redesign, Unified Purple Polish, Floating AI FAB, Egypt Dataset & 1:1 Arabic RTL (`agent/vetly-v2-5-polish-ocr-i18n`)
- [x] **Unified Paw Purple Hearts (`#4D26E0`):** Fixed remaining red hearts across `doctor/[id].tsx`, `clinic/[id].tsx`, and `favorites.tsx` + permanent constraint check (`0 red hearts`) in `scripts/verify-vetly.mjs`
- [x] **Smart Document Scanner (OCR) & Review Studio Redesign:** Darkroom `#0B0816` viewfinder, 3-step progress ribbon, luminous Paw Purple L-brackets, 60fps `useReduceMotion`-aware laser scan beam, adaptive document guide, horizontal mode pills, compact offline pill, single Hero Shutter CTA, and mode-aware Egypt OCR review with field length clamping
- [x] **Cleaner Egypt Home & Floating AI FAB:** Removed `Explore Specialties` (`0 home specialties` constraint) and replaced bulky inline AI bar with a circular Paw Purple Floating AI Chat Icon FAB (`right/left: 18`, `bottom: 18`)
- [x] **Legally Safe Synthetic Egypt Dataset:** Expanded to 10 synthetic Egyptian vets, 8 clinics/labs/pharmacies (all reserved synthetic demo phone numbers `02-2000-01XX` / `555 01XX`), 8 Veterinary Pharmacy items (`EGP`), and 6 Diagnostic Lab panels (`EGP`) wired into Discovery results
- [x] **Outline Edit Pen, Zero-Buzz Haptics, Light Purple Add Pet & Matching Android Navbar:** `PetCard` `Edit3` switched to outline (`filled={false}`); removed `haptic` from `MainServicesCarousel` and moved `AnimatedPressable` haptic from `onPressIn` to `onPress`; `+ Add Pet` pill switched to unified light purple (`#F1EDFF` / `#C5B2FF` border); Android system navbar & status bar matched seamlessly to `#FBFAFC` (`app.json` + `plugins/with-android-apk-fix.js` + `_layout.tsx`)
- [x] **Near 1:1 Complete Arabic Translation:** Created `src/i18n/data-localizer.ts` (`localizeDataText`, `localizeDateLabel`, `localizeMetric`, `localizeList`) + **682 EN / 682 AR** parity keys covering all cards, screens, dataset entities, FAQs, and legal summaries
- [x] **Limit & Stress Testing + Independent Audit:** Added `tests/limit-stress.test.ts` (500-item discovery/pagination, 100× idempotent booking burst, 12,000-identity rate-limit/OTP flood, 50k-char AI ReDoS burst, 2,000-write cache saturation, 60-level prototype pollution, image bomb matrix, Egypt 1:1 Arabic completeness) -> **159/159 Vitest tests**, `verify:constraints` PASS, `e2e:mobile` 27/27 + 4 clicks, 25 EN/AR RTL screenshots visually inspected, Post-Work Security Audit finding fixed & re-verified
