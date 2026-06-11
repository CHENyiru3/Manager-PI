import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createAlfred } from "../../src/index.js";

describe("extension commands", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = mkdtempSync(join(tmpdir(), "alfred-cmd-"));
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  describe("alfred.project.init", () => {
    it("rejects init without confirmation", async () => {
      const { commands } = createAlfred(tmpDir);
      const result = await commands["alfred.project.init"]({
        projectName: "test-project",
        rootPath: tmpDir,
        actor: "operator",
        confirm: false,
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errorCode).toBe("CONFIRM_REQUIRED");
      }
    });

    it("initializes project state when confirmed", async () => {
      const { commands } = createAlfred(tmpDir);
      const result = await commands["alfred.project.init"]({
        projectName: "test-project",
        rootPath: tmpDir,
        actor: "operator",
        confirm: true,
      });

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.projectId).toBeTruthy();
        expect(result.createdFiles).toHaveLength(2);
        expect(result.message).toContain("initialized");
      }
    });

    it("rejects project names that look like secrets", async () => {
      const { commands } = createAlfred(tmpDir);
      const result = await commands["alfred.project.init"]({
        projectName: "AKIAIOSFODNN7EXAMPLE",
        rootPath: tmpDir,
        actor: "operator",
        confirm: true,
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errorCode).toBe("SECRET_REJECTED");
      }
    });
  });

  describe("alfred.project.status", () => {
    it("returns empty state when not initialized", async () => {
      const { commands } = createAlfred(tmpDir);
      const result = await commands["alfred.project.status"]({});

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.project).toBeNull();
        expect(result.activeSubtasks).toHaveLength(0);
        expect(result.warnings).toContain("No Alfred state found.");
      }
    });

    it("shows project after initialization", async () => {
      const { commands } = createAlfred(tmpDir);
      await commands["alfred.project.init"]({
        projectName: "my-project",
        rootPath: tmpDir,
        actor: "operator",
        confirm: true,
      });

      const result = await commands["alfred.project.status"]({});
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.project).not.toBeNull();
        expect(result.activeSubtasks).toHaveLength(0);
        expect(result.activeSessions).toHaveLength(0);
        expect(result.openBlockers).toHaveLength(0);
        expect(result.openConflicts).toHaveLength(0);
        expect(result.nextActions).toHaveLength(0);
        expect(result.staleArtifacts).toHaveLength(0);
      }
    });
  });

  describe("alfred.subtask.upsert", () => {
    it("creates a new subtask", async () => {
      const { commands } = createAlfred(tmpDir);
      await commands["alfred.project.init"]({
        projectName: "test",
        rootPath: tmpDir,
        actor: "operator",
        confirm: true,
      });

      const result = await commands["alfred.subtask.upsert"]({
        subtask: {
          title: "Test Subtask",
          status: "todo",
          priority: "P1",
        },
        actor: "operator",
      });

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.subtaskId).toMatch(/^subtask_/);
        expect(result.version).toBe(1);
      }
    });

    it("rejects secret-looking subtask data", async () => {
      const { commands } = createAlfred(tmpDir);
      await commands["alfred.project.init"]({
        projectName: "test",
        rootPath: tmpDir,
        actor: "operator",
        confirm: true,
      });

      const result = await commands["alfred.subtask.upsert"]({
        subtask: {
          title: "task with secret",
          status: "todo",
          priority: "P1",
          description: "secret=AKIAIOSFODNN7EXAMPLE",
        },
        actor: "operator",
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errorCode).toBe("SECRET_REJECTED");
      }
    });
  });

  describe("alfred.session.register", () => {
    it("registers a session for a subtask", async () => {
      const { commands } = createAlfred(tmpDir);
      await commands["alfred.project.init"]({
        projectName: "test",
        rootPath: tmpDir,
        actor: "operator",
        confirm: true,
      });

      const subtask = await commands["alfred.subtask.upsert"]({
        subtask: { title: "ST", status: "todo", priority: "P1" },
        actor: "operator",
      });
      if (!subtask.ok) throw new Error("Expected subtask to be created");

      const result = await commands["alfred.session.register"]({
        session: {
          id: "session_claude_001",
          platform: "claude",
          subtaskId: subtask.subtaskId,
          assignedScope: "Test scope",
        },
        actor: "operator",
      });

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.sessionId).toBe("session_claude_001");
      }
    });

    it("rejects invalid platforms", async () => {
      const { commands } = createAlfred(tmpDir);
      await commands["alfred.project.init"]({
        projectName: "test",
        rootPath: tmpDir,
        actor: "operator",
        confirm: true,
      });

      const result = await commands["alfred.session.register"]({
        session: {
          id: "s1",
          platform: "invalid" as any,
          subtaskId: "st1",
          assignedScope: "scope",
        },
        actor: "operator",
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errorCode).toBe("INVALID_PLATFORM");
      }
    });
  });
});
