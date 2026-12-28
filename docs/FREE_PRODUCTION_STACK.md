# VETLY $0/Month Production Cloud Architecture & Daily Backup Blueprint

**Repository:** `https://github.com/Eli-Mira/Vetly`  
**Target Release:** VETLY v2.1.0 (`android.versionCode: 3`)  
**Monthly Fixed Cost (Pre-Seed / MVP):** **$0.00 / month**  
**Compliance Baseline:** Egyptian PDPL Law No. 151 of 2020, OWASP MASVS / Top 10, zero-plaintext backups, zero vendor lock-in.

---

## 1. Executive Architecture Overview

VETLY is architected on an open-standards, $0/month production stack engineered to survive investor technical due diligence without a future rewrite. Every core primitive (PostgreSQL, S3-compatible object storage, `age` encryption, React Native / Expo) is portable off its hosting vendor in under one afternoon.

```
                       +-------------------------------------+
                       |     VETLY Mobile App (Expo 53)      |
                       |  Android APK (ARM v2/v3) & iOS IPA  |
                       |   expo-updates OTA (appVersion)     |
                       +------------------+------------------+
                                          |
               +--------------------------+--------------------------+
               | HTTPS (TLS 1.3)          | HTTPS (TLS 1.3)          | HTTPS (PII-scrubbed)
               v                          v                          v
+------------------------------+  +-------------------------+  +----------------------+
|    Supabase Free Tier        |  | Cloudflare Workers Free |  | Sentry Developer Free|
| - PostgreSQL 15+ (500 MB)    |  | - AI Triage Proxy       |  | - 5k errors / mo     |
| - FORCE RLS + RBAC Helpers   |  | - Finder Relay Endpoint |  | - beforeSend PII     |
| - Auth (Phone/Email/Google)  |  | - Static Web / Handoff  |  |   scrubbing enforced |
| - Private Buckets (1 GB)     |  | - 100k requests / day   |  +----------------------+
+--------------+---------------+  +-------------------------+
               |
               | Daily 02:00 UTC (04:00 AM Cairo)
               | GitHub Actions Cron (.github/workflows/daily-data-backup.yml)
               | pg_dump --format=custom | age -r <AGE_PUBLIC_KEY> (0 bytes plaintext on disk)
               v
+------------------------------------------------------------------------+
|                     Cloudflare R2 Free (10 GB, $0 Egress)              |
| - PutObject-only CI token (ransomware-resistant write-only backups)    |
| - daily/YYYY/MM/DD/vetly-*.dump.age + *.manifest.json (30-day TTL)     |
| - monthly/YYYY/MM/vetly-*.dump.age + *.manifest.json  (90-day TTL)     |
| - Offline AGE-SECRET-KEY stored strictly in founder hardware/password  |
|   vault (never uploaded to GitHub, Supabase, or Cloudflare)            |
+------------------------------------------------------------------------+
```

---

## 2. Stack Selection & Free-Tier Competitor Comparison

### 2.1 Mobile Builds & Over-The-Air (OTA) Updates

| Option | Free Tier Quota | Commercial Use | OTA JS Updates | Why Selected / Rejected |
| --- | --- | --- | --- | --- |
| **Expo EAS Free + `expo-updates` + GitHub Releases** | 30 EAS builds/mo, 1,000 monthly active updaters, unlimited public GitHub Releases APK hosting | Allowed | Yes (native `preview` & `production` channels) | **Selected.** Zero-friction JS bugfixes pushed directly to installed Android/iOS users; native APK downloads hosted free on `https://github.com/Eli-Mira/Vetly/releases`. |
| Visual Studio App Center / CodePush | Retired (March 2025) | N/A | Discontinued | Rejected — end of life. |
| Self-hosted Fastlane + GitHub Actions Android runner | 2,000 free CI mins/mo (private) / unlimited (public) | Allowed | No (requires full APK reinstall per fix) | Useful fallback if EAS monthly build cap is exceeded; lacks OTA updates. |
| Shorebird | 5k patches/mo | Allowed | Flutter only | Rejected — VETLY is React Native / Expo. |

### 2.2 Database, Auth & Private Medical Document Storage

