## EXECUTION DIRECTIVE: MAX CAPABILITY, MINIMUM COST
1. **Route to the Best Primitive:**
   - **Skills:** Load only task-relevant skills first to lock in workflows and quality bars.
   - **MCPs & Tools:** Pull live docs, schemas, and system state instead of guessing from memory.
   - **CLI & Scripts:** Offload bulk edits, search, parsing, and checks to fast local commands instead of burning model tokens.
2. **Cut Token & Turn Waste:**
   - **Batch Calls:** Fire independent reads, searches, and MCP calls in parallel in one turn.
   - **Targeted Context:** Read specific files, symbols, or line ranges only—never dump whole directories or re-read unchanged files.
   - **2-Strike Breaker:** If a tool call or fix fails twice, stop retrying, diagnose the root cause, and switch tactics.
3. **Verify Before Done:** Run real checks (tests, build, lint, typecheck, or live tool verification) and fix failures before replying.
4. **Output:** Zero fluff, surgical diffs only. Report: what changed, what checks passed, and any blocker.

---

# VETLY — Agent Engineering & Product Contract

> **Product:** **VETLY** — *"Better Veterinary Care, Made Simple."*  
> **Stack:** React Native (Expo SDK 53 + Expo Router + TypeScript) — **Portrait Mobile Application Only (`390×844` baseline)**.

## Non-Negotiable Rules
1. **Mobile Only:** Never build websites, desktop dashboards, or responsive desktop layouts. Portrait smartphone UX only, `>= 44×44px` touch targets, `24px` top-radius bottom sheets, safe-area insets.
2. **In-Person Clinic Visits Only:** ZERO video consultations, voice calls, virtual doctor visits, telemedicine, or AI medication dosing. Screen 36 (`VETLY AI Care Assistant`) is strictly educational/triage and routes clinical concerns to physical clinic booking or 24/7 ER clinics.
3. **Exact Brand & 10-Color Palette (`src/theme/tokens.ts`):**
   - `brand.primary` `#4D2BCF` | `brand.lavender` `#CEBFFF` | `surface.card` `#FFFFFF` | `surface.bg` `#F8F7FC`
   - `text.primary` `#211B32` | `text.secondary` `#777386` | `border.subtle` `#EBE8F3`
   - `status.success` `#20A675` | `status.warning` `#F2A64B` | `status.error` `#E34D59`
4. **Strict Visual Craft:** Strictly `VETLY` spelling, unmodified `VetlyLogo` (with drop-in `assets/images/vetly-logo.png` override), `lucide-react-native` outline icons (`strokeWidth={1.75}`), ZERO raw UI emojis, ZERO double-nested cards, strictly **5 bottom tabs** (`Home`, `Search`, `Bookings`, `My Pets`, `Profile`).
5. **Security & Route Hygiene:**
   - `app/` holds ONLY Expo Router routes & `_layout.tsx` files; all reusable code lives in `src/`.
   - Auth tokens use `src/store/secure-auth.ts` (`expo-secure-store`, key `vetly.auth.token` on native; memory fallback on web QA). NEVER store auth tokens in `AsyncStorage`.
   - Currency is strictly `EGP` (`0 EGP booking fee`).
6. **Git Guardrail:** Push only to `agent/*` branches. Never bypass hooks (`C:/Projects/.githooks`).

## Mandatory HarnessXGate v2 Orchestration Policy (`fleet-router`)
- **Project ID:** `vetly-v1-v2-f72a70` (`target_branch: "agent/vetly-full-v1-v2"`).
- **Multi-Mission Waves:** Always use `fleet_context_seed` → `fleet_skills(action="select")` → `team_project(action="plan" | "run", headless_review=true, test_command=["npm","run","typecheck"])` in isolated git worktrees with disjoint `scope_paths` and DAG `depends_on`.
- **Direct `fleet_ask` Rule:** ALWAYS pass `engine: "auto"` with the exact `task` (`coding`, `ui-ux`, `testing`, `security`, `code-review`, `deep`). NEVER hardcode `engine: "copilot"` or `model: "gpt-6-luna"`.

## Mandated Local Skill Paths (Load 1–3 Per Mission)
- **Always Required:** `C:\Users\Mira-Lyra\.agents\skills\ponytail\SKILL.md`
- **Mobile/UI Missions:**
  - `D:\MIRA_HUB\05_MIRA_BUSINESS\06_SKILL_SETS\15_MOBILE_APP_DEVELOPMENT\skills\expo-router\SKILL.md`
  - `D:\MIRA_HUB\05_MIRA_BUSINESS\06_SKILL_SETS\15_MOBILE_APP_DEVELOPMENT\skills\expo-native-ui\SKILL.md`
  - `D:\MIRA_HUB\05_MIRA_BUSINESS\06_SKILL_SETS\15_MOBILE_APP_DEVELOPMENT\skills\react-native-best-practices\SKILL.md`
- **UI Polish:** `D:\MIRA_HUB\05_MIRA_BUSINESS\06_SKILL_SETS\02_FRONTEND_UI_AND_DESIGN_SYSTEMS\skills\frontend-design\SKILL.md`
- **QA/Tests:** `D:\MIRA_HUB\05_MIRA_BUSINESS\06_SKILL_SETS\05_TESTING_QA_AND_VERIFICATION\skills\verification-before-completion\SKILL.md`
- **Security/PDPL:** `D:\MIRA_HUB\05_MIRA_BUSINESS\06_SKILL_SETS\06_SECURITY_HARDENING_AND_AUDITING\skills\security-review\SKILL.md`

## Verification Commands
```powershell
npm run typecheck
npm test
npm run verify:constraints
npm run build:web
npm run e2e:mobile
npm run qa:all
```
