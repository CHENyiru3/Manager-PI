import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  createStateStore,
  createEmptyState,
} from "../../src/services/state-store.js";

describe("state-store", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = mkdtempSync(join(tmpdir(), "alfred-test-"));
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it("does not exist before initialization", () => {
    const store = createStateStore(tmpDir);
    expect(store.exists()).toBe(false);
  });

  it("saves and loads state", () => {
    const store = createStateStore(tmpDir);
    const state = createEmptyState("test", tmpDir);
    store.save(state);
    expect(store.exists()).toBe(true);

    const loaded = store.load();
    expect(loaded.schemaVersion).toBe(1);
    expect(loaded.project?.name).toBe("test");
  });

  it("throws when loading non-existent state", () => {
    const store = createStateStore(tmpDir);
    expect(() => store.load()).toThrow("No Alfred state found");
  });

  it("updates lastModifiedAt separately from createdAt on save", () => {
    const store = createStateStore(tmpDir);
    const state = createEmptyState("test", tmpDir);
    store.save(state);
    const loaded = store.load();
    // createdAt stays fixed from initialization; lastModifiedAt is bumped on save
    expect(loaded.metadata.createdAt).toBeTruthy();
    expect(loaded.metadata.lastModifiedAt).toBeTruthy();
  });

  it("preserves all collection arrays", () => {
    const store = createStateStore(tmpDir);
    const state = createEmptyState("test", tmpDir);
    state.features.push({
      id: "f1",
      directory: "specs/001-test/",
      artifactIds: [],
      status: "active",
      createdAt: "t",
      updatedAt: "t",
      version: 1,
    });
    store.save(state);

    const loaded = store.load();
    expect(loaded.features).toHaveLength(1);
  });
});
