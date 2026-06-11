#!/usr/bin/env node

import { parseArgs } from "node:util";
import { createAlfred } from "../index.js";

const HELP = `alfred — project and subtask manager for coordinating agent sessions.

Usage:
  alfred init [--name <name>] [--path <path>] [--confirm]
  alfred status [--all]
  alfred subtask <create|update> --title <title> --status <status> --priority <P1-P4>
  alfred session register --id <id> --platform <claude|codex|pi-native> --subtask <id> --scope <text>
  alfred session update --id <id> [--status <status>] [--handoff <text>]
  alfred artifact refresh --paths <paths>
  alfred conflict resolve --id <id> --decision <decision> --reason <text> --confirm
  alfred audit [--type <type>] [--id <id>] [--limit <n>]
  alfred --help
  alfred --version
`;

function s(v: string | boolean | undefined): string {
  return (v ?? "") as string;
}

function b(v: string | boolean | undefined): boolean {
  return v === true;
}

try {
  const { values, positionals } = parseArgs({
    options: {
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
      name: { type: "string" },
      path: { type: "string" },
      confirm: { type: "boolean" },
      title: { type: "string" },
      status: { type: "string" },
      priority: { type: "string" },
      platform: { type: "string" },
      subtask: { type: "string" },
      scope: { type: "string" },
      handoff: { type: "string" },
      paths: { type: "string" },
      decision: { type: "string" },
      reason: { type: "string" },
      type: { type: "string" },
      id: { type: "string" },
      limit: { type: "string" },
      all: { type: "boolean" },
    },
    strict: false,
    allowPositionals: true,
  });

  if (values.help) {
    console.log(HELP);
    process.exit(0);
  }

  if (values.version) {
    const pkg = await import("../../package.json", { with: { type: "json" } });
    console.log(`alfred v${pkg.default.version}`);
    process.exit(0);
  }

  const cwd = process.cwd();
  const { commands } = createAlfred(cwd);

  const [command, subcommand] = positionals;

  if (command === "init") {
    const result = await commands["alfred.project.init"]({
      projectName: s(values.name) || "unnamed-project",
      rootPath: s(values.path) || cwd,
      actor: "operator",
      confirm: b(values.confirm),
    });
    console.log(JSON.stringify(result, null, 2));
  } else if (command === "status") {
    const result = await commands["alfred.project.status"]({
      includeArchived: b(values.all),
      includeAuditTail: s(values.limit) ? parseInt(s(values.limit)) : 10,
    });
    console.log(JSON.stringify(result, null, 2));
  } else if (command === "subtask") {
    if (!values.title || !values.status) {
      console.error("Error: --title and --status are required for subtask operations.");
      process.exit(1);
    }
    const result = await commands["alfred.subtask.upsert"]({
      subtask: {
        title: s(values.title),
        status: s(values.status) as any,
        priority: (s(values.priority) || "P2") as any,
        description: undefined,
      },
      actor: "operator",
    });
    console.log(JSON.stringify(result, null, 2));
  } else if (command === "session") {
    if (subcommand === "register") {
      if (!values.id || !values.platform || !values.subtask || !values.scope) {
        console.error("Error: --id, --platform, --subtask, and --scope are required.");
        process.exit(1);
      }
      const result = await commands["alfred.session.register"]({
        session: {
          id: s(values.id),
          platform: s(values.platform) as any,
          subtaskId: s(values.subtask),
          assignedScope: s(values.scope),
        },
        actor: "operator",
      });
      console.log(JSON.stringify(result, null, 2));
    } else if (subcommand === "update") {
      if (!values.id) {
        console.error("Error: --id is required.");
        process.exit(1);
      }
      const result = await commands["alfred.session.update"]({
        sessionId: s(values.id),
        status: s(values.status) as any,
        handoffSummary: s(values.handoff) || undefined,
        actor: "operator",
        confirm: s(values.status) === "superseded" ? b(values.confirm) : undefined,
      });
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.error(`Unknown session subcommand: ${subcommand}`);
      process.exit(1);
    }
  } else if (command === "audit") {
    const result = await commands["alfred.audit.list"]({
      recordType: s(values.type) || undefined,
      recordId: s(values.id) || undefined,
      limit: s(values.limit) ? parseInt(s(values.limit)) : 20,
    });
    console.log(JSON.stringify(result, null, 2));
  } else if (command === "conflict") {
    if (subcommand === "resolve") {
      if (!values.id || !values.decision) {
        console.error("Error: --id, --decision, and --reason are required.");
        process.exit(1);
      }
      const result = await commands["alfred.conflict.resolve"]({
        conflictId: s(values.id),
        decision: s(values.decision) as any,
        operatorDecision: s(values.reason) || "No reason provided.",
        actor: "operator",
        confirm: b(values.confirm),
      });
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.error(`Unknown conflict subcommand: ${subcommand}`);
      process.exit(1);
    }
  } else if (command === "artifact") {
    if (subcommand === "refresh") {
      const paths = s(values.paths).split(",").map((p) => p.trim()).filter(Boolean);
      if (paths.length === 0) {
        console.error("Error: --paths is required (comma-separated list).");
        process.exit(1);
      }
      const result = await commands["alfred.artifact.refresh"]({
        paths,
        actor: "operator",
      });
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.error(`Unknown artifact subcommand: ${subcommand}`);
      process.exit(1);
    }
  } else {
    console.log(HELP);
    process.exit(0);
  }
} catch (err) {
  console.error(String(err));
  process.exit(1);
}
