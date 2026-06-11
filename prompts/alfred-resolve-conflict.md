# Conflict Resolution: {{conflictId}}

## Affected Record
- **Type**: {{recordType}}
- **ID**: {{recordId}}
- **Base Version**: {{baseVersion}}
- **Stored Version**: {{storedVersion}}

## Competing Updates
{{#updates}}
### Update from {{actor}} (session={{sessionId}})
- Expected version: {{expectedVersion}}
- Changes:
{{#changes}}
  - `{{field}}`: {{previousValue}} → {{nextValue}}
{{/changes}}
{{/updates}}

## Involved Sessions
{{#involvedSessionIds}}
- {{.}}
{{/involvedSessionIds}}

## Decision Options
| Decision | Effect |
|----------|--------|
| `accept-a` | Keep first update, discard second |
| `accept-b` | Keep second update, discard first |
| `merge` | Combine non-conflicting fields |
| `replace` | Provide new values |
| `dismiss` | Acknowledge, take no action |

## Required
- `confirm: true`
- `operatorDecision`: human-readable explanation
