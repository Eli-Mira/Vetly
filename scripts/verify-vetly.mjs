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
  if (NON_EGP_PRICE_RE.test(content)) {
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

if (errors.length > 0) {
  console.error(`VETLY CONSTRAINT CHECK FAILED (${errors.length} issues):`);
  for (const e of errors) console.error(` - ${e}`);
  process.exit(1);
}

console.log(`VETLY CONSTRAINT CHECK PASSED: ${REQUIRED_ROUTES.length} routes, ${REQUIRED_HEX.length} official v2.1.0 hex tokens, 5 tabs, 0 emojis, 0 telemedicine, 0 token leaks.`);
