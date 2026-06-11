# Contract: Pi Package Manifest

## Purpose

Define the package metadata and Pi resource declarations required for the
Manager Pi package. Alfred is the user-facing manager agent; `manager-pi` is
the package and project descriptor.

## Required package.json Fields

```json
{
  "name": "manager-pi",
  "version": "0.1.0",
  "description": "Alfred, a project and subtask manager agent for Pi sessions.",
  "keywords": ["pi-package", "project-management", "agent-sessions", "spec-kit"],
  "type": "module",
  "pi": {
    "extensions": ["./extensions"],
    "skills": ["./skills"],
    "prompts": ["./prompts"]
  }
}
```

## Resource Contract

### extensions

Required:

- `extensions/alfred-manager.ts`

The extension resource exposes state-management commands documented in
[extension-commands.md](./extension-commands.md).

### skills

Required:

- `skills/alfred/SKILL.md`

The skill instructs agents to use Alfred state before starting work, after
subtask updates, and during handoff.

### prompts

Required:

- `prompts/alfred-status.md`
- `prompts/alfred-handoff.md`
- `prompts/alfred-resolve-conflict.md`

The prompts provide reusable operator-facing workflows for status summaries,
session handoffs, and conflict resolution.

### themes

No theme resources are part of v1.

## Dependency Contract

- Runtime dependencies required by Alfred state operations belong in
  `dependencies`.
- Pi core packages imported by extensions or skills must be listed in
  `peerDependencies` with `"*"` and not bundled.
- Development tools belong in `devDependencies`.
- Normal package operation must not require network access after install.

## Install Contract

Supported install modes:

- Local development: `pi install -l ./`
- Temporary run: `pi -e ./`
- Future distribution: npm or git source after package review

Project-local install writes package configuration through Pi project settings.
Alfred state remains under `.manager-pi/` in the managed project and is not
stored inside the installed package directory.

## Security Contract

The package must document that Pi package resources are executable and require
source review before installation. Alfred must report filesystem effects before
initializing `.manager-pi/` and before writing or rewriting shared state.