| Option | Free Tier Quota | SQL & RLS | Vendor Lock-In | Why Selected / Rejected |
| --- | --- | --- | --- | --- |
| **Supabase Free Tier** | 500 MB PostgreSQL, 50,000 MAU Auth (Email/Phone/Google), 1 GB private S3-backed Storage, 5 GB egress | Native PostgreSQL 15+ with `ENABLE + FORCE ROW LEVEL SECURITY` | None (standard `pg_dump` migrates to RDS/Cloud SQL/Neon anytime) | **Selected.** Relational integrity (partial unique double-booking index, completed-only review trigger, PDPL `ON DELETE CASCADE`) + zero lock-in for institutional investors. |
| Firebase Spark | 1 GiB Firestore, 50k MAU Auth, Storage requires Blaze card | NoSQL only (no relational FKs, no SQL triggers) | High (proprietary Firestore query/rules model) | Rejected — weak relational constraints for clinic booking slots & audit logs; high migration cost at Series A. |
| Neon Free + Clerk Free | 0.5 GB Postgres + 10k MAU | Postgres yes, no integrated Storage buckets | Low (multi-vendor glue required) | Rejected — adds extra auth/storage integration surface with lower free MAU than Supabase. |
| Appwrite Cloud Free | 2 GB DB, 75k MAU | MariaDB abstracted behind document API | Medium | Rejected — lacks raw PostgreSQL RLS & `pg_dump` portability. |

> **Operational Note (Supabase Free 7-Day Inactivity Pause):** Supabase Free projects pause after 7 days with zero database activity. VETLY's daily `02:00 UTC` encrypted backup (`pg_dump`) performs an authenticated read every 24 hours, naturally keeping the database active while simultaneously validating connectivity. Upgrade to Supabase Pro ($25/mo) once DB exceeds 400 MB, MAU exceeds 40k, or Point-In-Time Recovery (PITR) is required.

### 2.3 Edge API, AI Proxy, Static Web & Backup Object Storage

| Option | Free Tier Quota | Commercial Use | Egress Cost | Why Selected / Rejected |
| --- | --- | --- | --- | --- |
| **Cloudflare Workers (+ Static Assets / Pages) + R2 Free** | 100k Worker req/day, unlimited static bandwidth, **10 GB R2 storage**, 1M Class A + 10M Class B ops/mo | Allowed | **$0.00** | **Selected.** Handles AI assistant proxy (keeps LLM keys off client), Smart QR Finder masked phone relay, static web handoff viewer, and encrypted `pg_dump.age` backups with zero egress fees. *(Note: Cloudflare recommends Workers + Workers Static Assets for all new deployments; existing Pages projects remain supported.)* |
| Vercel Hobby | 100 GB bandwidth | **Prohibited** (non-commercial only) | Paid on Pro | Rejected — Terms of Service forbid commercial startup apps on Hobby. |
| Netlify Free | 100 GB bandwidth, 125k functions | Allowed | Paid overages | Rejected — no integrated $0-egress S3-compatible backup bucket like R2. |
| AWS S3 Free Tier | 5 GB (12 months only) | Allowed | $0.09/GB egress | Rejected — expires after 12 months and charges egress on restore drills. |

### 2.4 Error Monitoring & Observability

| Option | Free Tier Quota | PII Controls | Why Selected / Rejected |
| --- | --- | --- | --- |
| **Sentry Developer Free** | 5,000 errors/mo, 10k performance spans, source maps, Expo SDK | Full `beforeSend` scrubbing hook + server-side data scrubber | **Selected.** Native `@sentry/react-native` + Cloudflare Worker integration with strict PII redaction. |
| Firebase Crashlytics | Unlimited crashes | Requires Firebase SDK footprint | Rejected — adds Google/Firebase SDK telemetry dependencies not needed in VETLY. |
| Bugsnag Free | 7,500 events/mo (single user) | Good | Viable alternative, but Sentry has stronger Expo + Cloudflare Workers ecosystem support. |

---

## 3. Exact Production Provisioning Commands (`Eli-Mira/Vetly`)

All commands below assume you are authenticated in PowerShell/bash with `gh`, `supabase`, `npx eas-cli`, and `age`.

