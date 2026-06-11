# Tasks: Manager Pi Package (Alfred)

**Input**: Design documents from `/specs/001-manager-pi-package/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Tests are mandatory for this feature because the constitution requires validation for state transitions, conflict resolution, package loading, supported agent adapters, and security-sensitive behavior.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Every task includes an exact file path

## Path Conventions

- Package metadata: `package.json`, `tsconfig.json`, `vitest.config.ts`
- Pi resources: `extensions/`, `skills/`, `prompts/`
- Implementation: `src/`
- Tests: `tests/`
- Alfred project state at runtime: `.manager-pi/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the TypeScript Pi package skeleton and package resources.

- [ ] T001 Create package metadata with `pi` manifest, `pi-package` keyword, scripts, peer dependencies, and dev dependencies in package.json
- [ ] T002 Create TypeScript compiler configuration for Node 20 ESM output in tsconfig.json
- [ ] T003 Create Vitest configuration for unit, contract, and integration tests in vitest.config.ts
- [ ] T004 Create package source and resource directories in extensions/, skills/alfred/, prompts/, src/adapters/, src/commands/, src/schemas/, src/services/, tests/unit/, tests/contract/, and tests/integration/
- [ ] T005 Create package entry point exporting Alfred command handlers in src/index.ts
- [ ] T006 Create Pi extension entry point that re-exports Alfred command handlers in extensions/alfred-manager.ts
- [ ] T007 [P] Create Alfred skill instructions requiring plan/constitution/state checks in skills/alfred/SKILL.md
- [ ] T008 [P] Create status prompt template in prompts/alfred-status.md
- [ ] T009 [P] Create handoff prompt template in prompts/alfred-handoff.md
- [ ] T010 [P] Create conflict-resolution prompt template in prompts/alfred-resolve-conflict.md
- [ ] T011 [P] Create package manifest contract test covering pi manifest resources in tests/contract/package-manifest.test.ts
- [ ] T012 [P] Create package loading integration test scaffold for local package resources in tests/integration/package-loading.test.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement shared schema, validation, storage, audit, secret scanning, and adapter primitives required by all stories.

**CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T013 Define shared enums and base record types from data-model.md in src/schemas/state.ts
- [ ] T014 Define command request and response types from contracts/extension-commands.md in src/schemas/contracts.ts
- [ ] T015 [P] Create Claude adapter metadata normalizer in src/adapters/claude.ts
- [ ] T016 [P] Create Codex adapter metadata normalizer in src/adapters/codex.ts
- [ ] T017 [P] Create Pi-native adapter metadata normalizer in src/adapters/pi-native.ts
- [ ] T018 [P] Create adapter contract tests for claude, codex, and pi-native in tests/contract/adapter-contract.test.ts
- [ ] T019 Implement state file path resolution for project-local `.manager-pi/` storage in src/services/state-store.ts
- [ ] T020 Implement empty state factory for ProjectRecord and normalized collections in src/services/state-store.ts
- [ ] T021 Implement state load/save with schemaVersion 1 and atomic write behavior in src/services/state-store.ts
- [ ] T022 [P] Implement append-only audit event writer with redaction support in src/services/audit-log.ts
- [ ] T023 [P] Implement secret-looking value scanner for keys and values in src/services/secret-scan.ts
- [ ] T024 [P] Implement reusable state transition validators for subtasks, sessions, conflicts, blockers, and next actions in src/services/state-store.ts
- [ ] T025 [P] Create unit tests for state schemas and transition validators in tests/unit/transitions.test.ts
- [ ] T026 [P] Create unit tests for state load/save and empty state factory in tests/unit/state-store.test.ts
- [ ] T027 [P] Create unit tests for audit redaction and append-only behavior in tests/unit/audit-log.test.ts
- [ ] T028 [P] Create unit tests for secret detection and override behavior in tests/unit/secret-scan.test.ts

**Checkpoint**: Foundation ready - package resources, schemas, adapters, state storage, audit logging, and secret scanning can be used by story work.

---

## Phase 3: User Story 1 - Install and Inspect Project Situation (Priority: P1) MVP

