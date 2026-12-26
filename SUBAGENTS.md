# VETLY — HarnessXGate Multi-Subagent Roster (`fleet-router`)

> **Strategy:** Host agent acts as Tech Lead / Orchestrator / Verifier. Bulk code generation, screen waves, legal audits, and cross-family reviews are delegated to specialized free/low-cost HarnessXGate engines (`copilot`, `opencode`, `freellmapi`) on **strictly disjoint file scopes**.

## Specialist Squad (12 Roles)

| # | Role | Engine & Model | Mode | Owned Scope |
|---:|---|---|---|---|
| 1 | **Store & Test Engineer** | `copilot` (`gpt-6-luna`) | `agentic: true` | `src/store/*`, `tests/domain.test.ts` |
| 2 | **Design System & UI Kit Engineer** | `copilot` (`mai-code-2-flash`) | `agentic: true` | `src/components/*` (19 reusable components + `index.ts`) |
| 3 | **Entry & Auth Engineer (01–06)** | `opencode` (`opencode/deepseek-v4.1-flash-free`) | `agentic: true` | `app/_layout.tsx`, `app/index.tsx`, `app/onboarding.tsx`, `app/(auth)/*` |
| 4 | **Discovery & Profiles Engineer (07–12, 20, 24)** | `copilot` (`mai-code-2-flash`) | `agentic: true` | `app/(tabs)/_layout.tsx`, `home.tsx`, `search.tsx`, `app/discovery/*` |
| 5 | **Booking & Reviews Engineer (13, 17–19)** | `opencode` (`opencode/flint-v1.1-free`) | `agentic: true` | `app/booking/*`, `app/(tabs)/bookings.tsx`, `app/discovery/reviews/[doctorId].tsx` |
| 6 | **Pets & Account Engineer (14–16, 21–23, 25–27)** | `opencode` (`opencode/big-pickle`) | `agentic: true` | `app/(tabs)/pets.tsx`, `app/pets/add.tsx`, `app/pets/[id].tsx`, `app/(tabs)/profile.tsx`, `app/account/*` |
| 7 | **V2 OCR & Vet Transfer Engineer (28–30)** | `copilot` (`gpt-6-luna`) | `agentic: true` | `app/pets/ocr-scanner.tsx`, `ocr-review.tsx`, `vet-transfer.tsx` |
| 8 | **V2 Reminders & Caregivers Engineer (31–33)** | `opencode` (`opencode/deepseek-v4.1-flash-free`) | `agentic: true` | `app/pets/reminders.tsx`, `add-reminder.tsx`, `caregivers.tsx` |
| 9 | **V2 Daily Care, QR Tag, AI & RTL Engineer (34–37)** | `copilot` (`mai-code-2-flash`) | `agentic: true` | `app/pets/daily-care.tsx`, `qr-tag.tsx`, `app/ai/assistant.tsx`, `app/account/localization.tsx` |
| 10 | **Egyptian PDPL Legal & Security Auditor** | `freellmapi` (`claude-sonnet-4-5`) + `copilot` (`gpt-6-luna`) | `security` / `agentic` | Codebase scan → `app/legal/*`, `docs/PRIVACY_POLICY.md`, `docs/TERMS_OF_SERVICE.md` |
| 11 | **Cross-Family Code & RTL/A11y Reviewer** | `freellmapi` (`qwen3-coder-480b-a35b-instruct`) | `code-review` | RN/Expo Router edge cases, 44px touch targets, RTL mirroring, state bugs |
| 12 | **Vision / UI Craft & Anti-Slop Reviewer** | `freellmapi` (`nemotron-3.5-super-vl-120b-a12b`) | `ui-ux` | Visual hierarchy, zero double-nested cards, empty/loading/error states |

## Dispatch Rules
1. Always pass `workdir: "D:\\MIRA_HUB\\05_MIRA_BUSINESS\\03_PROJECTS\\01_Active\\Vetly"`.
2. Never assign overlapping file paths to concurrent workers.
3. Every worker must read `AGENTS.md`, `src/theme/tokens.ts`, `src/data/canonical-dataset.ts`, `src/store/vetly-store.tsx`, and `src/components/index.ts` before writing.
4. **2-Strike Fallback:** If an engine fails twice, fail over (`copilot` ↔ `opencode` ↔ `freellmapi` / native `flash` subagent).
