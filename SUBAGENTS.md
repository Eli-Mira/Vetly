# VETLY — HarnessXGate v2 Native Orchestration Roster (`fleet-router`)

> **Project ID:** `vetly-v1-v2-f72a70` · **Target Branch:** `agent/vetly-full-v1-v2`  
> **Core Rule:** NEVER hardcode `engine: "copilot"` or `model: "gpt-6-luna"`. Use `fleet_context_seed` + `fleet_skills(action="select")` + `team_project(action="plan" | "run")` with isolated git worktrees, DAG `depends_on`, `headless_review: true`, and `engine: "auto"` for any direct `fleet_ask` calls.

## Native Pipeline (4 Steps)
1. **Seed Context:** `fleet_context_seed(action="seed", project_id="vetly-v1-v2-f72a70", use_freellmapi=true, sources=["file:.../AGENTS.md", "file:.../SPEC.md", "file:.../PLAN.md", "file:c:/Desktop/Policy.md.txt"])`
2. **Select Role Skills:** `fleet_skills(action="select", role=..., title=..., prompt=...)` + mandate 1–3 exact local `SKILL.md` paths in every mission prompt:
   - Always: `C:\Users\Mira-Lyra\.agents\skills\ponytail\SKILL.md`
   - Mobile/UI: `15_MOBILE_APP_DEVELOPMENT/skills/{expo-router,expo-native-ui,react-native-best-practices}/SKILL.md`
   - UI Polish: `02_FRONTEND_UI_AND_DESIGN_SYSTEMS/skills/frontend-design/SKILL.md`
   - QA/Tests: `05_TESTING_QA_AND_VERIFICATION/skills/verification-before-completion/SKILL.md`
   - Security/PDPL: `06_SECURITY_HARDENING_AND_AUDITING/skills/security-review/SKILL.md`
3. **Plan & Run Worktree DAG:**
   - `team_project(action="plan", project_id="vetly-v1-v2-f72a70", missions=[...])` with strictly disjoint `scope_paths` and explicit `depends_on`.
   - `team_project(action="run", project_id="vetly-v1-v2-f72a70", max_workers=4, headless_review=true, test_command=["npm","run","typecheck"])`.
4. **Resolve Escalations & Verify:**
   - `team_mission(action="escalations", project_id="vetly-v1-v2-f72a70")`
   - Direct `fleet_ask` (when needed) ALWAYS uses `engine: "auto"` + explicit `task` (`coding` | `ui-ux` | `testing` | `security` | `code-review` | `deep`).
   - Run `npm run qa:all` + `npm run e2e:mobile` before pushing `agent/vetly-full-v1-v2`.
