import { describe, it, expect } from "vitest";
import { createClaudeAdapter } from "../../src/adapters/claude.js";
import { createCodexAdapter } from "../../src/adapters/codex.js";
import { createPiNativeAdapter } from "../../src/adapters/pi-native.js";

describe("adapter contracts", () => {
  describe("claude adapter", () => {
    const adapter = createClaudeAdapter();

    it("sets platform to claude", () => {
      const s = adapter.normalizeSession({});
      expect(s.platform).toBe("claude");
    });

    it("provides default capabilities", () => {
      const s = adapter.normalizeSession({});
      expect(s.capabilities).toContain("filesystem");
      expect(s.capabilities).toContain("shell");
      expect(s.capabilities).toContain("browser");
    });

    it("preserves caller-supplied capabilities", () => {
      const s = adapter.normalizeSession({ capabilities: ["filesystem"] });
      expect(s.capabilities).toEqual(["filesystem"]);
    });

    it("normalizes update actor", () => {
      const u = adapter.normalizeUpdate({});
      expect(u.actor).toBe("claude");
    });
  });

  describe("codex adapter", () => {
    const adapter = createCodexAdapter();

    it("sets platform to codex", () => {
      const s = adapter.normalizeSession({});
      expect(s.platform).toBe("codex");
    });

    it("provides default capabilities", () => {
      const s = adapter.normalizeSession({});
      expect(s.capabilities).toContain("filesystem");
      expect(s.capabilities).toContain("shell");
    });

    it("normalizes update actor", () => {
      const u = adapter.normalizeUpdate({});
      expect(u.actor).toBe("codex");
    });
  });

  describe("pi-native adapter", () => {
    const adapter = createPiNativeAdapter();

    it("sets platform to pi-native", () => {
      const s = adapter.normalizeSession({});
      expect(s.platform).toBe("pi-native");
    });

    it("provides default capabilities including network", () => {
      const s = adapter.normalizeSession({});
      expect(s.capabilities).toContain("filesystem");
      expect(s.capabilities).toContain("shell");
      expect(s.capabilities).toContain("browser");
      expect(s.capabilities).toContain("network");
    });

    it("normalizes update actor", () => {
      const u = adapter.normalizeUpdate({});
      expect(u.actor).toBe("pi-native");
    });
  });

  describe("cross-platform consistency", () => {
    it("all adapters produce sessions with a platform field", () => {
      const adapters = [createClaudeAdapter(), createCodexAdapter(), createPiNativeAdapter()];
      for (const a of adapters) {
        const s = a.normalizeSession({ id: "s1", subtaskId: "st1" });
        expect(s.platform).toBeDefined();
      }
    });

    it("all adapters produce valid update objects", () => {
      const adapters = [createClaudeAdapter(), createCodexAdapter(), createPiNativeAdapter()];
      for (const a of adapters) {
        const u = a.normalizeUpdate({ expectedVersion: 1 });
        expect(u.actor).toBeDefined();
      }
    });
  });
});
