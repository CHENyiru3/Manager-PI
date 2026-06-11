# Project Situation: {{projectName}}

## Project
- **ID**: {{projectId}}
- **Status**: {{projectStatus}}
- **Last Refresh**: {{lastRefreshAt}}

## Active Specs
{{#activeSpecs}}
- **{{featureId}}**: spec={{specStatus}}, plan={{planStatus}}, tasks={{tasksStatus}}
{{/activeSpecs}}
{{^activeSpecs}}
_No active specs registered._
{{/activeSpecs}}

## Subtasks
{{#subtasks}}
- **{{id}}** [{{status}}] {{title}} ({{priority}})
  - Active Session: {{#activeSessionId}}{{activeSessionId}} ({{platform}}){{/activeSessionId}}{{^activeSessionId}}_none_{{/activeSessionId}}
  - Blockers: {{#blockers}}{{description}}{{/blockers}}{{^blockers}}_none_{{/blockers}}
  - Next Action: {{#nextAction}}{{action}} → {{owner}}{{/nextAction}}{{^nextAction}}_none_{{/nextAction}}
{{/subtasks}}
{{^subtasks}}
_No subtasks registered._
{{/subtasks}}

## Active Sessions
{{#activeSessions}}
- **{{id}}** [{{platform}}] → subtask={{subtaskId}}, status={{status}}
{{/activeSessions}}
{{^activeSessions}}
_No active sessions._
{{/activeSessions}}

## Open Blockers
{{#openBlockers}}
- **{{id}}**: {{description}} (owner={{owner}})
{{/openBlockers}}
{{^openBlockers}}
_None._
{{/openBlockers}}

## Next Actions
{{#nextActions}}
- **{{id}}**: {{action}} → {{owner}}
{{/nextActions}}
{{^nextActions}}
_None._
{{/nextActions}}

## Stale Artifacts
{{#staleArtifacts}}
- **{{id}}** [{{kind}}]: {{path}} — {{freshness}}
{{/staleArtifacts}}
{{^staleArtifacts}}
_None._
{{/staleArtifacts}}

## Open Conflicts
{{#openConflicts}}
- **{{id}}**: {{recordType}}/{{recordId}} — sessions: {{involvedSessionIds}}
{{/openConflicts}}
{{^openConflicts}}
_None._
{{/openConflicts}}
