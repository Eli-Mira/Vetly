import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const errors = [];

function check(cond, msg) {
  if (!cond) errors.push(msg);
}

function read(rel) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) return null;
  return fs.readFileSync(full, 'utf8');
}

function walkTsFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkTsFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

// 1. Required 39 routes (37 product screens + 2 legal routes)
const REQUIRED_ROUTES = [
  'app/_layout.tsx',
  'app/index.tsx',
  'app/onboarding.tsx',
  'app/(auth)/_layout.tsx',
  'app/(auth)/login.tsx',
  'app/(auth)/signup.tsx',
  'app/(auth)/otp.tsx',
  'app/(auth)/forgot-password.tsx',
  'app/(tabs)/_layout.tsx',
  'app/(tabs)/home.tsx',
  'app/(tabs)/search.tsx',
  'app/(tabs)/bookings.tsx',
  'app/(tabs)/pets.tsx',
  'app/(tabs)/profile.tsx',
  'app/discovery/results.tsx',
  'app/discovery/doctor/[id].tsx',
  'app/discovery/clinic/[id].tsx',
  'app/discovery/reviews/[doctorId].tsx',
  'app/discovery/favorites.tsx',
  'app/discovery/location.tsx',
  'app/booking/new.tsx',
  'app/booking/[id].tsx',
  'app/pets/add.tsx',
  'app/pets/[id].tsx',
  'app/pets/ocr-scanner.tsx',
  'app/pets/ocr-review.tsx',
  'app/pets/vet-transfer.tsx',
  'app/pets/reminders.tsx',
  'app/pets/add-reminder.tsx',
  'app/pets/caregivers.tsx',
  'app/pets/daily-care.tsx',
  'app/pets/qr-tag.tsx',
  'app/ai/assistant.tsx',
  'app/account/notifications.tsx',
  'app/account/edit-profile.tsx',
  'app/account/addresses.tsx',
  'app/account/help.tsx',
  'app/account/settings.tsx',
  'app/account/localization.tsx',
  'app/legal/privacy-policy.tsx',
  'app/legal/terms.tsx',
];

for (const route of REQUIRED_ROUTES) {
  check(fs.existsSync(path.join(ROOT, route)), `Missing required route: ${route}`);
}

// 2. Official v2.1.0 Paw Purple brand palette tokens in tokens.ts
const tokens = read('src/theme/tokens.ts') ?? '';
const REQUIRED_HEX = [
  '#4D26E0',
  '#C5B2FF',
  '#F1EDFF',
  '#FF9F1C',
  '#FF5A5F',
  '#10B981',
  '#0EA5E9',
  '#FFFFFF',
  '#FBFAFC',
  '#0F172A',
  '#64748B',
  '#E2E8F0',
  '#F59E0B',
  '#EF4444',
  '#2563EB',
];
for (const hex of REQUIRED_HEX) {
  check(tokens.includes(hex), `Missing official hex color in src/theme/tokens.ts: ${hex}`);
}

// 3. Strictly 5 bottom tabs in app/(tabs)/_layout.tsx
const tabsLayout = read('app/(tabs)/_layout.tsx') ?? '';
const tabScreens = tabsLayout.match(/<Tabs\.Screen\b/g) ?? [];
check(tabScreens.length === 5, `Expected strictly 5 Tabs.Screen entries in app/(tabs)/_layout.tsx, found ${tabScreens.length}`);

// 4. Canonical dataset fidelity
const dataset = read('src/data/canonical-dataset.ts') ?? '';
for (const token of [
  'Sarah Mahmoud',
  'Sheikh Zayed, Giza',
  'Max',
  'Luna',
  'Dr. Ahmed Hassan',
  '350 EGP',
  'PetCare Veterinary Clinic',
  'VTL-2026-8419',
  'EG-VET-44921',
  'NB-88412',
  'https://vetly.app/handoff/max-9x4k',
]) {
  check(dataset.includes(token), `Canonical dataset missing required token: ${token}`);
}

// 5. Codebase-wide hygiene: zero raw UI emojis, zero AsyncStorage token writes, zero non-EGP prices, zero telemedicine actions
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
const NON_EGP_PRICE_RE = /(?:USD|EUR|GBP|\$\d|€\d|£\d)/;
const TELEMED_UI_RE = /(?:Start Video Call|Join Video Consultation|Book Video Call|Voice Consultation|Live Vet Chat)/i;

