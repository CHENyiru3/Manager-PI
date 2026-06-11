# Session Handoff: {{sessionId}}

## Current Session
- **Platform**: {{platform}}
- **Subtask**: {{subtaskId}} — {{subtaskTitle}}
- **Status**: {{sessionStatus}} → {{newStatus}}
- **Scope**: {{assignedScope}}

## Touched Artifacts
{{#touchedArtifacts}}
- **{{id}}** [{{kind}}]: {{path}}
{{/touchedArtifacts}}
{{^touchedArtifacts}}
_None._
{{/touchedArtifacts}}

## Handoff Summary
{{handoffSummary}}

## Replacement
{{#supersededBySessionId}}
→ **{{supersededBySessionId}}** ({{supersededByPlatform}})
{{/supersededBySessionId}}
{{^supersededBySessionId}}
_No replacement session. Subtask is unowned until re-registered._
{{/supersededBySessionId}}

## Requirements
- Set `confirm: true` to complete the handoff.
- Provide a `handoffSummary` so the next session knows what was done.
