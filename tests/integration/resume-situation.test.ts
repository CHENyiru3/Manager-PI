import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createAlfred } from "../../src/index.js";

describe("resume-situation", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = mkdtempSync(join(tmpdir(), "alfred-resume-"));
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it("initializes and shows empty project situation", async () => {
    const { commands } = createAlfred(tmpDir);

    const init = await commands["alfred.project.init"]({
      projectName: "sample-project",
      rootPath: tmpDir,
      actor: "operator",
      confirm: true,
    });
    expect(init.ok).toBe(true);

    const status = await commands["alfred.project.status"]({});
    expect(status.ok).toBe(true);
    if (status.ok) {
      expect(status.project).not.toBeNull();
      expect(status.message).toContain("0 active subtask");
    }
  });

  it("shows subtask and session after registration", async () => {
    const { commands } = createAlfred(tmpDir);

    await commands["alfred.project.init"]({
      projectName: "test",
      rootPath: tmpDir,
      actor: "operator",
      confirm: true,
    });

    const st = await commands["alfred.subtask.upsert"]({
      subtask: { title: "Implement feature", status: "in-progress", priority: "P1" },
      actor: "operator",
    });
    if (!st.ok) throw new Error("Expected subtask creation");

    await commands["alfred.session.register"]({
      session: {
        id: "session_claude_001",
        platform: "claude",
        subtaskId: st.subtaskId,
        assignedScope: "Implementation",
      },
      actor: "operator",
    });

    const status = await commands["alfred.project.status"]({});
    expect(status.ok).toBe(true);
    if (status.ok) {
      expect(status.activeSubtasks).toHaveLength(1);
      expect(status.activeSessions).toHaveLength(1);
    }
  });

  it("preserves state across multiple Alfred instances", async () => {
    // First instance
    const a1 = createAlfred(tmpDir);
    await a1.commands["alfred.project.init"]({
      projectName: "persistent",
      rootPath: tmpDir,
      actor: "operator",
      confirm: true,
    });

    // Second instance (same dir) should see the state
    const a2 = createAlfred(tmpDir);
    const status = await a2.commands["alfred.project.status"]({});
    expect(status.ok).toBe(true);
    if (status.ok) {
      expect(status.project).not.toBeNull();
      expect((status.project as any).name).toBe("persistent");
    }
  });

  it("has audit events after init", async () => {
    const { commands, auditLog } = createAlfred(tmpDir);

    await commands["alfred.project.init"]({
      projectName: "audited",
      rootPath: tmpDir,
      actor: "operator",
      confirm: true,
    });

    const events = auditLog.tail(10);
    expect(events.length).toBeGreaterThanOrEqual(1);
    expect(events[0].eventType).toBe("create");
    expect(events[0].recordType).toBe("project");
  });
});
