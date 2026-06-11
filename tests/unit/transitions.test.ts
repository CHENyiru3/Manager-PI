import { describe, it, expect } from "vitest";
import {
  validateSubtaskTransition,
  validateSessionTransition,
  createEmptyState,
  ensureVersion,
  stamp,
  nextId,
} from "../../src/services/state-store.js";

describe("subtask transitions", () => {
  it("allows todo → in-progress", () => {
    expect(validateSubtaskTransition("todo", "in-progress").valid).toBe(true);
  });

  it("allows todo → blocked", () => {
    expect(validateSubtaskTransition("todo", "blocked").valid).toBe(true);
  });

  it("allows in-progress → review", () => {
    expect(validateSubtaskTransition("in-progress", "review").valid).toBe(true);
  });

  it("allows in-progress → done", () => {
    expect(validateSubtaskTransition("in-progress", "done").valid).toBe(true);
  });

  it("allows blocked → in-progress", () => {
    expect(validateSubtaskTransition("blocked", "in-progress").valid).toBe(true);
  });

  it("allows review → done", () => {
    expect(validateSubtaskTransition("review", "done").valid).toBe(true);
  });

  it("rejects todo → done", () => {
    const r = validateSubtaskTransition("todo", "done");
    expect(r.valid).toBe(false);
  });

  it("rejects done → in-progress", () => {
    const r = validateSubtaskTransition("done", "in-progress");
    expect(r.valid).toBe(false);
  });

  it("rejects archived → anything", () => {
    const r = validateSubtaskTransition("archived", "todo");
    expect(r.valid).toBe(false);
  });

  it("allows archiving from any active state except done", () => {
    expect(validateSubtaskTransition("todo", "archived").valid).toBe(true);
    expect(validateSubtaskTransition("in-progress", "archived").valid).toBe(true);
    expect(validateSubtaskTransition("blocked", "archived").valid).toBe(true);
    expect(validateSubtaskTransition("review", "archived").valid).toBe(true);
    expect(validateSubtaskTransition("done", "archived").valid).toBe(true);
  });
});

describe("session transitions", () => {
  it("allows active → stale", () => {
    expect(validateSessionTransition("active", "stale").valid).toBe(true);
  });

  it("allows active → superseded", () => {
    expect(validateSessionTransition("active", "superseded").valid).toBe(true);
  });

  it("allows stale → active", () => {
    expect(validateSessionTransition("stale", "active").valid).toBe(true);
  });

  it("allows blocked → active", () => {
    expect(validateSessionTransition("blocked", "active").valid).toBe(true);
  });

  it("rejects superseded → active", () => {
    const r = validateSessionTransition("superseded", "active");
    expect(r.valid).toBe(false);
  });
});

describe("ensureVersion", () => {
  it("passes when versions match", () => {
    const result = ensureVersion({ version: 3 }, 3);
    expect(result.ok).toBe(true);
  });

  it("passes when expectedVersion is undefined", () => {
    const result = ensureVersion({ version: 5 }, undefined);
    expect(result.ok).toBe(true);
  });

  it("fails when versions mismatch", () => {
    const result = ensureVersion({ version: 5 }, 3);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.conflict.baseVersion).toBe(3);
      expect(result.conflict.storedVersion).toBe(5);
    }
  });
});

describe("stamp", () => {
  it("sets createdAt and updatedAt for new records", () => {
    const record = { id: "x", createdAt: "", updatedAt: "", version: 0 };
    const result = stamp(record, true);
    expect(result.createdAt).toBeTruthy();
    expect(result.updatedAt).toBeTruthy();
    expect(result.version).toBe(1);
  });

  it("increments version for existing records", () => {
    const record = { id: "x", createdAt: "a", updatedAt: "b", version: 4 };
    const result = stamp(record, false);
    expect(result.version).toBe(5);
    expect(result.createdAt).toBe("a");
    expect(result.updatedAt).not.toBe("b");
  });
});

describe("createEmptyState", () => {
  it("creates a valid empty state", () => {
    const state = createEmptyState("test-project", "/tmp/test");
    expect(state.schemaVersion).toBe(1);
    expect(state.project?.name).toBe("test-project");
    expect(state.subtasks).toHaveLength(0);
    expect(state.sessions).toHaveLength(0);
    expect(state.conflicts).toHaveLength(0);
  });

  it("has no next actions initially", () => {
    const state = createEmptyState("test-project", "/tmp/test");
    expect(state.nextActions).toHaveLength(0);
  });
});

describe("nextId", () => {
  it("generates ids with given prefix", () => {
    const id = nextId("subtask");
    expect(id).toMatch(/^subtask_[a-f0-9]{8}$/);
  });
});
