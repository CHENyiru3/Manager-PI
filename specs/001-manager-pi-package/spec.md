# Feature Specification: Manager Pi Package (Alfred)

**Feature Branch**: `001-manager-pi-package`

**Created**: 2026-06-11

**Status**: Draft

**Input**: User description: "Create an installable Manager Pi package that tracks project, subtask, session, shared artifact, manage all SPEC files for tasks, blocker, and next-action state across Claude, Codex, and Pi-native sessions."

## Clarifications

### Session 2026-06-11

- Q: What canonical name should the manager agent use? → A: Alfred.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Install and Inspect Project Situation (Priority: P1)

A human operator installs the Manager Pi package for a trusted project and asks
Alfred to show the current project situation, including active specs, subtasks,
sessions, blockers, shared artifacts, and recommended next actions.

**Why this priority**: The package has no value until a human can install it and
quickly understand the project state without reading scattered session history.

**Independent Test**: Install the package in a sample project with existing
Spec Kit files, register the project, and verify that the operator sees a
complete project overview with no missing required state categories.

**Acceptance Scenarios**:

1. **Given** a trusted project with Spec Kit files, **When** the operator
   installs the Manager Pi package and asks Alfred for a project overview,
   **Then** Alfred lists the project record, known specs, subtasks, active
   sessions, shared artifacts, blockers, and next actions.
2. **Given** a project with no existing manager state, **When** the operator
   initializes Alfred, **Then** the package creates a project record and clearly
   reports that no subtasks or sessions are registered yet.
3. **Given** a project where required package resources are unavailable,
   **When** the operator requests the overview, **Then** the package reports the
   missing capability and gives a safe recovery path without corrupting state.

---

### User Story 2 - Coordinate Subtasks Across Agent Sessions (Priority: P2)

A human operator assigns or reviews subtasks while Claude, Codex, and Pi-native
sessions work on related tasks. Alfred records which session is responsible for
each subtask, which shared artifacts it may touch, whether it is blocked, and
what the next action is.

**Why this priority**: The core problem is high-throughput work across multiple
agent sessions. Coordination must remain reliable when work is split across
agents or restarted in a different session.

**Independent Test**: Register three sessions on related subtasks, update their
statuses and blockers, supersede one stale session, and verify that the project
overview and each subtask record reflect the correct ownership, history, and
next action.

**Acceptance Scenarios**:

1. **Given** a subtask linked to a spec and shared artifacts, **When** a Claude,
   Codex, or Pi-native session claims the subtask, **Then** Alfred records
   the session identity, agent platform, assigned scope, status, and timestamp.
2. **Given** two sessions attempt to update the same subtask or shared artifact,
   **When** Alfred detects conflicting updates, **Then** it preserves both
   attempted changes, marks the conflict, and requires an operator decision
   before treating either update as authoritative.
3. **Given** a session becomes stale or is intentionally replaced, **When** the
   operator supersedes it, **Then** Alfred preserves its history and moves
   ownership, blocker, and next-action state to the selected active session.

---

### User Story 3 - Manage Spec Kit Task Artifacts (Priority: P3)

A human operator uses Alfred to keep Spec Kit artifacts aligned with the
actual project situation. The package tracks which spec, plan, task list,
checklist, research note, data model, quickstart, and contract artifacts govern
each subtask and flags artifacts that are missing, stale, or conflicting.

**Why this priority**: Shared specs and plans are the coordination source for
many agent sessions. The manager must prevent subtasks from drifting away from
the SPEC files that define them.

**Independent Test**: Link subtasks to multiple Spec Kit artifacts, change one
artifact after sessions are registered, and verify that Alfred identifies
affected subtasks, warns about stale session context, and recommends the next
operator action.

**Acceptance Scenarios**:

1. **Given** a subtask governed by a spec, plan, and task list, **When** the
   operator views that subtask, **Then** Alfred shows the governing
   artifacts, their current state, and any known missing or stale artifact.
