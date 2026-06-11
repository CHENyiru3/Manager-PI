import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createAuditLog } from "../../src/services/audit-log.js";

describe("audit-log", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = mkdtempSync(join(tmpdir(), "alfred-audit-"));
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it("appends an audit event and returns it with id and timestamp", () => {
    const log = createAuditLog(tmpDir);
    const event = log.append({
      projectId: "p1",
      actor: "operator",
      eventType: "create",
      recordType: "subtask",
      recordId: "st1",
      changes: [],
    });

    expect(event.id).toMatch(/^audit_/);
    expect(event.createdAt).toBeTruthy();
    expect(event.eventType).toBe("create");
    expect(log.eventCount).toBe(1);
  });

  it("tails recent events", () => {
    const log = createAuditLog(tmpDir);
    for (let i = 0; i < 5; i++) {
      log.append({
        projectId: "p1",
        actor: "operator",
        eventType: "update",
        recordType: "subtask",
        recordId: `st${i}`,
        changes: [],
      });
    }

    const tail = log.tail(3);
    expect(tail).toHaveLength(3);
    expect(tail[0].recordId).toBe("st2");
    expect(tail[2].recordId).toBe("st4");
  });

  it("returns empty array when no audit file exists", () => {
    const log = createAuditLog(tmpDir);
    expect(log.tail(10)).toHaveLength(0);
  });

  it("eventCount starts at 0", () => {
    const log = createAuditLog(tmpDir);
    expect(log.eventCount).toBe(0);
  });
});
