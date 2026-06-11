import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname!, "..", "..");

function readMd(name: string): string {
  return readFileSync(resolve(ROOT, "agents", name), "utf-8");
}

describe("package loading", () => {
  it("exports public API from src/index.ts", async () => {
    const mod = await import("../../src/index.js");
    expect(mod.createAlfred).toBeDefined();
    expect(mod.createProjectCommands).toBeDefined();
    expect(mod.createSubtaskCommands).toBeDefined();
    expect(mod.createSessionCommands).toBeDefined();
    expect(mod.createArtifactCommands).toBeDefined();
    expect(mod.createConflictCommands).toBeDefined();
    expect(mod.createStateStore).toBeDefined();
    expect(mod.createAuditLog).toBeDefined();
    expect(mod.createSituationView).toBeDefined();
    expect(mod.scanValue).toBeDefined();
    expect(mod.redactSecrets).toBeDefined();
  });

  it("can load agent instruction files for all three platforms", () => {
    const claude = readMd("alfred-claude.md");
    expect(claude).toContain("alfred");
    expect(claude).toContain("claude");

    const codex = readMd("alfred-codex.md");
    expect(codex).toContain("alfred");
    expect(codex).toContain("codex");

    const pi = readMd("alfred-pi.md");
    expect(pi).toContain("alfred");
    expect(pi).toContain("pi-native");
  });
});
