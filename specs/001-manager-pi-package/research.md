# Research: Manager Pi Package (Alfred)

## Decision: Use a manifest-declared Pi package

Manager Pi will use `package.json` with a `pi` manifest declaring
`extensions`, `skills`, and `prompts`.

**Rationale**: Pi supports both manifest-declared resources and conventional
directories, but a manifest is easier to audit and aligns with the constitution
requirement that package resources are explicit. The current Pi package docs
state that packages can declare resources under the `pi` key and that
discoverable packages should include the `pi-package` keyword.

**Alternatives considered**:

- Conventional directories only: simpler at first, but less explicit for review.
- Single extension file package: too narrow because Alfred needs skills and
  reusable prompt templates, not just executable commands.

## Decision: TypeScript on Node.js 20 LTS

The implementation will use TypeScript for package code and Node.js 20 LTS as
the runtime baseline.

**Rationale**: Pi package resources include JavaScript and TypeScript extension
files, and package installation from npm or git runs npm dependency
installation when `package.json` exists. TypeScript gives the state schema and
command contracts compile-time protection without requiring a separate runtime
service.

**Alternatives considered**:

- Plain JavaScript: lower setup cost, but weaker schema and adapter contracts.
- Python CLI wrapped by Pi: adds cross-runtime packaging complexity and does not
  fit Pi extension conventions as directly.

## Decision: Project-local JSON state plus JSONL audit log

Alfred will store normalized state in `.manager-pi/state.json`, append audit
events to `.manager-pi/audit.jsonl`, and write unresolved conflict snapshots
under `.manager-pi/conflicts/`.

**Rationale**: v1 is project-local and single-operator. Human-readable files
make recovery and review straightforward, while an append-only audit log
preserves state history even if the current state is compacted.

**Alternatives considered**:

- SQLite: stronger transactional model, but heavier for a v1 package and less
  transparent during manual recovery.
- One JSON file only: easy to implement, but weak for auditability and recovery.
- Remote database: outside v1 scope and conflicts with offline-first operation.

## Decision: Optimistic concurrency with explicit conflict records

Every mutable record will carry a numeric `version`. Updates include the
expected current version. If the stored version differs, Alfred records a
conflict instead of overwriting either update.

**Rationale**: Multiple agent sessions may touch the same subtask or shared
artifact. Version checks are simple to test and keep conflict resolution under
human control, matching the constitution.

**Alternatives considered**:

- File locks only: useful as a low-level write guard, but does not explain
  semantic conflicts to the operator.
- Last-write-wins: unacceptable because it can silently discard session work.
- Per-session state only: avoids write conflicts but fails the shared memory
  requirement.

## Decision: One platform-neutral session model

Claude, Codex, and Pi-native sessions will share one `AgentSession` schema with
`platform` as a constrained value and adapter-specific details stored as
metadata.

**Rationale**: The product exists to coordinate work across agents. One model
keeps subtasks, conflicts, blockers, and next actions portable across sessions.
Platform-specific behavior can still be tested through adapter contracts.

**Alternatives considered**:

- Separate records per agent type: creates schema drift and makes cross-agent
  handoff harder.
- Free-form platform strings: easier initially, but weaker for validation and
  reporting.

## Decision: Explicit operator confirmations for sensitive actions

Commands that overwrite manager state, resolve conflicts, supersede sessions,
archive subtasks, or touch shared Spec Kit artifacts will require an explicit
confirmation field.

**Rationale**: Alfred is a coordination agent, not an autonomous project owner.
The spec and constitution both make the human operator the final authority.

**Alternatives considered**:

- Confirmation only for destructive filesystem operations: too narrow because
  resolving a conflict or superseding a session can also change project truth.
- Always require confirmation for every update: too noisy and reduces task
  throughput.

## Decision: Secret-looking state values are blocked or flagged

Alfred will scan proposed state updates for common secret patterns and sensitive
field names before writing shared state. The default behavior is to reject the
write unless the operator explicitly supplies a redacted value or confirms a
safe override.

**Rationale**: Shared manager state is likely to be read by many agent sessions.
Preventing secret persistence is cheaper and safer than later cleanup.

**Alternatives considered**:

- Log warning only: does not satisfy the spec's 100% blocked-or-flagged success
  criterion.
- No scanning in v1: violates the security principle.

## Decision: No remote sync or multi-human permissions in v1

The first release targets one trusted local project and one human operator.

**Rationale**: The MVP value is local situational awareness and cross-session
coordination. Remote sync and permissions would materially expand architecture,
security, and test scope.

**Alternatives considered**:

- Remote-first state service: too much infrastructure for the first package.
- Multi-human roles: important later, but not required by the current spec.
