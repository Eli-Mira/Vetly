# ADR-002: Zero-Limit OTA Update Security, Native Fallback & Migration Strategy

**Status:** Accepted  
**Date:** 2026-12-28  
**Owners:** VETLY Mobile & Platform Engineering  
**Applies To:** `app.json`, `eas.json`, `src/services/in-app-updates.ts`, `src/components/UpdateNotificationBanner.tsx`, `src/components/WhatsNewModal.tsx`

---

## 1. Context

VETLY v2.3.0 ships JavaScript/UI fixes Over-The-Air (OTA) via `expo-updates` (`runtimeVersion: "2.3.0"`, `checkAutomatically: "ON_LOAD"`, `fallbackToCacheTimeout: 0`). Three operational and security constraints must be solved without vendor lock-in or recurring cost blowups:

1. **Supply-chain integrity:** Installed Android/iOS builds must only execute cryptographically authentic JS bundles — never tampered payloads.
2. **Native-change safety:** When a release bumps `major` or `minor` (e.g., `2.4.0 > 2.3.0`) due to native plugin, permission, or `AndroidManifest.xml` changes, JS OTA cannot apply safely; users must be directed deterministically to the official APK release.
3. **Scale ceiling:** EAS Update's free tier caps at **1,000 monthly active updaters (MAU)** before paid plans apply. VETLY needs a zero-rewrite exit path when pilot growth crosses 1,000 MAU.

---

## 2. Decision

### 2.1 Current v2.3.0 `expo-updates` Hardening

| Control | Current State in Repo | How It Works |
| --- | --- | --- |
| **Runtime pinning** | Active (`"runtimeVersion": "2.4.0"` in `app.json`) | Prevents JS bundles built for a newer native binary from applying to incompatible APKs. |
| **Automatic crash rollback** | Active (`"fallbackToCacheTimeout": 0` in `app.json`) | App launches immediately on the last known-good cached/embedded bundle; `expo-updates` rolls back automatically on fatal startup crashes (`Updates.isEmergencyLaunch`). |
| **Localized actionable errors** | Active (`getLocalizedUpdateError` in `src/services/in-app-updates.ts`) | All EN/AR error states explain what failed and the exact next action; zero generic `"Something went wrong"` strings. |
| **Native APK upgrade fallback** | Active (`parseNativeUpgradeRelease` + `checkNativeUpgradeFallback`) | Queries `https://api.github.com/repos/Eli-Mira/Vetly/releases/latest`, strictly validates remote `tag_name` against `/^v?\d{1,3}\.\d{1,3}\.\d{1,3}$/`, triggers **only** on remote `major`/`minor` bump, and deterministically builds `https://github.com/Eli-Mira/Vetly/releases/tag/<encoded-tag>` (never trusts remote `html_url`). |
| **End-to-end OTA code signing** | **Active (`./certs/ota/certificate.pem`, `alg: rsa-v1_5-sha256`, `keyid: main`)** | Public certificate embedded in v2.4.0+ native APKs; private key stored strictly offline in gitignored `keys/ota/private-key.pem` (never committed). |

#### Activating EAS Update Code Signing (One-Time Provisioning)

```bash
# 1. Generate keypair OUTSIDE the committed app bundle
npx expo-updates codesigning:generate \
  --key-output-directory ./keys/ota \
  --certificate-output-directory ./certs/ota \
  --certificate-validity-duration-years 10 \
  --certificate-common-name "VETLY OTA Signing"

# 2. Private keys are excluded by `keys/` and `*.pem` in `.gitignore`;
#    `!certs/ota/certificate.pem` in `.gitignore` explicitly allows committing
#    ONLY the public OTA certificate while keeping the private key strictly
#    offline / in EAS & CI secrets.
# 3. Add public certificate reference to app.json under expo.updates:
#    "codeSigningCertificate": "./certs/ota/certificate.pem",
#    "codeSigningMetadata": {
#      "keyid": "main",
#      "alg": "rsa-v1_5-sha256"
#    }
# 4. Rebuild native APK once so the public certificate is embedded in the binary.
```

---

### 2.2 Exit Path Off EAS Update's 1,000 MAU Free Limit

When active devices approach **800–1,000 MAU**, VETLY migrates off EAS Update using one of two pre-vetted $0-egress options:

| Dimension | Option A: `open-ota` / `xprem` (Expo Updates v1 Protocol) | Option B: `hot-updater` (Supabase/R2 + `.bsdiff`) |
| --- | --- | --- |
| **Upstream projects** | `dnlsilva/open-ota` or `mercuretechnologies/xprem` | `gronxb/hot-updater` |
| **Protocol / SDK change** | **Drop-in `expo-updates` v1** — zero native SDK rewrite | Replaces `expo-updates` client with `@hot-updater/react-native` |
| **Migration effort** | Change `expo.updates.url` in `app.json` + one native rebuild | Integrate plugin, Supabase metadata table, and R2 bucket |
| **Storage & egress cost** | **Cloudflare R2 (`$0` egress, 10 GB free)** | **Supabase Free + Cloudflare R2 (`$0` egress)** |
| **Delta patching** | Standard Expo asset/bundle diffing | **Native `.bsdiff` binary delta patches** (tiny downloads on Egyptian 3G/4G) |
| **Ops console & rollback** | CLI / self-hosted manifest server + instant group revert | Built-in web console, channel rollout %, instant rollbacks |
| **Code signing** | Reuses `expo-updates` `rsa-v1_5-sha256` certificate unchanged | Supports bundle signing & SHA-256 integrity checks |
| **Recommended when** | Fastest swap off 1,000 MAU with zero JS/native refactor | High update frequency where `.bsdiff` bandwidth savings & web console pay off |

**Default recommendation:** Start with **Option A** (`open-ota` or `xprem` on Cloudflare R2) the moment VETLY crosses 800 MAU — literally changing `updates.url` in `app.json` preserves our existing `expo-updates` code-signing certificates, `fallbackToCacheTimeout: 0`, and `in-app-updates.ts` service contract. Evaluate **Option B** (`hot-updater`) at Series A or if mobile patch sizes exceed Egyptian cellular comfort budgets.

---

### 2.3 Exact 1-Command OTA Rollback

If a bad JS OTA bundle reaches users, immediately republish the last known-good update group:

```bash
# Find the previous healthy group ID:
npx eas-cli update:list --branch preview --limit 5

# 1-command rollback (re-serves previous signed bundle as the latest update):
npx eas-cli update:republish --group <PREVIOUS_GROUP_ID> --channel preview
```

For `production`, substitute `--channel production`. Because the republished bundle carries the same `runtimeVersion` and valid code-signing signature, devices pick it up on next launch (`checkAutomatically: "ON_LOAD"`) or via Settings -> App Updates.

---

## 3. Consequences

- **Positive:** Zero vendor lock-in beyond standard Expo Updates v1 / S3-compatible R2; deterministic native APK upgrade link prevents phishing via spoofed GitHub release URLs; honest runtime reporting of code-signing status via `getOtaCodeSigningStatus()`.
- **Trade-offs:** Code signing requires a one-time native APK rebuild after embedding `certificate.pem`; offline private key loss prevents signing updates for that embedded cert (store in the same offline founder vault as `AGE-SECRET-KEY`).
- **Guardrail:** Verify `.semgrep/vetly-rules.yaml` blocks generic `"Something went wrong"` / `"حدث خطأ."` strings in `app/**` and `src/components/**` so OTA failure messages stay actionable.
