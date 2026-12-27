# Privacy Policy — VETLY (Egyptian PDPL Law No. 151 of 2020)

**Last Updated:** 26 December 2026  
**Controller:** `[PLACEHOLDER: Legal Entity Name in Egypt]`  
**Registered Address:** `[PLACEHOLDER: Registered Business Address in Egypt]`  
**Data Protection Contact:** `[PLACEHOLDER: Data Protection Contact Email (e.g., elimirabuilds@gmail.com)]`

> This policy is strictly grounded in an automated scan of the active VETLY codebase (`package.json`, `app.json`, `src/`, `app/`). Only data types, storage mechanisms, and external links actually present in code are listed.

## 1. Data Collected
- **Account & Profile:** Full name, Egyptian mobile number (`+20`), email address, optional gender, avatar reference, and local session token.
- **Location & Addresses:** User-selected Egypt governorate/district and user-entered saved addresses. **No 24/7 background GPS tracking exists.**
- **Pet Profiles & Health Wallet:** Pet name, species, breed, date of birth, weight history, allergies, conditions, vaccination records, OCR-scanned document fields, care reminders, and caregiver check-in logs.
- **Bookings & Activity:** In-person physical clinic appointments, reviews, favorites, recent searches, and localization/alert preferences.

## 2. Storage, Security & Permissions
- **Auth Token (`expo-secure-store`):** Stored in Apple Keychain / Android Keystore under key `vetly.auth.token` (in-memory fallback during web QA preview). Never written to `AsyncStorage`.
- **Non-Sensitive App State (`@react-native-async-storage/async-storage`):** Stored locally under key `vetly_state_v2`.
- **Cookies & Trackers:** Zero advertising cookies, zero analytics SDKs, zero cross-site trackers.
- **Device Permissions (`app.json`):** Camera & Photo Library (only when scanning/uploading veterinary records or pet photos); When-In-Use Location (only when searching nearby clinics).

## 3. Purpose & Legal Basis (Explicit Consent)
Data is processed strictly based on your explicit consent to provide in-person veterinary clinic booking (`0 EGP` booking fee), local Pet Health Wallet storage, offline-safe care reminders with anti-double-dose protection, and user-initiated caregiver sharing or 1-Tap Vet Transfer packs.

## 4. Third-Party Sharing & Cross-Border Transfers
- **No third-party payment, analytics, crash-reporting, or ad SDKs** are installed in this build. Clinic fees (`EGP`) are paid directly at the physical clinic.
- **User-Initiated Handoffs:** Tapping *Contact Clinic* or *Share via WhatsApp* invokes your device's `tel:` dialer or `https://wa.me/...` only on explicit tap. Non-PII sample photography loads over HTTPS from Unsplash (no user or pet data is transmitted).
- Any future cross-border transfer requires explicit consent under Egyptian Law No. 151 of 2020.

## 5. Data Retention & Your Rights (Egyptian Law No. 151 of 2020)
Data stays on your device until you export or delete it. Under Law No. 151 of 2020 you have the right to **access**, **correct**, **export (JSON)**, **withdraw consent**, and **delete** your personal data directly via **Settings → Export My Data / Delete Account**, or by contacting `[PLACEHOLDER: Data Protection Contact Email (e.g., elimirabuilds@gmail.com)]`.
