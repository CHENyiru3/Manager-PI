# Alfred — Manager Pi

Alfred is a **project situational memory** tool. It tracks **who is working on what**
across multiple AI agent sessions (Claude, Codex, Pi-native) so you can pick up
where you left off without reading old transcripts. All state lives in
`.manager-pi/` inside your project.

---

## What Alfred Does

```
┌─────────────────────────────────────────────────────────┐
│  1. Check status   →  alfred status                      │
│  2. Create subtask →  alfred subtask create ...           │
│  3. Register session → alfred session register ...        │
│  4. Do work (Claude / Codex / Pi)                         │
│  5. Update status  →  alfred subtask update ...           │
│  6. Handoff        →  alfred session update --handoff ... │
│  7. Resolve conflicts (if any)                            │
└─────────────────────────────────────────────────────────┘
```

---

## Install & Build

```bash
cd manager-pi
npm install
npm run build          # compiles TypeScript → dist/
npm test               # verify everything passes
```

### Install into Pi

```bash
pi install /path/to/manager-pi
```

This loads the `alfred-manager` extension, `alfred` skill, and prompt templates
into pi. The 8 alfred commands become callable tools inside pi sessions.

After installing, **restart pi** so the extension loads.

---

## Initialize Alfred in a Project

```bash
npx tsx src/cli/index.ts init --name "my-project" --confirm
```

This creates `.manager-pi/state.json` and `.manager-pi/audit.jsonl`.

---

## Commands Reference

### `alfred.project.init` — Bootstrap a project

| Param | Type | Required | Description |
|---|---|---|---|
| `projectName` | string | Yes | Human-readable project name |
| `rootPath` | string | Yes | Absolute path to project root |
| `actor` | string | Yes | Who is initiating |
| `confirm` | boolean | **Yes** | Safety gate — must be `true` |

**Returns:** `projectId` and list of created files.

**Use once per project.** Subsequent calls without `confirm` are rejected.

---

### `alfred.project.status` — Full situational snapshot

| Param | Type | Required | Description |
|---|---|---|---|
| `includeArchived` | boolean | No | Include archived items |
| `includeAuditTail` | number | No | Recent audit events to return (default 10) |

**Returns:**

| Field | What you see |
|---|---|
| `project` | Project metadata, status, active features |
| `activeSubtasks` | All subtasks with status, priority, assignee, blockers |
| `activeSessions` | Which agents are working on what |
| `openBlockers` | Blocking issues and owners |
| `openConflicts` | Version conflicts needing resolution |
| `nextActions` | What to do next and who should do it |
| `staleArtifacts` | Files that changed since last refresh |

**Always run this before starting work.**

---

### `alfred.subtask.upsert` — Create or update a subtask

Subtask fields:

| Param | Type | Required | Description |
|---|---|---|---|
| `id` | string | For updates | Existing subtask ID |
| `title` | string | Yes | What needs to be done |
| `status` | `todo` / `in-progress` / `blocked` / `review` / `done` / `archived` | Yes | Current state |
| `priority` | `P1` / `P2` / `P3` / `P4` | No | Defaults to `P2` |
| `description` | string | No | Details |
| `featureIds` | string[] | No | Link to spec features |
| `governingArtifactIds` | string[] | No | Governing artifacts |
| `activeSessionId` | string | No | Currently assigned session |

Global params: `actor` (required), `expectedVersion` (optimistic concurrency),
`confirm` (required for archive).

**Status transitions (enforced):**

```
todo ──────→ in-progress ──→ review ──→ done
  │              │               │          │
  └──→ blocked  └──→ blocked    └──→ ...   └──→ archived
```

---

### `alfred.session.register` — Announce "I'm working on this"

Session fields:

| Param | Type | Required | Description |
|---|---|---|---|
| `id` | string | Yes | Unique session ID |
| `platform` | `claude` / `codex` / `pi-native` | Yes | Agent platform |
| `subtaskId` | string | Yes | Which subtask |
| `assignedScope` | string | Yes | What will be worked on |
| `touchedArtifactIds` | string[] | No | Artifacts this session modifies |
| `capabilities` | string[] | No | Agent capabilities |
| `transcriptRef` | string | No | Link to transcript |

---

### `alfred.session.update` — Update status or record handoff

| Param | Type | Required | Description |
|---|---|---|---|
| `sessionId` | string | Yes | Which session |
| `status` | `active` / `blocked` / `stale` / `superseded` / `archived` | No | New state |
| `handoffSummary` | string | No | What was done, what remains |
| `touchedArtifactIds` | string[] | No | Updated artifact list |
| `supersededBySessionId` | string | No | Replacement session |
| `actor` | string | Yes | Who is updating |
| `confirm` | boolean | For supersession | Required |

