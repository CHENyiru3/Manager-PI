import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createAlfred } from "../../src/index.js";

describe("artifact-refresh", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = mkdtempSync(join(tmpdir(), "alfred-artifact-"));
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  async function initProject(cmds: ReturnType<typeof createAlfred>["commands"]) {
    const r = await cmds["alfred.project.init"]({
      projectName: "artifact-test",
      rootPath: tmpDir,
      actor: "operator",
      confirm: true,
    });
    if (!r.ok) throw new Error("init failed");
  }

  it("discovers and fingerprints Spec Kit artifacts", async () => {
    const { commands } = createAlfred(tmpDir);
    await initProject(commands);

    // Create a spec file on disk
    writeFileSync(join(tmpDir, "spec.md"), "# Test Spec\n\nThis is a test.", "utf-8");
    writeFileSync(join(tmpDir, "plan.md"), "# Test Plan", "utf-8");

    const result = await commands["alfred.artifact.refresh"]({
      paths: ["spec.md", "plan.md"],
      actor: "operator",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.current).toHaveLength(2);
      expect(result.changed).toHaveLength(0);
      expect(result.missing).toHaveLength(0);
    }
  });

  it("detects missing artifacts", async () => {
    const { commands } = createAlfred(tmpDir);
    await initProject(commands);

    const result = await commands["alfred.artifact.refresh"]({
      paths: ["nonexistent.md"],
      actor: "operator",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.missing).toContain("nonexistent.md");
      expect(result.warnings.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("detects changed artifacts and marks sessions stale", async () => {
    const { commands } = createAlfred(tmpDir);
    await initProject(commands);

    // Create a spec file
    writeFileSync(join(tmpDir, "spec.md"), "# V1", "utf-8");

    // First refresh — fingerprint stored
    await commands["alfred.artifact.refresh"]({
      paths: ["spec.md"],
      actor: "operator",
    });

    // Create a subtask governed by this artifact, with a session
    const st = await commands["alfred.subtask.upsert"]({
      subtask: {
        title: "Governed Task",
        status: "in-progress",
        priority: "P1",
        governingArtifactIds: ["artifact_spec_md"],
      },
      actor: "operator",
    });
    if (!st.ok) throw new Error("subtask creation failed");

    await commands["alfred.session.register"]({
      session: {
        id: "session_active",
        platform: "claude",
        subtaskId: st.subtaskId,
        assignedScope: "Work",
      },
      actor: "operator",
    });

    // Change the artifact
    writeFileSync(join(tmpDir, "spec.md"), "# V2 — Changed", "utf-8");

    // Second refresh — should detect change and mark session stale
    const result = await commands["alfred.artifact.refresh"]({
      paths: ["spec.md"],
      actor: "operator",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.changed).toContain("spec.md");
      expect(result.affectedSessions).toContain("session_active");
    }

    // Verify session is now stale
    const status = await commands["alfred.project.status"]({});
    expect(status.ok).toBe(true);
    if (status.ok) {
      const staleWarnings = status.warnings.filter((w) => w.includes("stale"));
      expect(staleWarnings.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("recommends next action for subtasks with missing governing artifacts", async () => {
    const { commands } = createAlfred(tmpDir);
    await initProject(commands);

    // Create a subtask in-progress but with no governing artifacts
    await commands["alfred.subtask.upsert"]({
      subtask: {
        title: "Unanchored Task",
        status: "in-progress",
        priority: "P1",
        governingArtifactIds: [],
      },
      actor: "operator",
    });

    const status = await commands["alfred.project.status"]({});
    expect(status.ok).toBe(true);
    if (status.ok) {
      const govWarnings = status.warnings.filter((w) =>
        w.includes("no governing artifacts"),
      );
      expect(govWarnings.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("rejects paths that escape project root", async () => {
    const { commands } = createAlfred(tmpDir);
    await initProject(commands);

    const result = await commands["alfred.artifact.refresh"]({
      paths: ["../../../etc/passwd"],
      actor: "operator",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errorCode).toBe("PATH_ESCAPE");
    }
  });
});