### Step 1: Clone & Verify Repository Baseline

```bash
git clone https://github.com/Eli-Mira/Vetly.git
cd Vetly
npm ci
npm run qa:all
```

### Step 2: Provision Supabase Free Project & Push Hardened Schema

1. Create a free project in the Supabase Dashboard (closest region to Egypt: `eu-central-1` Frankfurt or `eu-west-1` Ireland).
2. Link the project and push `supabase/migrations/0001_vetly_production_schema.sql`:

```bash
npx supabase login
npx supabase link --project-ref <YOUR_SUPABASE_PROJECT_REF>
npx supabase db push
```

3. Create a **private** Supabase Storage bucket named `pet-medical-records` (Public = `OFF`, 10 MB file size limit, allowed MIME types: `image/jpeg, image/png, application/pdf`) and restrict bucket RLS policies to `(storage.foldername(name))[1] = auth.uid()::text`.
4. Create a dedicated read-only backup database role (optional extra defense-in-depth over the default pooler/direct Postgres user):

```sql
CREATE ROLE vetly_backup_ro LOGIN PASSWORD '<STRONG_GENERATED_PASSWORD>';
GRANT CONNECT ON DATABASE postgres TO vetly_backup_ro;
GRANT USAGE ON SCHEMA public TO vetly_backup_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO vetly_backup_ro;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO vetly_backup_ro;
-- Bypass RLS solely for full disaster-recovery dumps:
ALTER ROLE vetly_backup_ro BYPASSRLS;
```

### Step 3: Generate Offline `age` Asymmetric Keypair (Zero Plaintext in CI)

Run this **once** on a trusted offline/admin machine — never in CI:

```bash
age-keygen -o vetly-backup-private.key
```

Output example:
```text
# created: 2026-12-28T06:00:00Z
# public key: age1xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
AGE-SECRET-KEY-1XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

- **Store `AGE-SECRET-KEY-1...`** exclusively in your offline founder password vault (e.g., 1Password / Bitwarden + encrypted USB recovery kit). **NEVER commit or add it to GitHub Secrets.**
- **Store ONLY the `age1...` public key** in GitHub Secrets as `BACKUP_AGE_PUBLIC_KEY`. Even if GitHub Actions is compromised, an attacker cannot decrypt historical or newly produced backups.

### Step 4: Provision Cloudflare R2 Bucket & PutObject-Only Backup Token

1. In Cloudflare Dashboard -> **R2 Object Storage**, create a private bucket named `vetly-prod-backups` (Jurisdiction: `EU` for Egypt/GDPR alignment).
2. Configure **Object Lifecycle Rules** on `vetly-prod-backups`:
   - Rule 1 (`daily-30d-retention`): Prefix `daily/` -> Delete objects after **30 days**.
   - Rule 2 (`monthly-90d-retention`): Prefix `monthly/` -> Delete objects after **90 days**.
3. Create an **R2 API Token** scoped strictly to:
   - Bucket: `vetly-prod-backups` only
   - Permission: **Object Write only** (`PutObject` — no `ListBucket`, no `GetObject`, no `DeleteObject`).
   - This guarantees a compromised CI runner cannot read or delete existing backups (ransomware-resistant backup architecture).

### Step 5: Configure GitHub Repository Secrets on `Eli-Mira/Vetly`

```bash
gh secret set SUPABASE_DB_URL       --repo Eli-Mira/Vetly
gh secret set BACKUP_AGE_PUBLIC_KEY --repo Eli-Mira/Vetly
gh secret set R2_ACCOUNT_ID         --repo Eli-Mira/Vetly
gh secret set R2_BUCKET             --repo Eli-Mira/Vetly --body "vetly-prod-backups"
gh secret set R2_ACCESS_KEY_ID      --repo Eli-Mira/Vetly
gh secret set R2_SECRET_ACCESS_KEY  --repo Eli-Mira/Vetly
```

Test the backup pipeline immediately (dry-run first, then live):

```bash
gh workflow run daily-data-backup.yml --repo Eli-Mira/Vetly -f dry_run=true
gh workflow run daily-data-backup.yml --repo Eli-Mira/Vetly -f dry_run=false
gh run list --repo Eli-Mira/Vetly --workflow daily-data-backup.yml --limit 5
```

### Step 6: Configure Cloudflare Workers (AI Proxy + Finder Masked Relay + Static Web)

Use the official Cloudflare CLI (`cf`) for new Workers projects (or `wrangler` if a `wrangler.jsonc` is added):

```bash
# Authenticate and deploy Workers + Static Assets
npx @cloudflare/cli login
# Bind secrets strictly via Worker secrets (never in app.json or client bundle):
# - GEMINI_API_KEY / LLM_API_KEY (AI assistant proxy)
# - SUPABASE_SERVICE_ROLE_KEY (Finder masked relay & PDPL auth.users deletion)
# - RELAY_HMAC_SECRET (signed Smart QR finder contact tokens)
```

### Step 7: Build Signed ARM Android APK & Enable OTA Updates (`expo-updates`)

`app.json` is already configured for VETLY `v2.1.0` (`android.versionCode: 3`, `runtimeVersion.policy: "appVersion"`, brand background `#4C2CCF`), and `eas.json` defines `development`, `preview`, and `production` channels.

