# Alfred — Manager Pi

Alfred is a project and subtask manager for coordinating work across Claude,
Codex, and Pi-native agent sessions. It provides project-local situational
memory so you always know what's happening, who's working on what, and what to
do next — without reading scattered session transcripts.

## Install

```bash
git clone <this-repo>
cd manager-pi
npm install
npm test
```

## Usage

Alfred stores its state under `.manager-pi/` in your project root. The CLI is
the primary interface and works identically across all agent platforms.

```bash
# Initialize Alfred in your project
npx tsx src/cli/index.ts init --name "my-project" --confirm

# See the current project situation
npx tsx src/cli/index.ts status

# Create a subtask
npx tsx src/cli/index.ts subtask create --title "Implement auth" --status todo --priority P1

# Register an agent session
npx tsx src/cli/index.ts session register \
  --id session_claude_001 \
  --platform claude \
  --subtask <subtask-id> \
  --scope "Implement OAuth flow"

# Update session (e.g., handoff)
npx tsx src/cli/index.ts session update \
  --id session_claude_001 \
  --handoff "PR opened, ready for review"

# Refresh artifacts
npx tsx src/cli/index.ts artifact refresh --paths "spec.md,plan.md"

# List audit events
npx tsx src/cli/index.ts audit --limit 20
```

## Agent Instructions

Agent-specific usage guides are in `agents/`:
- `alfred-claude.md` — instructions for Claude sessions
- `alfred-codex.md` — instructions for Codex sessions
- `alfred-pi.md` — instructions for Pi-native sessions

## Project Structure

```
src/
  cli/          CLI entry point (alfred command)
  adapters/     Platform adapters (claude, codex, pi-native)
  commands/     Command handlers (projects, subtasks, sessions, artifacts, conflicts)
  schemas/      TypeScript types for state and command contracts
  services/     Core services (state-store, audit-log, secret-scan, situation-view)
agents/          Agent instruction markdown files
tests/           Unit, contract, and integration tests
```

## Storage

State files live under `.manager-pi/` in the managed project:
- `state.json` — current normalized snapshot
- `audit.jsonl` — append-only audit trail
- `conflicts/` — unresolved conflict snapshots

## Safety

- No network access required for normal operations
- Secret-looking values are blocked from being stored in shared state
- Destructive operations require explicit operator confirmation
- State files are human-readable JSON for easy recovery

## License

MIT
