import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname!, "..", "..");

describe("package structure", () => {
  it("has valid package.json", async () => {
    const pkg = await import("../../package.json", { with: { type: "json" } });
    expect(pkg.default.name).toBe("manager-pi");
    expect(pkg.default.version).toMatch(/^\d+\.\d+\.\d+/);
    expect(pkg.default.type).toBe("module");
  });

  it("has bin entry pointing to CLI", async () => {
    const pkg = await import("../../package.json", { with: { type: "json" } });
    expect(pkg.default.bin?.alfred).toBe("./dist/cli/index.js");
  });

  it("has CLI entry point", () => {
    expect(existsSync(resolve(ROOT, "src/cli/index.ts"))).toBe(true);
  });

  it("has source entry point", () => {
    expect(existsSync(resolve(ROOT, "src/index.ts"))).toBe(true);
  });

  it("has agent instruction files for all three platforms", () => {
    expect(existsSync(resolve(ROOT, "agents/alfred-claude.md"))).toBe(true);
    expect(existsSync(resolve(ROOT, "agents/alfred-codex.md"))).toBe(true);
    expect(existsSync(resolve(ROOT, "agents/alfred-pi.md"))).toBe(true);
  });

  it("has required source directories", () => {
    expect(existsSync(resolve(ROOT, "src/adapters"))).toBe(true);
    expect(existsSync(resolve(ROOT, "src/commands"))).toBe(true);
    expect(existsSync(resolve(ROOT, "src/schemas"))).toBe(true);
    expect(existsSync(resolve(ROOT, "src/services"))).toBe(true);
  });

  it("has required test directories", () => {
    expect(existsSync(resolve(ROOT, "tests/unit"))).toBe(true);
    expect(existsSync(resolve(ROOT, "tests/contract"))).toBe(true);
    expect(existsSync(resolve(ROOT, "tests/integration"))).toBe(true);
  });

  it("has no .manager-pi before initialization", () => {
    expect(existsSync(resolve(ROOT, ".manager-pi"))).toBe(false);
  });
});
