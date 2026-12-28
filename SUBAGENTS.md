# VETLY — HarnessXGate v2 Native Orchestration Roster (`fleet-router`)

> **Project ID:** `vetly-v1-v2-f72a70` · **Target Branch:** `agent/vetly-full-v1-v2`  
> **Core Rule:** NEVER hardcode `engine: "copilot"` or `model: "gpt-6-luna"`. Use `fleet_context_seed` + `fleet_skills(action="select")` + `team_project(action="plan" | "run")` with isolated git worktrees, DAG `depends_on`, `headless_review: true`, and `engine: "auto"` for any direct `fleet_ask` calls.

## Native Pipeline (4 Steps)
1. **Seed Context:** `fleet_context_seed(action="seed", project_id="vetly-v1-v2-f72a70", use_freellmapi=true, sources=["file:.../AGENTS.md", "file:.../SPEC.md", "file:.../PLAN.md", "file:c:/Desktop/Policy.md.txt"])`
2. **Select Role Skills (MANDATORY EVERYWHERE):** Every subagent & worker MUST be given the exact Mira Skill Vault folder path `D:\MIRA_HUB\05_MIRA_BUSINESS\06_SKILL_SETS\<CATEGORY>\skills\` and MUST read & apply ALL relevant `SKILL.md` files before executing:
   - Always: `C:\Users\Mira-Lyra\.agents\skills\ponytail\SKILL.md`
   - Mobile/UI: ALL skills in `15_MOBILE_APP_DEVELOPMENT\skills\`
   - Frontend/Design Systems: ALL skills in `02_FRONTEND_UI_AND_DESIGN_SYSTEMS\skills\`
   - Motion/Animations: ALL skills in `03_MOTION_3D_AND_CREATIVE_VISUALS\skills\`
   - QA/Tests: ALL skills in `05_TESTING_QA_AND_VERIFICATION\skills\`
   - Security/PDPL (Before & After): ALL skills in `06_SECURITY_HARDENING_AND_AUDITING\skills\`
   - DevOps/Cloud/Release: ALL skills in `07_DEVOPS_CLOUD_AND_RELEASE\skills\`
   - Subagent Models: Default to `Gemini Helium (High)` / `Gemini Neon (High)`.
3. **Plan & Run Worktree DAG:**
   - `team_project(action="plan", project_id="vetly-v1-v2-f72a70", missions=[...])` with strictly disjoint `scope_paths` and explicit `depends_on`.
   - `team_project(action="run", project_id="vetly-v1-v2-f72a70", max_workers=4, headless_review=true, test_command=["npm","run","typecheck"])`.
4. **Resolve Escalations & Verify:**
   - `team_mission(action="escalations", project_id="vetly-v1-v2-f72a70")`
   - Direct `fleet_ask` (when needed) ALWAYS uses `engine: "auto"` + explicit `task` (`coding` | `ui-ux` | `testing` | `security` | `code-review` | `deep`).
   - Run `npm run qa:all` + `npm run e2e:mobile` before pushing `agent/vetly-full-v1-v2`.
