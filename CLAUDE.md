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

# VETLY — Claude / Agent Project Instructions

See [`AGENTS.md`](./AGENTS.md), [`SPEC.md`](./SPEC.md), [`PLAN.md`](./PLAN.md), [`LOOPS.md`](./LOOPS.md), [`CHECKLIST.md`](./CHECKLIST.md), and [`DEPLOYMENT.md`](./DEPLOYMENT.md).

## Fast Reference
- **App:** Native portrait mobile app (React Native + Expo Router + TypeScript) for physical veterinary clinic bookings in Egypt (`EGP` only).
- **Hard Guardrails:** Strictly 5 tabs, official Paw Purple `#4D26E0` design system, zero raw UI emojis, zero double-nested cards, zero telemedicine/video/voice calls, `expo-secure-store` for auth tokens, complete EN (LTR) + AR (RTL, Cairo font) parity.
- **Mandatory Mira Skill Vault:** Every agent & subagent MUST read and apply all relevant `SKILL.md` files inside `D:\MIRA_HUB\05_MIRA_BUSINESS\06_SKILL_SETS\` (and `C:\Users\Mira-Lyra\.agents\skills\ponytail\SKILL.md`) before coding, testing, or auditing — security skills (`06_SECURITY_HARDENING_AND_AUDITING`) are mandatory before and after major releases.
- **Canonical Dataset:** `src/data/canonical-dataset.ts` (`Sarah Mahmoud`, `Max`, `Luna`, `Dr. Ahmed Hassan`, `350 EGP`, `Sheikh Zayed, Giza`, `VTL-2026-8419`).
- **Verification:** Run `npm run qa:all` (`typecheck`, `test`, `verify:constraints`, `build:web`) before committing to any `agent/*` branch.
