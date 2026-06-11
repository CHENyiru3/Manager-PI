# Data Model: Manager Pi Package (Alfred)

## Model Overview

Alfred stores project-local coordination state as normalized records. The
current snapshot lives in `.manager-pi/state.json`; every accepted state change
also writes an `AuditEvent` to `.manager-pi/audit.jsonl`.

All durable records share these fields:

- `id`: stable string identifier, unique within the record collection.
- `createdAt`: ISO 8601 timestamp.
- `updatedAt`: ISO 8601 timestamp.
- `version`: positive integer incremented on each accepted mutation.

## Enumerations

### AgentPlatform

- `claude`
- `codex`
- `pi-native`

### RecordStatus

- `active`
- `blocked`
- `stale`
- `superseded`
- `archived`

### SubtaskStatus

- `todo`
- `in-progress`
- `blocked`
- `review`
- `done`
- `archived`

### ArtifactKind

- `spec`
- `plan`
- `tasks`
- `checklist`
- `research`
- `data-model`
- `quickstart`
- `contract`
- `source`
- `docs`
- `other`

### ConflictStatus

- `open`
- `resolved`
- `dismissed`

### NextActionStatus

- `open`
- `done`
- `cancelled`

## Entities

### ProjectRecord

Represents one managed project.

Fields:

- `id`: stable project identifier. Default derived from repository root hash.
- `name`: human-readable project name.
- `rootPath`: project root path as seen by the operator.
- `activeFeatureIds`: ordered list of feature identifiers.
- `subtaskIds`: ordered list of linked subtasks.
- `sessionIds`: ordered list of known sessions.
- `sharedArtifactIds`: ordered list of linked artifacts.
- `blockerIds`: ordered list of active and recently resolved blockers.
- `nextActionIds`: ordered list of open and recently completed next actions.
- `lastRefreshAt`: ISO timestamp for the last situation refresh.
- `status`: `active` or `archived`.

Relationships:

- One project has many subtasks, sessions, shared artifacts, blockers, next
  actions, conflicts, and audit events.

Validation:

- `rootPath` must refer to the managed project root.
- Referenced IDs must exist or be listed in a validation warning.

### FeatureRecord

Represents a Spec Kit feature directory.

Fields:

- `id`: feature identifier, usually the feature directory basename.
- `directory`: path to the feature directory relative to project root.
- `specArtifactId`: required when a spec exists.
- `planArtifactId`: optional until planning is complete.
- `tasksArtifactId`: optional until tasks are generated.
- `artifactIds`: all known Spec Kit artifacts for the feature.
- `status`: `active`, `stale`, or `archived`.

Relationships:

- One feature has many SpecArtifactRecords.
- One subtask can link to one or more features.

Validation:

- `directory` must remain inside `specs/`.
- A feature with linked subtasks must have a spec artifact.

### SubtaskRecord

Represents a unit of work that Alfred can coordinate.

Fields:

- `id`: stable subtask identifier.
- `projectId`: owning project.
- `title`: short human-readable task title.
- `description`: optional task context.
- `status`: `todo`, `in-progress`, `blocked`, `review`, `done`, or `archived`.
- `priority`: `P1`, `P2`, `P3`, or `P4`.
- `featureIds`: linked Spec Kit features.
- `governingArtifactIds`: specs, plans, task lists, or contracts that govern
  the subtask.
- `allowedArtifactIds`: shared artifacts the active session may touch.
- `activeSessionId`: current owning session, if any.
- `supersededSessionIds`: prior sessions retained for history.
- `blockerIds`: blockers affecting this subtask.
- `nextActionId`: current next action.
- `auditEventIds`: audit trail references.

Relationships:

- Many subtasks can reference the same shared artifact.
- A subtask has zero or one active session and many superseded sessions.

Validation:

- `done` subtasks must not have open blockers.
- `activeSessionId` must reference a non-archived AgentSessionRecord.
- `governingArtifactIds` must include at least one spec, plan, task list, or
  contract before implementation work begins.

### AgentSessionRecord

Represents one Claude, Codex, or Pi-native work session.

Fields:

- `id`: stable session identifier.
- `platform`: `claude`, `codex`, or `pi-native`.
- `projectId`: owning project.
- `subtaskId`: assigned subtask.
- `status`: `active`, `blocked`, `stale`, `superseded`, or `archived`.
- `assignedScope`: short statement of allowed work.
- `touchedArtifactIds`: shared artifacts touched or expected to be touched.
- `transcriptRef`: optional path, URL, or operator note pointing to transcript
  context.
- `handoffSummary`: optional latest handoff summary.
- `capabilities`: optional list such as `filesystem`, `shell`, `browser`, or
  `network`.
- `startedAt`: ISO timestamp.
- `lastSeenAt`: ISO timestamp.
- `supersededBySessionId`: replacement session, if any.

Relationships:

- One session belongs to one subtask.
- Many sessions can touch the same artifact over time.

Validation:

- Only one session may be active for a subtask unless the operator explicitly
  marks the subtask as parallel-safe.
- Superseded sessions must retain their touched artifacts and handoff summary.

### SharedArtifactRecord

Represents a file or external reference that Alfred tracks.

Fields:

