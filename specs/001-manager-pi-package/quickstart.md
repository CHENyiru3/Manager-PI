# Quickstart: Manager Pi Package (Alfred)

## Prerequisites

- Pi installed and available as `pi`.
- Node.js 20 LTS and npm available for package development.
- A trusted project directory where Alfred may create `.manager-pi/`.
- Source reviewed before installation because Pi package resources can execute
  code and instruct agents.

## 1. Install the package locally

From the package root:

```bash
pi install -l ./
```

Expected result:

- Pi project settings include the local package.
- Package resources are available: Alfred extension, Alfred skill, and Alfred
  prompts.
- No `.manager-pi/` state directory is created until initialization.

Temporary development run:

```bash
pi -e ./
```

## 2. Initialize Alfred in a project

In the trusted project:

```text
Ask Alfred to initialize project state for this repository.
```

Expected result:

- `.manager-pi/state.json` exists.
- `.manager-pi/audit.jsonl` exists.
- The project situation reports no subtasks, sessions, blockers, or conflicts.
- The first audit event records project initialization.

## 3. Inspect the current project situation

```text
Ask Alfred for the project situation.
```

Expected result:

- Alfred lists active Spec Kit artifacts.
- Alfred lists subtasks, sessions, blockers, next actions, stale artifacts, and
  open conflicts.
- If no records exist, Alfred clearly reports empty state instead of guessing.

## 4. Register a subtask and session

```text
Ask Alfred to create a P1 subtask for planning the Manager Pi package, governed
by specs/001-manager-pi-package/spec.md and specs/001-manager-pi-package/plan.md.
Then register the current Codex session against that subtask.
```

Expected result:

- The subtask has status `in-progress`.
- The session has platform `codex`, an assigned scope, touched artifacts, and
  timestamps.
- The subtask references the active session.
- Audit events record both changes.

## 5. Refresh Spec Kit artifacts

```text
Ask Alfred to refresh Spec Kit artifacts for specs/001-manager-pi-package/.
```

Expected result:

- Spec, plan, research, data model, quickstart, and contract artifacts are
  tracked.
- Changed artifacts mark affected sessions as needing context review.
- Missing artifacts are reported without deleting prior records.

## 6. Validate conflict handling

Create two updates against the same subtask using the same old version.

Expected result:

- The first update succeeds and increments the subtask version.
- The second update creates an open conflict instead of overwriting state.
- The project situation shows the open conflict.
- Alfred requires an operator decision before resolving the conflict.

## 7. Validate secret handling

Attempt to store a next action or blocker containing a secret-looking value.

Expected result:

- Alfred blocks or flags the update.
- The audit log records a redacted `secret-rejected` event.
- The unredacted sensitive value is not stored in `.manager-pi/state.json` or
  `.manager-pi/audit.jsonl`.

## 8. Validate package manifest

Check `package.json` before release.

Expected result:

- `keywords` includes `pi-package`.
- `pi.extensions` includes `./extensions`.
- `pi.skills` includes `./skills`.
- `pi.prompts` includes `./prompts`.
- No `themes` entry exists unless a real theme resource is added.
- Pi core packages imported by package resources are declared as
  `peerDependencies`.

## Release Readiness

The package is ready for task implementation validation when:

- A human can install it locally and initialize Alfred in under 3 minutes.
- Alfred can show a project situation without reading session transcripts.
- Claude, Codex, and Pi-native session records use the same schema.
- Conflict creation and operator resolution are demonstrated.
- Secret-looking values are blocked or flagged before persistence.
- All package resources declared in `package.json` exist and load.
