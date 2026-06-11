# Implementation Plan: Manager Pi Package (Alfred)

**Branch**: `001-manager-pi-package` | **Date**: 2026-06-11 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-manager-pi-package/spec.md`

## Summary

Build `manager-pi`, an installable Pi package whose user-facing manager agent is
Alfred. The v1 package provides project-local situational memory for Spec Kit
projects: project records, subtasks, agent sessions, shared artifacts, blockers,
next actions, conflicts, and audit events. It exposes Pi package resources for
agent workflows and executable state operations, stores durable state under the
managed project, and keeps Claude, Codex, and Pi-native sessions coordinated
through platform-neutral session records.

The plan is intentionally reachable: v1 does not attempt remote synchronization,
multi-user permissions, transcript ingestion, or automatic source-code edits.
It focuses on reliable local state, explicit human control, package correctness,
and testable coordination workflows.

## Technical Context

**Language/Version**: TypeScript 5.x on Node.js 20 LTS.

**Primary Dependencies**: Pi core peer dependencies as needed
(`@earendil-works/pi-agent-core`, `typebox`, `"*"` range); development
dependencies for TypeScript, Vitest, and TSX. Avoid runtime dependencies beyond
Pi peer packages unless a later task proves they are needed.

**Pi Package Resources**: Manifest-declared package resources in
`package.json`: `extensions/` for Alfred state commands, `skills/alfred/` for
agent workflow instructions, and `prompts/` for reusable status, handoff, and
conflict-resolution prompts. No `themes/` resource in v1.

**Supported Agent Platforms**: Claude, Codex, and Pi-native sessions represented
by the same `AgentSession` schema. Platform differences are adapter metadata
only in v1: `platform`, `sessionId`, `transcriptRef`, `handoffSummary`, and
`capabilities`.

**Storage**: Project-local files under `.manager-pi/`:
`.manager-pi/state.json` for current normalized records,
`.manager-pi/audit.jsonl` for append-only audit events, and
`.manager-pi/conflicts/` for unresolved conflict snapshots.

**Shared State Schema**: Normalized records for projects, subtasks, sessions,
shared artifacts, Spec Kit artifacts, blockers, next actions, conflicts, and
audit events. Every mutable record carries `id`, `createdAt`, `updatedAt`, and
`version`. Updates use optimistic concurrency by checking record `version`
before write and creating a conflict record on mismatch.

**Testing**: Vitest unit tests for state transitions and validation; contract
tests for command request/response shapes and agent adapters; integration tests
for package resource discovery, project initialization, session registration,
artifact refresh, conflict creation, conflict resolution, and secret scanning.

**Target Platform**: Cross-platform local developer environments supported by
Pi and Node.js 20: macOS, Linux, Windows, and project-local installs through
relative paths.

**Project Type**: Installable Pi package with executable extension commands,
skills, prompts, shared TypeScript library code, schemas, and tests.

**Performance Goals**: For a project with up to 50 subtasks, 100 shared
artifacts, and 20 sessions, Alfred renders a project situation summary in under
2 seconds on a typical developer machine. State update operations complete in
under 500 ms excluding filesystem contention.

**Constraints**: Offline-first; no network access required for normal state
operations; no secrets stored in shared state; no destructive file rewrite
without explicit operator confirmation; state files remain human-readable.

**Scale/Scope**: v1 supports one trusted local project at a time with one human
operator as final authority. Remote sync, access control between multiple
humans, automatic transcript parsing, and autonomous source-code changes are out
of scope.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Package Boundary**: PASS. The package boundary is explicit: `package.json`
  declares `extensions/`, `skills/alfred/`, and `prompts/`. No unlisted runtime
  resources are required.
- **Shared Situational Memory**: PASS. The plan defines project, subtask,
  session, artifact, blocker, next-action, conflict, and audit records with
  durable project-local storage.
- **Cross-Agent Interoperability**: PASS. Claude, Codex, and Pi-native sessions
  share one platform-neutral schema. Agent-specific behavior is metadata and
  contract-tested adapter behavior.
- **Human-Controlled Orchestration**: PASS. Conflict resolution, destructive
  operations, stale-session supersession, and spec/task rewrites require
  operator confirmation.
- **Security and Least Surprise**: PASS. The plan keeps state local, blocks or
  flags secret-looking values, documents executable package effects, and avoids
  network access for normal operations.
- **Validation Evidence**: PASS. Required validation is assigned to unit,
  contract, and integration test categories in this plan and in
  [contracts/](./contracts/).

## Project Structure

### Documentation (this feature)

```text
specs/001-manager-pi-package/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── extension-commands.md
│   ├── package-manifest.md
│   └── state-file.schema.json
└── tasks.md
```

### Source Code (repository root)

```text
package.json
tsconfig.json
vitest.config.ts

