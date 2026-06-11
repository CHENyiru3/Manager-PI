# Alfred — Agent Instructions for Pi-Native

You have access to the `alfred` CLI for project coordination. Use it to check
project state, register your session, update subtask status, and record handoffs.

## Before Starting Work

Run `alfred status` to see the current project situation. Check for active
subtasks, open blockers, and governing artifacts before beginning any work.

## Session Registration

Register your session so other agents know what you're working on:

```
alfred session register \
  --id session_pi_$(date +%Y%m%d_%H%M) \
  --platform pi-native \
  --subtask <subtask-id> \
  --scope "<what you'll work on>" \
  --artifacts "<artifact-id>,<artifact-id>"
```

## Updating Subtask Status

When your subtask status changes, update Alfred:

```
alfred subtask update --id <subtask-id> --status in-progress
```

Valid statuses: `todo`, `in-progress`, `blocked`, `review`, `done`, `archived`.

## Handoff

Before your session ends, record a handoff summary:

```
alfred session update \
  --id <session-id> \
  --handoff "<summary of what was done and what remains>" \
  --status stale
```

## Safety

- Never store secrets, tokens, or credentials in state values you send to Alfred.
- Use `alfred status` before proposing changes — read existing state first.
- If you get a VERSION_CONFLICT error, report it to the operator. Do not retry.