```bash
# 1. Install expo-updates when activating live OTA pushes
npx expo install expo-updates

# 2. Build hardened ARM-only v2+v3 signed APK on EAS Free
npx eas-cli login
npx eas-cli build --profile preview --platform android

# 3. Publish APK directly to GitHub Releases for zero-cost distribution
gh release create v2.1.0 ./vetly-v2.1.0-arm.apk \
  --repo Eli-Mira/Vetly \
  --title "VETLY v2.1.0 (Android Hardened Build)" \
  --notes "ARM-only APK (v2+v3 signing, allowBackup=false, usesCleartextTraffic=false, OTA channel enabled)."

# 4. Push instant JS-only updates to all installed preview/production users (no APK reinstall!)
npx eas-cli update --branch preview --message "Hotfix: clinic slot timezone label"
npx eas-cli update --branch production --message "Release 2.1.0 OTA patch"
```

### Step 8: Configure Sentry Developer Free with Strict PII Scrubbing

When installing `@sentry/react-native` for production monitoring, enforce a strict `beforeSend` scrubber so Egyptian mobile numbers (`+20...`), emails, auth tokens, and pet medical notes never leave the device:

```ts
// Example production Sentry initialization (scrubbed before transmission)
Sentry.init({
  dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
  sendDefaultPii: false,
  tracesSampleRate: 0.1,
  beforeSend(event) {
    if (event.user) {
      delete event.user.email;
      delete event.user.ip_address;
      delete event.user.username;
    }
    if (event.request?.headers) {
      delete event.request.headers.Authorization;
      delete event.request.headers.Cookie;
    }
    return event;
  },
});
```

Observability discipline (per VETLY production standards):
- **Structured JSON logs** in Cloudflare Workers with `requestId` correlation ID and `entryPoint` (`mobile_api` | `finder_relay` | `cron_backup`).
- **RED metrics** (Rate, Errors, Duration percentiles p50/p95/p99) with bounded low-cardinality labels (`route`, `status_class`) — never label metrics by `user_id` or `pet_id`.
- **Symptom-based alerting only**: page on user-facing error rate > 1% for 5 minutes or backup workflow failure; never alert on noisy host metrics.

---

## 4. Daily Encrypted Backup & Monthly Restore Drill Runbook

### 4.1 Backup Architecture Guarantees

Implemented in `.github/workflows/daily-data-backup.yml`:
1. **Schedule:** Runs daily at `02:00 UTC` (`04:00 AM Cairo EET`) plus manual `workflow_dispatch`.
2. **Zero Plaintext Disk Writes:** `pg_dump --format=custom --no-owner --no-privileges` streams directly over a POSIX pipe into `age -r "$BACKUP_AGE_PUBLIC_KEY"`. Unencrypted SQL never touches runner disk, GitHub Artifacts, or git history.
3. **Fail-Loud Integrity Verification:** Confirms non-empty output, verifies the `age-encryption.org/v1` header, computes SHA-256 checksums, and sends `--checksum-sha256` to R2 `PutObject`.
4. **Investor-Auditable Manifest:** Uploads a zero-PII `.manifest.json` alongside every backup containing UTC timestamp, commit SHA, ciphertext byte size, ciphertext SHA-256, live schema DDL SHA-256, and repository migrations SHA-256.
5. **Pre-Provisioned Safety:** Skips cleanly with an informative Step Summary when all 6 secrets are absent; **fails loudly** if only a subset of secrets is configured (prevents silent broken backups).
6. **Retention Tiers:** `daily/YYYY/MM/DD/` (30-day R2 lifecycle) and `monthly/YYYY/MM/` on day `01` UTC (90-day R2 lifecycle).