extensions/
└── alfred-manager.ts          # Pi extension command surface

skills/
└── alfred/
    └── SKILL.md              # Alfred workflow instructions

prompts/
├── alfred-status.md
├── alfred-handoff.md
└── alfred-resolve-conflict.md

src/
├── adapters/
│   ├── claude.ts
│   ├── codex.ts
│   └── pi-native.ts
├── commands/
│   ├── artifacts.ts
│   ├── conflicts.ts
│   ├── projects.ts
│   ├── sessions.ts
│   └── subtasks.ts
├── schemas/
│   ├── contracts.ts
│   └── state.ts
├── services/
│   ├── audit-log.ts
│   ├── conflict-service.ts
│   ├── secret-scan.ts
│   ├── situation-view.ts
│   └── state-store.ts
└── index.ts

tests/
├── contract/
│   ├── adapter-contract.test.ts
│   └── extension-commands.test.ts
├── integration/
│   ├── artifact-refresh.test.ts
│   ├── conflict-flow.test.ts
│   ├── package-loading.test.ts
│   └── resume-situation.test.ts
└── unit/
    ├── audit-log.test.ts
    ├── secret-scan.test.ts
    ├── state-store.test.ts
    └── transitions.test.ts
```

**Structure Decision**: Use a manifest-declared Pi package layout with
TypeScript source separated from Pi resource entry points. `extensions/`,
`skills/`, and `prompts/` are package resources. `src/` contains reusable
domain logic and state services. `tests/` mirrors the constitution-required
validation categories.

## Complexity Tracking

No constitution violations or complexity exceptions are required for v1.

## Phase 0 Research Summary

Detailed decisions are recorded in [research.md](./research.md). Key outcomes:

- Use a `package.json` `pi` manifest instead of relying only on conventional
  resource discovery.
- Store state project-locally under `.manager-pi/` using JSON plus JSONL audit
  events.
- Use optimistic concurrency and explicit conflict records instead of file locks
  as the primary conflict model.
- Treat Claude, Codex, and Pi-native sessions as one schema with adapter
  metadata rather than separate domain models.
- Keep v1 offline-first and single-operator.

## Phase 1 Design Summary

Design artifacts produced:

- [data-model.md](./data-model.md): durable records, relationships,
  validation rules, and state transitions.
- [contracts/extension-commands.md](./contracts/extension-commands.md):
  command contracts for Alfred's Pi extension surface.
- [contracts/package-manifest.md](./contracts/package-manifest.md): expected
  package metadata and Pi resource manifest.
- [contracts/state-file.schema.json](./contracts/state-file.schema.json):
  versioned state-file contract.
- [quickstart.md](./quickstart.md): project-local install and validation path.

## Post-Design Constitution Check

- **Package Boundary**: PASS. `contracts/package-manifest.md` pins the manifest
  resource set and no theme resource is planned for v1.
- **Shared Situational Memory**: PASS. `data-model.md` and
  `contracts/state-file.schema.json` define the required records and audit
  model.
- **Cross-Agent Interoperability**: PASS. The command contracts require one
  adapter-neutral session model with platform values for `claude`, `codex`, and
  `pi-native`.
- **Human-Controlled Orchestration**: PASS. Contracts require preview,
  confirmation, conflict status, and operator decisions for sensitive state
  changes.
- **Security and Least Surprise**: PASS. The quickstart and contracts document
  local storage, no normal network requirement, secret scanning, and explicit
  confirmation for destructive effects.
- **Validation Evidence**: PASS. Contract and quickstart validation steps cover
  package loading, state transitions, conflicts, adapter behavior, and secret
  handling.