- `id`: stable artifact identifier.
- `projectId`: owning project.
- `path`: project-relative path or external reference.
- `kind`: `ArtifactKind`.
- `ownerSubtaskId`: optional owning subtask.
- `linkedSubtaskIds`: subtasks that rely on this artifact.
- `lastKnownFingerprint`: content fingerprint or timestamp marker.
- `freshness`: `current`, `changed`, `missing`, or `unknown`.
- `authority`: `operator`, `spec`, `plan`, `task-list`, `session`, or
  `unknown`.
- `conflictIds`: open or recently resolved conflicts.

Relationships:

- Shared artifacts can be linked to subtasks, sessions, conflicts, and blockers.

Validation:

- Project-relative paths must stay inside the project root.
- Missing artifacts do not delete record history; they set `freshness` to
  `missing`.

### SpecArtifactRecord

Specialized record for Spec Kit artifacts.

Fields:

- `id`: stable artifact identifier.
- `featureId`: owning feature.
- `path`: project-relative artifact path.
- `kind`: one of `spec`, `plan`, `tasks`, `checklist`, `research`,
  `data-model`, `quickstart`, or `contract`.
- `reviewStatus`: `draft`, `current`, `stale`, or `needs-review`.
- `linkedSubtaskIds`: subtasks governed by this artifact.
- `lastKnownFingerprint`: content fingerprint or timestamp marker.

Relationships:

- One feature has at most one primary spec, one plan, and one task list.
- One feature may have multiple checklist and contract artifacts.

Validation:

- A task artifact must not be marked `current` if its linked plan artifact is
  `stale`.

### BlockerRecord

Represents a condition preventing progress.

Fields:

- `id`: stable blocker identifier.
- `projectId`: owning project.
- `subtaskId`: affected subtask.
- `description`: short blocker text.
- `owner`: operator, session ID, or external owner label.
- `status`: `open` or `resolved`.
- `createdAt`: ISO timestamp.
- `resolvedAt`: optional ISO timestamp.
- `affectedSessionIds`: sessions blocked by this condition.

Validation:

- Resolved blockers require `resolvedAt`.
- Open blockers keep linked subtasks in `blocked` or `in-progress` with warning.

### NextActionRecord

Represents the next concrete action for a project or subtask.

Fields:

- `id`: stable next-action identifier.
- `projectId`: owning project.
- `subtaskId`: optional affected subtask.
- `action`: concise action text.
- `owner`: operator, session ID, or external owner label.
- `targetArtifactId`: optional related artifact.
- `status`: `open`, `done`, or `cancelled`.
- `completedAt`: optional ISO timestamp.

Validation:

- Open subtasks should have one open next action.
- Done next actions require `completedAt`.

### ConflictRecord

Represents competing state or artifact updates.

Fields:

- `id`: stable conflict identifier.
- `projectId`: owning project.
- `recordType`: affected record type.
- `recordId`: affected record ID.
- `baseVersion`: version expected by the losing update.
- `storedVersion`: current stored version at conflict detection.
- `updates`: list of competing update summaries.
- `involvedSessionIds`: sessions involved in the conflict.
- `status`: `open`, `resolved`, or `dismissed`.
- `operatorDecision`: required when resolved or dismissed.
- `resolvedAt`: optional ISO timestamp.

Validation:

- Open conflicts block authoritative status changes for the affected record.
- Resolved conflicts require an operator decision and audit event.

### AuditEvent

Append-only record of a state change or rejected sensitive update.

Fields:

- `id`: stable event identifier.
- `projectId`: owning project.
- `actor`: `operator`, session ID, or package capability name.
- `sessionId`: optional session reference.
- `eventType`: `create`, `update`, `archive`, `supersede`, `conflict`,
  `resolve-conflict`, `secret-rejected`, or `confirmation`.
- `recordType`: affected record type.
- `recordId`: affected record ID.
- `changes`: list of changed fields with previous and next values, redacted
  where needed.
- `reason`: optional operator or session-provided reason.
- `createdAt`: ISO timestamp.

Validation:

- Audit events are append-only.
- Secret values must be redacted before audit persistence.

## State Transitions

### SubtaskRecord

```text
todo -> in-progress -> review -> done
todo -> blocked -> in-progress
in-progress -> blocked -> in-progress
in-progress -> archived
review -> in-progress
review -> done
```

Rules:

- `done` requires no open blockers and no open conflicts.
- `archived` requires operator confirmation.
- A subtask with changed governing artifacts is marked `in-progress` with a
  stale-session warning unless it is already `done`.

### AgentSessionRecord

```text
active -> blocked -> active
active -> stale -> active
active -> superseded
active -> archived
blocked -> superseded
stale -> superseded
```

Rules:

- `superseded` requires `supersededBySessionId` or an operator reason.
- `archived` preserves history and does not delete audit events.

### ConflictRecord

```text
open -> resolved
open -> dismissed
```

Rules:

- `resolved` requires an operator decision selecting, merging, or replacing the
  competing updates.
- `dismissed` requires an operator reason.

## State File Layout

The snapshot file contains:

- `schemaVersion`
- `project`
- `features`
- `subtasks`
- `sessions`
- `sharedArtifacts`
- `specArtifacts`
- `blockers`
- `nextActions`
- `conflicts`
- `metadata`

The audit log is not embedded in the snapshot. The snapshot may include recent
audit event IDs for navigation, but `.manager-pi/audit.jsonl` remains the
source of truth for history.