**Session transitions:**

```
active → blocked / stale / superseded / archived
blocked → active / superseded / archived
stale → active / superseded / archived
superseded → (terminal)
archived → (terminal)
```

---

### `alfred.artifact.refresh` — Detect changed files

| Param | Type | Required | Description |
|---|---|---|---|
| `paths` | string[] | Yes | File paths to fingerprint |
| `actor` | string | Yes | Who triggered |

**Returns:** `changed`, `missing`, `current` file lists, and `affectedSessions`
(sessions touching changed files are marked stale).

---

### `alfred.conflict.resolve` — Resolve version conflicts

| Param | Type | Required | Description |
|---|---|---|---|
| `conflictId` | string | Yes | Which conflict |
| `decision` | `accept-a` / `accept-b` / `merge` / `replace` / `dismiss` | Yes | How to resolve |
| `operatorDecision` | string | Yes | Human-readable explanation |
| `actor` | string | Yes | Who is resolving |
| `confirm` | boolean | **Yes** | Safety gate |

**Decision options:**

| Decision | Effect |
|---|---|
| `accept-a` | Keep first update, discard second |
| `accept-b` | Keep second update, discard first |
| `merge` | Combine non-conflicting fields |
| `replace` | Provide completely new values |
| `dismiss` | Acknowledge, take no action |

---

### `alfred.audit.list` — Read the audit trail

| Param | Type | Required | Description |
|---|---|---|---|
| `recordType` | string | No | Filter by type (`subtask`, `session`, etc.) |
| `recordId` | string | No | Filter by specific record |
| `limit` | number | No | Max events (default 20) |

Each event: `id`, `eventType`, `recordType`/`recordId`, `actor`/`sessionId`,
`changes` array (`{field, previousValue, nextValue}`), `createdAt`.

---

## How Commands Fit Together

### Multi-Agent Workflow Example

```
SESSION 1 (Claude, Monday)
────────────────────────────
alfred.project.status          ← See what needs doing
alfred.subtask.upsert          ← Create "Implement OAuth" [P1, todo]
alfred.session.register        ← "I'm working on OAuth"
  ... works ...
alfred.session.update          ← Handoff: "PR #42 open, tests passing"

SESSION 2 (Pi, Tuesday)
────────────────────────────
alfred.project.status          ← Sees OAuth subtask, reads Claude's handoff
alfred.session.register        ← "I'm picking up OAuth"
alfred.subtask.upsert          ← status → in-progress
  ... works ...
alfred.artifact.refresh        ← spec.md changed → marks old session stale
alfred.subtask.upsert          ← status → review
alfred.session.update          ← Handoff: "Google provider integrated"
```

If both agents try to update the same record simultaneously, a **conflict** is
created automatically — resolved with `alfred.conflict.resolve`.

---

## Using with Pi

Once installed into pi, the extension registers 8 commands as pi tools and the
`alfred` skill teaches pi when to use them. Pi will automatically:

- Run **status** before starting work
- **Register** its session when working on a subtask
- **Update** subtask status as it progresses
- Record a **handoff** before the session ends

Just talk naturally: *"Initialize Alfred for this project"*, *"Create a subtask
for adding authentication"*, *"What's the current project status?"*

---

## Storage

Everything lives in `.manager-pi/` at the project root:

| File | Purpose |
|---|---|
| `state.json` | Current snapshot of all records |
| `audit.jsonl` | Append-only audit log of every change |
| `conflicts/` | Unresolved conflict snapshots |

All files are human-readable JSON.

---

## Safety

- **Confirmation gates:** Init, conflict resolution, supersession, and archival require `confirm: true`
- **Secret scanning:** Values resembling tokens/passwords/keys are rejected before storage
- **Optimistic concurrency:** Every record is versioned — mismatched `expectedVersion` creates a conflict instead of silent overwrite
- **Path sandboxing:** All paths validated to stay within project root
- No network access required for normal operations

---

## Project Structure

```
src/
  cli/          CLI entry point (alfred command)
  adapters/     Platform adapters (claude, codex, pi-native)
  commands/     Command handlers (projects, subtasks, sessions, artifacts, conflicts)
  schemas/      TypeScript types for state and command contracts
  services/     Core services (state-store, audit-log, secret-scan, situation-view)
agents/          Agent instruction markdown files
extensions/      Pi extension (alfred-manager.ts)
skills/          Pi skill (alfred/)
prompts/         Pi prompt templates
tests/           Unit, contract, and integration tests
```

## License

MIT
