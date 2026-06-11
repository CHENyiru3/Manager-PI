# Contract: Alfred Extension Commands

## Common Request Fields

All mutating commands accept these fields:

- `actor`: `operator`, session ID, or package capability name.
- `reason`: optional short reason recorded in the audit log.
- `confirm`: boolean required for sensitive operations.

All commands that update an existing record accept:

- `expectedVersion`: current record version known by the caller.

## Common Response Fields

All commands return:

- `ok`: boolean.
- `message`: human-readable summary.
- `warnings`: list of non-fatal warnings.
- `stateVersion`: current state schema version.

Failure responses include:

- `errorCode`: stable string.
- `recoverable`: boolean.
- `recoveryHint`: human-readable next step.

## Command: alfred.project.init

Initialize Alfred state for the current project.

Request:

```json
{
  "projectName": "manager-pi",
  "rootPath": ".",
  "actor": "operator",
  "confirm": true
}
```

Success response:

```json
{
  "ok": true,
  "projectId": "project_local",
  "createdFiles": [".manager-pi/state.json", ".manager-pi/audit.jsonl"],
  "stateVersion": 1,
  "message": "Alfred initialized project state.",
  "warnings": []
}
```

Validation:

- Must not overwrite existing state unless `confirm` is true and an audit event
  is written.
- Must create an empty project record, no subtasks, no sessions, and no open
  conflicts.

## Command: alfred.project.status

Return the current project situation.

Request:

```json
{
  "includeArchived": false,
  "includeAuditTail": 10
}
```

Success response:

```json
{
  "ok": true,
  "project": {},
  "activeSubtasks": [],
  "activeSessions": [],
  "openBlockers": [],
  "openConflicts": [],
  "nextActions": [],
  "staleArtifacts": [],
  "stateVersion": 1,
  "message": "Project situation loaded.",
  "warnings": []
}
```

Validation:

- Must report missing or unreadable state without creating or modifying state.
- Must never include unredacted secret-looking values.

## Command: alfred.subtask.upsert

Create or update a subtask record.

Request:

```json
{
  "subtask": {
    "id": "subtask_spec_planning",
    "title": "Plan Manager Pi package",
    "status": "in-progress",
    "priority": "P1",
    "featureIds": ["001-manager-pi-package"],
    "governingArtifactIds": ["artifact_spec", "artifact_plan"]
  },
  "expectedVersion": 2,
  "actor": "operator",
  "reason": "Planning started"
}
```

Success response:

```json
{
  "ok": true,
  "subtaskId": "subtask_spec_planning",
  "version": 3,
  "auditEventId": "audit_001",
  "stateVersion": 1,
  "message": "Subtask saved.",
  "warnings": []
}
```

Validation:

- If `expectedVersion` does not match, create a conflict and return
  `errorCode: "VERSION_CONFLICT"`.
- `done` subtasks must have no open blockers or open conflicts.

## Command: alfred.session.register

Register a Claude, Codex, or Pi-native session against a subtask.

Request:

```json
{
  "session": {
    "id": "session_codex_20260611_001",
    "platform": "codex",
    "subtaskId": "subtask_spec_planning",
    "assignedScope": "Create implementation plan artifacts",
    "touchedArtifactIds": ["artifact_plan"],
    "capabilities": ["filesystem", "shell"]
  },
  "actor": "operator"
}
```

Success response:

```json
{
  "ok": true,
  "sessionId": "session_codex_20260611_001",
  "subtaskId": "subtask_spec_planning",
  "auditEventId": "audit_002",
  "stateVersion": 1,
  "message": "Session registered.",
  "warnings": []
}
```

Validation:

- `platform` must be `claude`, `codex`, or `pi-native`.
- A second active session on the same subtask requires operator confirmation or
  a parallel-safe subtask marker.

## Command: alfred.session.update

Update session status, handoff, touched artifacts, or supersession.

Request:

```json
{
  "sessionId": "session_codex_20260611_001",
  "status": "superseded",
  "handoffSummary": "Plan artifacts completed; ready for tasks.",
  "supersededBySessionId": "session_claude_20260611_002",
  "expectedVersion": 4,
  "actor": "operator",
  "confirm": true
}
```

Validation:

- `superseded` requires a replacement session or an operator reason.
- Supersession never deletes prior session history.

## Command: alfred.artifact.refresh

Refresh known shared and Spec Kit artifacts.

Request:

```json
{
  "paths": ["specs/001-manager-pi-package/spec.md"],
  "actor": "operator"
}
```

Success response includes changed, missing, and current artifact IDs.

Validation:

- Paths must stay inside project root unless the operator explicitly links an
  external reference.
- Changed governing artifacts mark affected sessions as needing context review.

## Command: alfred.conflict.resolve

Resolve or dismiss an open conflict.

Request:

```json
{
  "conflictId": "conflict_001",
  "decision": "merge",
  "operatorDecision": "Keep session A status and session B next action.",
  "actor": "operator",
  "confirm": true
}
```

Validation:

- Only the operator can resolve or dismiss conflicts in v1.
- Resolution writes an audit event and increments affected record versions.

## Command: alfred.audit.list

List recent audit events.

Request:

```json
{
  "recordType": "subtask",
  "recordId": "subtask_spec_planning",
  "limit": 20
}
```

Validation:

- Returned audit values must be redacted if they match secret-looking patterns.
- This command is read-only and does not write audit events.

## Sensitive Operation Rules

The following require `confirm: true`:

- Project state reinitialization.
- Conflict resolution or dismissal.
- Session supersession.
- Subtask archival.
- Any operation that overwrites shared specs, plans, tasks, or manager state.
- Any secret-looking value override.