**Goal**: A human operator installs the Manager Pi package, initializes Alfred in a trusted project, and views a complete empty or populated project situation.

**Independent Test**: Install the package locally in a sample project, initialize Alfred, and verify the status view reports project record, specs, subtasks, sessions, blockers, shared artifacts, and next actions without missing required categories.

### Tests for User Story 1

- [ ] T029 [P] [US1] Create contract tests for alfred.project.init and alfred.project.status responses in tests/contract/extension-commands.test.ts
- [ ] T030 [P] [US1] Create integration test for local package install/resource discovery expectations in tests/integration/package-loading.test.ts
- [ ] T031 [P] [US1] Create integration test for project initialization and empty status summary in tests/integration/resume-situation.test.ts

### Implementation for User Story 1

- [ ] T032 [US1] Implement alfred.project.init command handler in src/commands/projects.ts
- [ ] T033 [US1] Implement alfred.project.status command handler in src/commands/projects.ts
- [ ] T034 [US1] Implement situation summary builder for project, subtasks, sessions, blockers, conflicts, artifacts, and next actions in src/services/situation-view.ts
- [ ] T035 [US1] Wire project command handlers through public exports in src/index.ts
- [ ] T036 [US1] Wire project command handlers into Pi extension resource in extensions/alfred-manager.ts
- [ ] T037 [US1] Update Alfred skill with initialize/status usage workflow in skills/alfred/SKILL.md
- [ ] T038 [US1] Update status prompt with project overview output expectations in prompts/alfred-status.md
- [ ] T039 [US1] Document US1 quickstart validation commands and expected results in specs/001-manager-pi-package/quickstart.md
- [ ] T040 [US1] Run US1 tests with npm test -- tests/contract/extension-commands.test.ts tests/integration/package-loading.test.ts tests/integration/resume-situation.test.ts

**Checkpoint**: User Story 1 is independently usable as an installable package that initializes Alfred state and shows project situation.

---

## Phase 4: User Story 2 - Coordinate Subtasks Across Agent Sessions (Priority: P2)

**Goal**: Alfred registers Claude, Codex, and Pi-native sessions against subtasks, tracks blockers and next actions, preserves superseded sessions, and creates operator-resolvable conflicts.

**Independent Test**: Register three sessions on related subtasks, update their statuses and blockers, supersede one stale session, and verify project and subtask records show correct ownership, history, and next action.

### Tests for User Story 2

- [ ] T041 [P] [US2] Create contract tests for alfred.subtask.upsert, alfred.session.register, alfred.session.update, alfred.conflict.resolve, and alfred.audit.list in tests/contract/extension-commands.test.ts
- [ ] T042 [P] [US2] Create integration test for registering claude, codex, and pi-native sessions on subtasks in tests/integration/conflict-flow.test.ts
- [ ] T043 [P] [US2] Create integration test proving version mismatch creates an open conflict without overwriting state in tests/integration/conflict-flow.test.ts
- [ ] T044 [P] [US2] Create integration test for session supersession preserving history and audit events in tests/integration/conflict-flow.test.ts

### Implementation for User Story 2

- [ ] T045 [US2] Implement SubtaskRecord create/update/archive logic with optimistic expectedVersion checks in src/commands/subtasks.ts
- [ ] T046 [US2] Implement AgentSessionRecord register/update/supersede logic with platform validation in src/commands/sessions.ts
- [ ] T047 [US2] Implement BlockerRecord and NextActionRecord update helpers used by subtasks and sessions in src/commands/subtasks.ts
- [ ] T048 [US2] Implement conflict creation, conflict snapshot persistence, and affected-record blocking in src/services/conflict-service.ts
- [ ] T049 [US2] Implement alfred.conflict.resolve command handler with operator decision and confirm checks in src/commands/conflicts.ts
- [ ] T050 [US2] Implement alfred.audit.list read-only command handler in src/commands/conflicts.ts
- [ ] T051 [US2] Wire subtask, session, conflict, and audit command handlers through src/index.ts
- [ ] T052 [US2] Wire subtask, session, conflict, and audit command handlers into extensions/alfred-manager.ts
- [ ] T053 [US2] Update Alfred handoff prompt with session registration and supersession fields in prompts/alfred-handoff.md
- [ ] T054 [US2] Update Alfred conflict prompt with operator decision requirements in prompts/alfred-resolve-conflict.md
- [ ] T055 [US2] Update Alfred skill with session coordination, conflict, blocker, and next-action workflow in skills/alfred/SKILL.md
- [ ] T056 [US2] Run US2 tests with npm test -- tests/contract/adapter-contract.test.ts tests/contract/extension-commands.test.ts tests/integration/conflict-flow.test.ts

