/**
 * Alfred Manager Pi Extension
 *
 * Exposes Alfred project-coordination commands as Pi extension commands.
 * All state logic lives in src/ and is platform-agnostic.
 *
 * Note: This file is loaded at runtime by Pi via jiti, which provides
 * @earendil-works/pi-coding-agent as a virtual module. The tsconfig does
 * not include the extensions/ directory, so IDE diagnostics about missing
 * imports are expected and harmless.
 *
 * @package manager-pi
 */
import { createAlfred } from "../dist/index.js";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI): void {
  const projectRoot = process.cwd();
  const { commands } = createAlfred(projectRoot);

  type CommandKey = keyof typeof commands;

  const specs: { name: CommandKey; description: string }[] = [
    { name: "alfred.project.init", description: "Initialize a new Alfred project" },
    { name: "alfred.project.status", description: "Get full project situational snapshot" },
    { name: "alfred.subtask.upsert", description: "Create or update a subtask" },
    { name: "alfred.session.register", description: "Register a new agent session" },
    { name: "alfred.session.update", description: "Update session status or record handoff" },
    { name: "alfred.artifact.refresh", description: "Detect changed files and mark affected sessions stale" },
    { name: "alfred.conflict.resolve", description: "Resolve a version conflict" },
    { name: "alfred.audit.list", description: "Read the audit trail" },
  ];

  for (const { name, description } of specs) {
    const handler = commands[name];
    pi.registerCommand(name, {
      description,
      handler: async (args: string) => {
        const req = args ? JSON.parse(args) : {};
        const result = await handler(req as any);
        console.log(JSON.stringify(result));
      },
    });
  }
}
