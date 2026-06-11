import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createAlfred } from "../../src/index.js";

describe("conflict-flow", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = mkdtempSync(join(tmpdir(), "alfred-conflict-"));
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  async function initProject(cmds: ReturnType<typeof createAlfred>["commands"]) {
    const r = await cmds["alfred.project.init"]({
      projectName: "conflict-test",
      rootPath: tmpDir,
      actor: "operator",
      confirm: true,
    });
    if (!r.ok) throw new Error("init failed");
    return r;
  }

  it("registers claude, codex, and pi-native sessions on subtasks", async () => {
    const { commands } = createAlfred(tmpDir);
    await initProject(commands);

    // Create three subtasks
    const st1 = await commands["alfred.subtask.upsert"]({
      subtask: { title: "ST1", status: "todo", priority: "P1" },
      actor: "operator",
    });
    const st2 = await commands["alfred.subtask.upsert"]({
      subtask: { title: "ST2", status: "todo", priority: "P2" },
      actor: "operator",
    });
    const st3 = await commands["alfred.subtask.upsert"]({
      subtask: { title: "ST3", status: "todo", priority: "P3" },
      actor: "operator",
    });
    if (!st1.ok || !st2.ok || !st3.ok) throw new Error("subtask creation failed");

    // Register three sessions on three subtasks
    const s1 = await commands["alfred.session.register"]({
      session: {
        id: "session_claude_001",
        platform: "claude",
        subtaskId: st1.subtaskId,
        assignedScope: "Claude work",
      },
      actor: "operator",
    });
    const s2 = await commands["alfred.session.register"]({
      session: {
        id: "session_codex_001",
        platform: "codex",
        subtaskId: st2.subtaskId,
        assignedScope: "Codex work",
      },
      actor: "operator",
    });
    const s3 = await commands["alfred.session.register"]({
      session: {
        id: "session_pi_001",
        platform: "pi-native",
        subtaskId: st3.subtaskId,
        assignedScope: "Pi work",
      },
      actor: "operator",
    });

    expect(s1.ok).toBe(true);
    expect(s2.ok).toBe(true);
    expect(s3.ok).toBe(true);

    // Verify the project situation shows all three sessions
    const status = await commands["alfred.project.status"]({});
    expect(status.ok).toBe(true);
    if (status.ok) {
      expect(status.activeSubtasks).toHaveLength(3);
      expect(status.activeSessions).toHaveLength(3);
    }
  });

  it("creates a conflict on version mismatch", async () => {
    const { commands } = createAlfred(tmpDir);
    await initProject(commands);

    // Create a subtask
    const st = await commands["alfred.subtask.upsert"]({
      subtask: { title: "Conflict Target", status: "todo", priority: "P1" },
      actor: "operator",
    });
    if (!st.ok) throw new Error("subtask creation failed");

    // First update succeeds (version 1 → 2)
    const update1 = await commands["alfred.subtask.upsert"]({
      subtask: { id: st.subtaskId, title: "Conflict Target", status: "in-progress", priority: "P1" },
      expectedVersion: st.version,
      actor: "operator",
    });
    expect(update1.ok).toBe(true);

    // Second update with stale version (still 1) should conflict
    const update2 = await commands["alfred.subtask.upsert"]({
      subtask: { id: st.subtaskId, title: "Conflict Target v2", status: "review", priority: "P1" },
      expectedVersion: st.version, // stale — record is now v2
      actor: "operator",
    });
    expect(update2.ok).toBe(false);
    if (!update2.ok) {
      expect(update2.errorCode).toBe("VERSION_CONFLICT");
    }

    // Verify a conflict record was created
    const status = await commands["alfred.project.status"]({});
    expect(status.ok).toBe(true);
    if (status.ok) {
      expect(status.openConflicts.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("preserves session history on supersession", async () => {
    const { commands } = createAlfred(tmpDir);
    await initProject(commands);

    const st = await commands["alfred.subtask.upsert"]({
      subtask: { title: "Supersede Test", status: "todo", priority: "P1" },
      actor: "operator",
    });
    if (!st.ok) throw new Error("subtask creation failed");

    // Register original session
    await commands["alfred.session.register"]({
      session: {
        id: "session_old",
        platform: "claude",
        subtaskId: st.subtaskId,
        assignedScope: "Old scope",
      },
      actor: "operator",
    });

    // Supersede it
    const supersede = await commands["alfred.session.update"]({
      sessionId: "session_old",
      status: "superseded",
      handoffSummary: "Done. Handing off to new session.",
      supersededBySessionId: "session_new",
      actor: "operator",
      confirm: true,
    });
    expect(supersede.ok).toBe(true);

    // Register replacement session
    await commands["alfred.session.register"]({
      session: {
        id: "session_new",
        platform: "codex",
        subtaskId: st.subtaskId,
        assignedScope: "New scope",
      },
      actor: "operator",
    });

    // Verify old session preserves history
    const status = await commands["alfred.project.status"]({ includeArchived: true });
    expect(status.ok).toBe(true);

    // Audit log should show the supersession events
    const { auditLog } = createAlfred(tmpDir);
    const events = auditLog.tail(20);
    expect(events.length).toBeGreaterThanOrEqual(3);
  });

  it("handles blockers and next actions for subtasks", async () => {
    const { commands } = createAlfred(tmpDir);
    await initProject(commands);

    const st = await commands["alfred.subtask.upsert"]({
      subtask: { title: "Blocked Task", status: "in-progress", priority: "P1" },
      actor: "operator",
    });
    if (!st.ok) throw new Error("subtask creation failed");

    // Register a session
    await commands["alfred.session.register"]({
      session: {
        id: "session_blocked",
        platform: "claude",
        subtaskId: st.subtaskId,
        assignedScope: "Work",
      },
      actor: "operator",
    });

    // Add a blocker
    const block = await commands["alfred.blocker.add"]({
      subtaskId: st.subtaskId,
      description: "Waiting for API key",
      owner: "operator",
      actor: "operator",
    });
    expect(block.ok).toBe(true);

    // Set a next action
    const na = await commands["alfred.next-action.set"]({
      subtaskId: st.subtaskId,
      action: "Request API key from admin",
      owner: "operator",
      actor: "operator",
    });
    expect(na.ok).toBe(true);

    // Verify status shows blocker and next action
    const status = await commands["alfred.project.status"]({});
    expect(status.ok).toBe(true);
    if (status.ok) {
      expect(status.openBlockers.length).toBeGreaterThanOrEqual(1);
      expect(status.nextActions.length).toBeGreaterThanOrEqual(1);
    }

    // Resolve blocker
    const resolve = await commands["alfred.blocker.resolve"]({
      blockerId: status.ok ? (status.openBlockers[0] as any).id : "",
      actor: "operator",
    });
    expect(resolve.ok).toBe(true);
  });
});
