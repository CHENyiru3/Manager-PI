import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from "node:fs";
import { resolve, join } from "node:path";
import { randomUUID } from "node:crypto";
import type {
  ManagerPiState,
  ProjectRecord,
  FeatureRecord,
  SubtaskRecord,
  AgentSessionRecord,
  SharedArtifactRecord,
  SpecArtifactRecord,
  BlockerRecord,
  NextActionRecord,
  ConflictRecord,
  SubtaskStatus,
  RecordStatus,
} from "../schemas/state.js";
import {
  SUBTASK_TRANSITIONS,
  SESSION_TRANSITIONS,
} from "../schemas/state.js";

// ─── Path Helpers ─────────────────────────────────────────────────────────────

const STATE_DIR = ".manager-pi";
const STATE_FILE = "state.json";

export function resolveStateDir(projectRoot: string): string {
  return resolve(projectRoot, STATE_DIR);
}

export function resolveStateFile(projectRoot: string): string {
  return resolve(projectRoot, STATE_DIR, STATE_FILE);
}

// ─── Empty State Factory ──────────────────────────────────────────────────────

export function createEmptyState(projectName: string, rootPath: string): ManagerPiState {
  const now = new Date().toISOString();
  const projectId = `project_${projectName.replace(/[^a-zA-Z0-9-_]/g, "_")}`;

  const project: ProjectRecord = {
    id: projectId,
    name: projectName,
    rootPath,
    activeFeatureIds: [],
    subtaskIds: [],
    sessionIds: [],
    sharedArtifactIds: [],
    blockerIds: [],
    nextActionIds: [],
    lastRefreshAt: now,
    status: "active",
    createdAt: now,
    updatedAt: now,
    version: 1,
  };

  return {
    schemaVersion: 1,
    project,
    features: [],
    subtasks: [],
    sessions: [],
    sharedArtifacts: [],
    specArtifacts: [],
    blockers: [],
    nextActions: [],
    conflicts: [],
    metadata: {
      createdAt: now,
      lastModifiedAt: now,
      auditEventCount: 0,
    },
  };
}

// ─── State Store ──────────────────────────────────────────────────────────────

export interface StateStore {
  load(): ManagerPiState;
  save(state: ManagerPiState): void;
  exists(): boolean;
  statePath: string;
  stateDir: string;
}

export function createStateStore(projectRoot: string): StateStore {
  const stateDir = resolveStateDir(projectRoot);
  const statePath = resolveStateFile(projectRoot);

  return {
    stateDir,
    statePath,

    exists(): boolean {
      return existsSync(statePath);
    },

    load(): ManagerPiState {
      if (!existsSync(statePath)) {
        throw new Error(
          `No Alfred state found at ${statePath}. Run 'alfred init' first.`,
        );
      }
      const raw = readFileSync(statePath, "utf-8");
      return JSON.parse(raw) as ManagerPiState;
    },

    save(state: ManagerPiState): void {
      state.metadata.lastModifiedAt = new Date().toISOString();
      if (!existsSync(stateDir)) {
        mkdirSync(stateDir, { recursive: true });
      }
      const tmp = statePath + ".tmp." + randomUUID();
      writeFileSync(tmp, JSON.stringify(state, null, 2), "utf-8");
      renameSync(tmp, statePath);
    },
  };
}

// ─── State Transition Validators ──────────────────────────────────────────────

export function validateSubtaskTransition(
  from: SubtaskStatus,
  to: SubtaskStatus,
): { valid: boolean; reason?: string } {
  const allowed = SUBTASK_TRANSITIONS[from];
  if (!allowed || !allowed.includes(to)) {
    return {
      valid: false,
      reason: `Cannot transition subtask from '${from}' to '${to}'.`,
    };
  }
  return { valid: true };
}

export function validateSessionTransition(
  from: RecordStatus,
  to: RecordStatus,
): { valid: boolean; reason?: string } {
  const allowed = SESSION_TRANSITIONS[from];
  if (!allowed || !allowed.includes(to)) {
    return {
      valid: false,
      reason: `Cannot transition session from '${from}' to '${to}'.`,
    };
  }
  return { valid: true };
}

export function ensureVersion(
  record: { version: number },
  expectedVersion: number | undefined,
): { ok: true } | { ok: false; conflict: { baseVersion: number; storedVersion: number } } {
  if (expectedVersion !== undefined && record.version !== expectedVersion) {
    return {
      ok: false,
      conflict: {
        baseVersion: expectedVersion,
        storedVersion: record.version,
      },
    };
  }
  return { ok: true };
}

// ─── Record Helpers ───────────────────────────────────────────────────────────

export function nextId(prefix: string): string {
  return `${prefix}_${randomUUID().slice(0, 8)}`;
}

export function timestamp(): string {
  return new Date().toISOString();
}

export function stamp<T extends { createdAt: string; updatedAt: string; version: number }>(
  record: T,
  isNew: boolean,
): T {
  const now = timestamp();
  return {
    ...record,
    updatedAt: now,
    ...(isNew ? { createdAt: now, version: 1 } : { version: record.version + 1 }),
  };
}