**Checkpoint**: User Stories 1 and 2 work together, and Alfred can coordinate subtasks and sessions with conflict-safe state updates.

---

## Phase 5: User Story 3 - Manage Spec Kit Task Artifacts (Priority: P3)

**Goal**: Alfred tracks Spec Kit artifacts governing each subtask, detects missing or changed artifacts, marks affected sessions stale, and recommends linking or creating missing artifacts.

**Independent Test**: Link subtasks to multiple Spec Kit artifacts, change one artifact after sessions are registered, and verify Alfred identifies affected subtasks, stale sessions, and the next operator action.

### Tests for User Story 3

- [ ] T057 [P] [US3] Create contract tests for alfred.artifact.refresh responses and path validation in tests/contract/extension-commands.test.ts
- [ ] T058 [P] [US3] Create integration test for discovering Spec Kit artifacts under specs/001-manager-pi-package/ in tests/integration/artifact-refresh.test.ts
- [ ] T059 [P] [US3] Create integration test for changed artifact marking affected sessions as stale in tests/integration/artifact-refresh.test.ts
- [ ] T060 [P] [US3] Create integration test for missing governing artifact recommending a next action in tests/integration/artifact-refresh.test.ts

### Implementation for User Story 3

- [ ] T061 [US3] Implement shared artifact and Spec Kit artifact fingerprinting in src/commands/artifacts.ts
- [ ] T062 [US3] Implement alfred.artifact.refresh command handler with project-root path validation in src/commands/artifacts.ts
- [ ] T063 [US3] Implement affected subtask and session stale-context detection in src/commands/artifacts.ts
- [ ] T064 [US3] Implement missing governing artifact warnings and next-action recommendations in src/services/situation-view.ts
- [ ] T065 [US3] Wire artifact command handlers through src/index.ts
- [ ] T066 [US3] Wire artifact command handlers into extensions/alfred-manager.ts
- [ ] T067 [US3] Update Alfred skill with Spec Kit artifact refresh and stale-context workflow in skills/alfred/SKILL.md
- [ ] T068 [US3] Update status prompt to include stale artifacts and missing governing artifact warnings in prompts/alfred-status.md
- [ ] T069 [US3] Update quickstart artifact refresh validation in specs/001-manager-pi-package/quickstart.md
- [ ] T070 [US3] Run US3 tests with npm test -- tests/contract/extension-commands.test.ts tests/integration/artifact-refresh.test.ts tests/integration/resume-situation.test.ts

**Checkpoint**: All user stories are independently functional, and Alfred can keep subtasks aligned with Spec Kit artifacts.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validate release readiness, package safety, and documentation across all stories.

