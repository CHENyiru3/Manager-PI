<!-- SPECKIT START -->
Current Spec Kit plan: `specs/001-manager-pi-package/plan.md`.
Before changing package resources, specs, plans, tasks, or project/subtask/session
state, read the current plan and `.specify/memory/constitution.md`.

Alfred is a standalone CLI tool (not a Pi-specific package). It works with Claude,
Codex, and Pi-native sessions through the same `alfred` CLI. Agent instructions
are in `agents/`.

## Project Architecture
- `src/cli/` — CLI entry point
- `src/commands/` — command handlers for init, status, subtasks, sessions, artifacts, conflicts
- `src/services/` — state-store (JSON under `.manager-pi/`), audit-log (JSONL), secret-scan, situation-view
- `src/schemas/` — TypeScript types for state records and command contracts
- `src/adapters/` — platform-specific metadata normalizers (claude, codex, pi-native)
- `agents/` — agent instruction markdown files for each platform
- `tests/` — unit, contract, and integration tests (Vitest)
<!-- SPECKIT END -->
