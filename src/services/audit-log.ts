import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import type { AuditEvent } from "../schemas/state.js";
import { resolveStateDir } from "./state-store.js";

export interface AuditLog {
  append(event: Omit<AuditEvent, "id" | "createdAt">): AuditEvent;
  tail(limit: number): AuditEvent[];
  eventCount: number;
}

export function createAuditLog(projectRoot: string): AuditLog {
  const dir = resolveStateDir(projectRoot);
  const filePath = `${dir}/audit.jsonl`;
  let count = 0;

  return {
    get eventCount(): number {
      return count;
    },

    append(event: Omit<AuditEvent, "id" | "createdAt">): AuditEvent {
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }

      const full: AuditEvent = {
        ...event,
        id: `audit_${randomUUID().slice(0, 8)}`,
        createdAt: new Date().toISOString(),
      };

      appendFileSync(filePath, JSON.stringify(full) + "\n", "utf-8");
      count++;
      return full;
    },

    tail(limit: number): AuditEvent[] {
      if (!existsSync(filePath)) return [];
      const lines = readFileSync(filePath, "utf-8")
        .trim()
        .split("\n")
        .filter(Boolean);
      return lines.slice(-limit).map((l: string) => JSON.parse(l) as AuditEvent);
    },
  };
}