const allFiles = [...walkTsFiles(path.join(ROOT, 'src')), ...walkTsFiles(path.join(ROOT, 'app'))];
for (const file of allFiles) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const content = fs.readFileSync(file, 'utf8');

  if (EMOJI_RE.test(content)) {
    errors.push(`Raw emoji found in ${rel} (use lucide-react-native icons only)`);
  }
  const contentWithoutReplaceBackrefs = content.replace(
    /\.replace\([^;\n]+,\s*['"`][^'"`\n]*\$\d[^'"`\n]*['"`]\)/g,
    '',
  );
  if (NON_EGP_PRICE_RE.test(contentWithoutReplaceBackrefs)) {
    errors.push(`Non-EGP currency pattern found in ${rel} (strictly EGP only)`);
  }
  if (
    rel !== 'src/domain/ai-assistant.ts' &&
    rel !== 'src/domain/ai-guardrails.ts' &&
    TELEMED_UI_RE.test(content)
  ) {
    errors.push(`Forbidden telemedicine UI feature found in ${rel}`);
  }
  if (rel !== 'src/store/secure-auth.ts' && /AsyncStorage\.setItem\([^)]*token/i.test(content)) {
    errors.push(`Auth token written to AsyncStorage in ${rel} (must use secure-auth.ts / expo-secure-store)`);
  }
}

// 6. Governance files check
for (const doc of ['AGENTS.md', 'CLAUDE.md', 'SPEC.md', 'PLAN.md', 'LOOPS.md', 'CHECKLIST.md', 'DEPLOYMENT.md', 'SUBAGENTS.md']) {
  check(fs.existsSync(path.join(ROOT, doc)), `Missing governance doc: ${doc}`);
}
const agentsMd = read('AGENTS.md') ?? '';
const claudeMd = read('CLAUDE.md') ?? '';
check(agentsMd.includes('EXECUTION DIRECTIVE: MAX CAPABILITY, MINIMUM COST'), 'AGENTS.md missing execution directive');
check(claudeMd.includes('EXECUTION DIRECTIVE: MAX CAPABILITY, MINIMUM COST'), 'CLAUDE.md missing execution directive');

// 7. Zero Math.random() in src/domain/** or src/store/** (CSPRNG-only invariant)
const securitySensitiveFiles = [
  ...walkTsFiles(path.join(ROOT, 'src', 'domain')),
  ...walkTsFiles(path.join(ROOT, 'src', 'store')),
];
for (const file of securitySensitiveFiles) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const content = fs.readFileSync(file, 'utf8');
  if (/\bMath\.random\s*\(/.test(content)) {
    errors.push(`Forbidden Math.random() call in ${rel} (use CSPRNG via expo-crypto/WebCrypto)`);
  }
}

// 8. Zero generic user-facing error copy in app/** or src/components/**
const uiFiles = [
  ...walkTsFiles(path.join(ROOT, 'app')),
  ...walkTsFiles(path.join(ROOT, 'src', 'components')),
];
for (const file of uiFiles) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const content = fs.readFileSync(file, 'utf8');
  if (/Something went wrong/i.test(content) || content.includes('حدث خطأ.')) {
    errors.push(`Generic user-facing error string found in ${rel} (must use actionable localized error copy)`);
  }
}

// 9. Every CREATE [OR REPLACE] VIEW in supabase/migrations/*.sql must set security_invoker = true
const migrationsDir = path.join(ROOT, 'supabase', 'migrations');
const migrationFiles = fs.existsSync(migrationsDir)
  ? fs
      .readdirSync(migrationsDir)
      .filter((name) => name.endsWith('.sql'))
      .sort()
  : [];