2. **Given** a spec or task artifact changes after an agent session starts,
   **When** Alfred refreshes the project situation, **Then** it marks
   affected sessions as needing context review before further work proceeds.
3. **Given** a subtask has no linked governing artifact, **When** the operator
   asks for next actions, **Then** Alfred recommends linking or creating the
   missing artifact before implementation work continues.

---

### Edge Cases

- A project has no existing Spec Kit artifacts or manager state.
- Two agent sessions update the same subtask or shared artifact before either
  update is reviewed.
- A session is interrupted before it records a final status or handoff summary.
- A required package resource is missing, disabled, filtered out, or not trusted
  by the project.
- A shared artifact is deleted, renamed, or moved after subtasks reference it.
- A blocker is resolved in one session while another session still treats it as
  active.
- A state file contains a secret-looking value or sensitive command output.
- The operator requests an action that would overwrite, discard, or rewrite
  shared specs, plans, task lists, or session history.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Manager Pi package MUST be installable as a Pi package for a
  trusted project and expose enough package metadata for operators to review
  what it adds before use.
- **FR-002**: Alfred MUST be the canonical user-facing manager agent name in
  package prompts, project situation views, session handoffs, and operator
  messages; Manager Pi remains the package and project descriptor.
- **FR-003**: Alfred MUST maintain a project record that identifies the
  project, its active feature specs, related planning artifacts, known subtasks,
  active and superseded sessions, shared artifacts, blockers, and next actions.
- **FR-004**: Alfred MUST allow the operator to create, view, update, and
  archive subtask records without losing previous status history.
- **FR-005**: Alfred MUST allow Claude, Codex, and Pi-native sessions to be
  registered against subtasks with a session identity, agent platform, status,
  assigned scope, touched artifacts, and timestamp.
- **FR-006**: Alfred MUST track shared artifacts used by subtasks, including
  Spec Kit specs, plans, task lists, checklists, research notes, data models,
  quickstarts, contracts, and other project files chosen by the operator.
- **FR-007**: Alfred MUST identify the governing spec, plan, and task
  artifacts for each subtask whenever those artifacts exist.
- **FR-008**: Alfred MUST show blockers and next actions at both project and
  subtask level, including the actor or session responsible for the next action
  when known.
- **FR-009**: Alfred MUST preserve an audit trail for state changes,
  including actor or session, changed fields, previous value, new value, reason
  when provided, and timestamp.
- **FR-010**: Alfred MUST detect conflicting updates to the same subtask,
  session, blocker, next action, or shared artifact reference and require
  operator resolution before marking the conflict resolved.
- **FR-011**: Alfred MUST preserve stale, interrupted, and superseded
  session history while clearly separating it from currently active work.
- **FR-012**: Alfred MUST warn when a session's recorded context may be
  stale because a linked spec, plan, task list, or shared artifact changed after
  the session started.
- **FR-013**: Alfred MUST prevent secret-looking values from being stored in
  shared state by default and warn the operator when sensitive content appears
  in proposed state updates.
- **FR-014**: Alfred MUST require explicit operator confirmation before any
  action that overwrites shared specs, plans, task lists, manager state, or
  session history.
- **FR-015**: Alfred MUST provide a project situation view that can be used
  to resume work after context loss, including active subtasks, active sessions,
  blockers, next actions, and governing artifacts.
- **FR-016**: Alfred MUST report missing, disabled, or unavailable package
  resources in a way that preserves existing project state and tells the
  operator what capability is unavailable.

### Constitution-Driven Requirements

- **CDR-001**: This feature MUST identify Manager Pi's package resources and
  whether they are declared by package manifest or conventional package
  directories during planning.
- **CDR-002**: This feature MUST define shared project, subtask, session,
  artifact, status, blocker, next-action, timestamp, audit, and conflict
  records before implementation.