- [ ] T071 Validate package manifest resources match contracts/package-manifest.md in package.json
- [ ] T072 Run full test suite with npm test and record results in specs/001-manager-pi-package/quickstart.md
- [ ] T073 Run type checking with npm run typecheck and fix any issues in src/
- [ ] T074 Run lint or formatting command from package.json and fix issues in src/, extensions/, tests/, skills/, and prompts/
- [ ] T075 Review .manager-pi/ state writes for project-root confinement in src/services/state-store.ts and src/commands/artifacts.ts
- [ ] T076 Review secret scanning coverage against SC-006 in tests/unit/secret-scan.test.ts and tests/integration/resume-situation.test.ts
- [ ] T077 Validate quickstart end-to-end in a temporary sample project and update specs/001-manager-pi-package/quickstart.md with any corrected commands
- [ ] T078 Update README.md with Manager Pi package purpose, Alfred naming, install path, package resources, and safety notes
- [ ] T079 Update specs/001-manager-pi-package/contracts/extension-commands.md if implementation response fields differ from the contract
- [ ] T080 Verify AGENTS.md still points to specs/001-manager-pi-package/plan.md before handoff

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Setup completion and blocks all user stories.
- **User Story 1 (Phase 3)**: Depends on Foundational completion; MVP scope.
- **User Story 2 (Phase 4)**: Depends on Foundational completion and uses US1 status view for verification.
- **User Story 3 (Phase 5)**: Depends on Foundational completion and is easiest after US1 status view exists.
- **Polish (Phase 6)**: Depends on desired user stories being complete.

### User Story Dependencies

- **US1**: Can deliver alone as MVP.
- **US2**: Can start after Phase 2, but final verification should include US1 status view.
- **US3**: Can start after Phase 2, but final verification should include US1 status view and US2 session records.

### Within Each User Story

- Tests MUST be written and fail before implementation tasks in that story.
- Command contract tests before command handlers.
- State/service logic before extension wiring.
- Prompt and skill updates after command behavior exists.
- Run story-specific tests before moving to the next story.

---

## Parallel Opportunities

- Setup resource files T007-T010 can run in parallel after T004.
- Foundational adapters T015-T017 can run in parallel.
- Foundational tests T025-T028 can run in parallel after schema/service signatures exist.
- US1 tests T029-T031 can run in parallel.
- US2 tests T041-T044 can run in parallel.
- US3 tests T057-T060 can run in parallel.
- Prompt and skill updates for a completed story can run in parallel with documentation updates touching different files.

---

## Parallel Example: User Story 1

```bash
Task: "T029 [P] [US1] Create contract tests for alfred.project.init and alfred.project.status responses in tests/contract/extension-commands.test.ts"
Task: "T030 [P] [US1] Create integration test for local package install/resource discovery expectations in tests/integration/package-loading.test.ts"
Task: "T031 [P] [US1] Create integration test for project initialization and empty status summary in tests/integration/resume-situation.test.ts"
```

## Parallel Example: User Story 2

```bash
Task: "T042 [P] [US2] Create integration test for registering claude, codex, and pi-native sessions on subtasks in tests/integration/conflict-flow.test.ts"
Task: "T043 [P] [US2] Create integration test proving version mismatch creates an open conflict without overwriting state in tests/integration/conflict-flow.test.ts"
Task: "T044 [P] [US2] Create integration test for session supersession preserving history and audit events in tests/integration/conflict-flow.test.ts"
```

## Parallel Example: User Story 3

```bash
Task: "T058 [P] [US3] Create integration test for discovering Spec Kit artifacts under specs/001-manager-pi-package/ in tests/integration/artifact-refresh.test.ts"
Task: "T059 [P] [US3] Create integration test for changed artifact marking affected sessions as stale in tests/integration/artifact-refresh.test.ts"
Task: "T060 [P] [US3] Create integration test for missing governing artifact recommending a next action in tests/integration/artifact-refresh.test.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: package skeleton and Pi resources.
2. Complete Phase 2: schemas, storage, audit, secret scan, adapter primitives.
3. Complete Phase 3: project init and status view.
4. Stop and validate local install, initialization, empty state, and status summary.

### Incremental Delivery

1. US1 delivers installable Alfred with project-local situation view.
2. US2 adds subtask/session coordination, blocker/next-action tracking, audit history, supersession, and conflicts.
3. US3 adds Spec Kit artifact management and stale-session detection.
4. Polish validates release readiness, quickstart, full tests, and docs.

### Validation Gate Before Implementation Handoff

- All tasks follow checklist format.
- Each user story has independent tests and implementation tasks.
- Constitution-required tests are present for package loading, state transitions, adapters, conflict handling, and secret scanning.
- MVP scope is Phase 1 + Phase 2 + Phase 3.