### 4.2 Mandatory Monthly Restore Drill (Run 1st Sunday of Every Month)

A backup that has never been restored is an assumption, not a recovery plan. Execute this 10-minute drill monthly into a disposable local PostgreSQL 16 Docker container:

```bash
# 1. Pull latest encrypted backup + manifest using a SEPARATE read-only recovery R2 token
export AWS_ACCESS_KEY_ID="<RECOVERY_READONLY_R2_KEY>"
export AWS_SECRET_ACCESS_KEY="<RECOVERY_READONLY_R2_SECRET>"
export R2_ENDPOINT="https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com"

aws s3 cp "s3://vetly-prod-backups/daily/YYYY/MM/DD/vetly-YYYYMMDDTHHMMSSZ.dump.age" ./drill.dump.age \
  --endpoint-url "$R2_ENDPOINT"
aws s3 cp "s3://vetly-prod-backups/daily/YYYY/MM/DD/vetly-YYYYMMDDTHHMMSSZ.manifest.json" ./drill.manifest.json \
  --endpoint-url "$R2_ENDPOINT"

# 2. Verify SHA-256 checksum matches investor manifest BEFORE decrypting
EXPECTED_SHA=$(jq -r '.ciphertext_sha256' ./drill.manifest.json)
ACTUAL_SHA=$(sha256sum ./drill.dump.age | awk '{print $1}')
test "$EXPECTED_SHA" = "$ACTUAL_SHA" && echo "CHECKSUM_VERIFIED"

# 3. Start disposable local PostgreSQL container
docker run --rm -d --name vetly-restore-drill \
  -e POSTGRES_PASSWORD=drillpass \
  -e POSTGRES_DB=vetly_drill \
  -p 55432:5432 postgres:16-alpine
sleep 3

# 4. Decrypt directly into pg_restore stream (zero plaintext dump on disk)
age -d -i /path/to/offline/vetly-backup-private.key ./drill.dump.age \
  | pg_restore --dbname="postgresql://postgres:drillpass@127.0.0.1:55432/vetly_drill" \
      --no-owner --no-privileges --exit-on-error

# 5. Verify row counts, RLS enabled+forced, and constraints
psql "postgresql://postgres:drillpass@127.0.0.1:55432/vetly_drill" -c "
  SELECT relname, relrowsecurity, relforcerowsecurity
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'r'
  ORDER BY relname;
"

# 6. Tear down disposable container and shred downloaded ciphertext
docker stop vetly-restore-drill
rm -f ./drill.dump.age ./drill.manifest.json
```

Record the drill date, RTO (target < 15 minutes), RPO (24 hours), and verified table/RLS count in your investor data room log.

---

## 5. Scaling Triggers & Budget Runway

| Stage | Active Users (MAU) | Monthly Cloud Cost | Trigger to Upgrade |
| --- | --- | --- | --- |
| **MVP / Pilot (Current)** | 0 - 15,000 | **$0 / mo** | Stay on Free tiers (Supabase Free + Cloudflare Workers/R2 Free + EAS Free + Sentry Free). |
| **Seed Growth** | 15,000 - 100,000 | **$25 - $54 / mo** | Upgrade Supabase Pro ($25/mo for 8 GB DB, daily native backups + PITR, 100k MAU) + optional EAS Starter ($19/mo) + Cloudflare Workers Paid ($5/mo for 10M req). |
| **Series A Scale** | 100,000+ | **$150 - $450 / mo** | Dedicated Postgres read replicas (Supabase Team/Enterprise or AWS RDS), regional failover, dedicated Sentry Team tier. Zero schema or storage rewrites required. |