- **CDR-003**: This feature MUST support Claude, Codex, and Pi-native sessions
  through documented platform-neutral behavior, with any platform-specific
  differences described as adapter behavior.
- **CDR-004**: This feature MUST define operator-visible confirmation, review,
  and recovery behavior for state changes, conflict decisions, stale session
  handling, and destructive actions.
- **CDR-005**: This feature MUST document filesystem, package-install, process,
  network, and secret-handling effects for every executable package capability
  during planning.

### Key Entities *(include if feature involves data)*

- **Project Record**: Represents a project managed by Alfred. Key information
  includes project identity, root location, active specs, subtasks, sessions, shared
  artifacts, current blockers, next actions, and last refresh time.
- **Subtask Record**: Represents a unit of work within a project. Key
  information includes title, status, priority, governing artifacts, allowed
  shared artifacts, active session, blockers, next action, audit history, and
  timestamps.
- **Agent Session Record**: Represents a Claude, Codex, or Pi-native work
  session. Key information includes session identity, agent platform, assigned
  subtask, status, start time, last update time, touched artifacts, handoff
  summary, and supersession state.
- **Shared Artifact Record**: Represents a project file or SPEC artifact used
  by subtasks or sessions. Key information includes path, artifact type,
  owning or linked subtasks, last known state, current authority, and conflict
  markers.
- **Spec Artifact Record**: Represents a Spec Kit artifact such as a feature
  spec, implementation plan, task list, checklist, research note, data model,
  quickstart, or contract. Key information includes feature association,
  artifact role, linked subtasks, freshness state, and review status.
- **Blocker Record**: Represents a condition preventing progress. Key
  information includes blocked subtask, description, owner, created time,
  resolution status, resolution time, and affected sessions.
- **Next Action Record**: Represents the next concrete action needed to move a
  project or subtask forward. Key information includes action text, owner or
  session, target artifact, due context when known, and completion state.
- **Conflict Record**: Represents competing state or artifact updates. Key
  information includes affected record, competing updates, involved sessions,
  detected time, operator decision, and resolution timestamp.
- **Audit Event**: Represents a state change. Key information includes actor,
  session if applicable, changed record, changed fields, previous value, new
  value, reason, and timestamp.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A human operator can install the Manager Pi package in a sample
  trusted project and view a complete project situation summary in under 3
  minutes.
- **SC-002**: In a sample project with at least 10 subtasks, 6 shared
  artifacts, and 3 active agent sessions, the operator can identify each
  subtask's status, blocker, next action, active session, and governing
  artifact without opening individual session transcripts.
- **SC-003**: When two sessions make conflicting updates to the same subtask or
  shared artifact reference, Alfred preserves both updates and presents an
  operator-resolvable conflict in 100% of tested conflict cases.
- **SC-004**: After a linked spec, plan, or task artifact changes, Alfred
  identifies affected subtasks and sessions in 95% or more of validation cases.
- **SC-005**: A human operator can resume an interrupted subtask from Alfred's
  recorded state and correctly identify the next action in at least 90% of
  representative handoff tests.
- **SC-006**: Secret-looking values proposed for shared state are blocked or
  flagged for operator review in 100% of validation cases.
- **SC-007**: At least 90% of evaluators can explain the current project
  situation from Alfred's summary without consulting external notes.

## Assumptions

- The first release focuses on project-local management for trusted
  repositories rather than remote multi-user synchronization.
- A single human operator is the final authority for conflict resolution in the
  initial workflow, even when multiple agent sessions are active.
- Claude, Codex, and Pi-native sessions can provide or be assigned a stable
  session identity for tracking.
- Spec Kit artifacts are the primary planning source for subtasks, but the
  operator may link additional project files as shared artifacts.
- Alfred records coordination metadata and artifact references; it does not
  replace the full contents of source files, specs, plans, or session
  transcripts.
- Existing project state must remain readable if optional package capabilities
  are unavailable.
