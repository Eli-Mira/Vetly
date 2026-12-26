# VETLY — Deployment & Environment Guide

## 1. Local Development & Instant Mobile Preview (Expo Go — $0)
```powershell
npm install
npx expo start
```
Scan the QR code with **Expo Go** on iOS or Android. The app runs full-bleed portrait native UI with safe-area insets and `expo-secure-store` Keychain/Keystore storage.

## 2. Native Store & Preview Builds (EAS Build)
`eas.json` is pre-configured with 3 profiles:
- `development`: Development client build for simulator / internal QA (`npx eas-cli build --profile development --platform android`)
- `preview`: Standalone internal distribution APK / TestFlight preview (`npx eas-cli build --profile preview --platform android`)
- `production`: Store-ready AAB / IPA (`npx eas-cli build --profile production --platform all`)

> Store submissions (`eas submit`) require explicit human approval and Apple Developer / Google Play Console credentials.

## 3. Automated Mobile QA Preview (Portrait `390×844` Harness)
```powershell
npm run build:web
```
Exports a static bundle to `dist/` used strictly by `scripts/e2e-mobile.mjs` to run headless `390×844` portrait verification on Windows (the root `ScreenShell` enforces a centered `390px` portrait frame on web QA so it never renders as a desktop website).

## 4. Official `VETLY_LOGO` Drop-In Slot
`src/components/VetlyLogo.tsx` renders a crisp vector V-shaped purple (`#4D2BCF`) letterform integrated with a paw symbol faithful to the brand brief. To swap in your original exported PNG logo file with zero code edits:
1. Drop your unmodified logo file at `assets/images/vetly-logo.png`.
2. Toggle `USE_PNG_ASSET = true` in `src/components/VetlyLogo.tsx` (1-line switch).

## 5. EliMira GitHub QA Bot (Safe Auto-Merge)
`.github/workflows/auto-review-merge.yml` is installed. To activate automated PR approvals on `Eli-Mira/Vetly`:
1. In GitHub repo **Settings → General → Pull Requests**, enable **Allow squash merging**, **Allow auto-merge**, and **Automatically delete head branches**.
2. Add repo secrets `ELIMIRA_QA_APP_ID` and `ELIMIRA_QA_PRIVATE_KEY`.
3. Merge this bootstrap PR manually once (workflow files are intentionally human-gated).
