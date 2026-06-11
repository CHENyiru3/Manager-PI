import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname!, "..", "..");

describe("Pi package manifest", () => {
  it("has valid package.json", async () => {
    const pkg = await import("../../package.json", { with: { type: "json" } });
    expect(pkg.default.name).toBe("manager-pi");
    expect(pkg.default.version).toMatch(/^\d+\.\d+\.\d+/);
    expect(pkg.default.type).toBe("module");
  });

  it("declares pi-package keyword", async () => {
    const pkg = await import("../../package.json", { with: { type: "json" } });
    expect(pkg.default.keywords).toContain("pi-package");
  });

  it("declares pi.extensions resource", async () => {
    const pkg = await import("../../package.json", { with: { type: "json" } });
    expect(pkg.default.pi?.extensions).toBeDefined();
    expect(pkg.default.pi.extensions).toContain("./extensions");
  });

  it("declares pi.skills resource", async () => {
    const pkg = await import("../../package.json", { with: { type: "json" } });
    expect(pkg.default.pi?.skills).toBeDefined();
    expect(pkg.default.pi.skills).toContain("./skills");
  });

  it("declares pi.prompts resource", async () => {
    const pkg = await import("../../package.json", { with: { type: "json" } });
    expect(pkg.default.pi?.prompts).toBeDefined();
    expect(pkg.default.pi.prompts).toContain("./prompts");
  });

  it("does not declare a themes resource in v1", async () => {
    const pkg = await import("../../package.json", { with: { type: "json" } });
    expect(pkg.default.pi?.themes).toBeUndefined();
  });

  it("has bin entry pointing to CLI", async () => {
    const pkg = await import("../../package.json", { with: { type: "json" } });
    expect(pkg.default.bin?.alfred).toBe("./dist/cli/index.js");
  });
});

describe("Pi package resources", () => {
  it("has extension entry point", () => {
    expect(existsSync(resolve(ROOT, "extensions", "alfred-manager.ts"))).toBe(true);
  });

  it("has skill file", () => {
    expect(existsSync(resolve(ROOT, "skills", "alfred", "SKILL.md"))).toBe(true);
  });

  it("has all three prompt files", () => {
    expect(existsSync(resolve(ROOT, "prompts", "alfred-status.md"))).toBe(true);
    expect(existsSync(resolve(ROOT, "prompts", "alfred-handoff.md"))).toBe(true);
    expect(existsSync(resolve(ROOT, "prompts", "alfred-resolve-conflict.md"))).toBe(true);
  });

  it("has agent instruction files for all platforms", () => {
    expect(existsSync(resolve(ROOT, "agents", "alfred-claude.md"))).toBe(true);
    expect(existsSync(resolve(ROOT, "agents", "alfred-codex.md"))).toBe(true);
    expect(existsSync(resolve(ROOT, "agents", "alfred-pi.md"))).toBe(true);
  });

  it("has all required source directories", () => {
    for (const d of ["src/adapters", "src/commands", "src/schemas", "src/services"]) {
      expect(existsSync(resolve(ROOT, d))).toBe(true);
    }
  });
});