check(migrationFiles.length > 0, 'Missing SQL migration files under supabase/migrations/');
let checkedViewCount = 0;
const CREATE_VIEW_RE = /CREATE\s+(?:OR\s+REPLACE\s+)?(?:TEMP(?:ORARY)?\s+)?VIEW\s+([^\s(]+)([\s\S]*?)\bAS\b/gi;
for (const name of migrationFiles) {
  const sql = fs.readFileSync(path.join(migrationsDir, name), 'utf8');
  let match;
  CREATE_VIEW_RE.lastIndex = 0;
  while ((match = CREATE_VIEW_RE.exec(sql)) !== null) {
    checkedViewCount += 1;
    const viewName = match[1];
    const headerClause = match[2];
    if (!/security_invoker\s*=\s*true/i.test(headerClause)) {
      errors.push(`View ${viewName} in supabase/migrations/${name} is missing WITH (security_invoker = true)`);
    }
  }
}
check(checkedViewCount > 0, 'Expected at least 1 hardened SQL view in supabase/migrations/*.sql');

// 10. EN/AR dictionary key parity in src/i18n/translations.ts (zero missing Arabic keys)
const translationsSource = read('src/i18n/translations.ts') ?? '';
const dictStart = translationsSource.indexOf('const DICTIONARY');
const enBlockMatch = dictStart >= 0 ? translationsSource.slice(dictStart).match(/\ben:\s*\{([\s\S]*?)\n\s*\},\s*\n\s*ar:\s*\{/) : null;
const arBlockMatch = dictStart >= 0 ? translationsSource.slice(dictStart).match(/\bar:\s*\{([\s\S]*?)\n\s*\},\s*\n\};/) : null;
check(Boolean(enBlockMatch && arBlockMatch), 'Unable to parse EN/AR DICTIONARY blocks in src/i18n/translations.ts');

let i18nKeyCount = 0;
if (enBlockMatch && arBlockMatch) {
  const extractKeys = (block) => {
    const keys = new Set();
    for (const line of block.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9_]+)\s*:\s*['"`]/);
      if (m) keys.add(m[1]);
    }
    return keys;
  };
  const enKeys = extractKeys(enBlockMatch[1]);
  const arKeys = extractKeys(arBlockMatch[1]);
  i18nKeyCount = enKeys.size;
  check(enKeys.size > 0 && arKeys.size > 0, 'EN/AR DICTIONARY blocks in src/i18n/translations.ts must be non-empty');
  const missingInAr = [...enKeys].filter((k) => !arKeys.has(k));
  const extraInAr = [...arKeys].filter((k) => !enKeys.has(k));
  if (missingInAr.length > 0) {
    errors.push(`Missing Arabic translation keys (${missingInAr.length}): ${missingInAr.slice(0, 10).join(', ')}`);
  }
  if (extraInAr.length > 0) {
    errors.push(`Extra Arabic keys missing from English dictionary (${extraInAr.length}): ${extraInAr.slice(0, 10).join(', ')}`);
  }
}

// 11. 0 Red Favorite Hearts across src/components/ and app/
const ICON_TAG_RE = /<Icon\b[\s\S]*?\/>/g;
const RED_HEART_COLOR_RE = /(?:colors\.status\.error|#EF4444|#FF5A5F|\bCORAL\b)/i;
for (const file of uiFiles) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const content = fs.readFileSync(file, 'utf8');
  let match;
  ICON_TAG_RE.lastIndex = 0;
  while ((match = ICON_TAG_RE.exec(content)) !== null) {
    if (/name\s*=\s*["']Heart["']/.test(match[0]) && RED_HEART_COLOR_RE.test(match[0])) {
      errors.push(`Red favorite Heart icon found in ${rel} (use unified Paw Purple colors.brand.primary)`);
    }
  }
}

// 12. 0 Explore Specialties on Home (removed for Egypt focus)
const homeSource = read('app/(tabs)/home.tsx') ?? '';
if (/\bexploreSpecialties\b|\bSpecialtyCard\b/.test(homeSource)) {
  errors.push('Forbidden exploreSpecialties or SpecialtyCard reference found in app/(tabs)/home.tsx');
}

if (errors.length > 0) {
  console.error(`VETLY CONSTRAINT CHECK FAILED (${errors.length} issues):`);
  for (const e of errors) console.error(` - ${e}`);
  process.exit(1);
}

console.log(
  `VETLY CONSTRAINT CHECK PASSED: ${REQUIRED_ROUTES.length} routes, ${REQUIRED_HEX.length} official v2.1.0 hex tokens, 5 tabs, 0 emojis, 0 telemedicine, 0 token leaks, 0 Math.random, 0 generic errors, ${checkedViewCount} security_invoker views, ${i18nKeyCount} EN/AR parity keys, 0 red hearts, 0 home specialties.`,
);
