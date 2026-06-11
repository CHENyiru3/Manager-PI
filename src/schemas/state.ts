// ─── Enums ───────────────────────────────────────────────────────────────────

export type AgentPlatform = "claude" | "codex" | "pi-native";

export type RecordStatus = "active" | "blocked" | "stale" | "superseded" | "archived";

export type SubtaskStatus = "todo" | "in-progress" | "blocked" | "review" | "done" | "archived";

export type ArtifactKind =
  | "spec"
  | "plan"
  | "tasks"
  | "checklist"
  | "research"
  | "data-model"
  | "quickstart"
  | "contract"
  | "source"
  | "docs"
  | "other";

export type ConflictStatus = "open" | "resolved" | "dismissed";

export type NextActionStatus = "open" | "done" | "cancelled";

export type ReviewStatus = "draft" | "current" | "stale" | "needs-review";

export type ArtifactFreshness = "current" | "changed" | "missing" | "unknown";

export type ArtifactAuthority = "operator" | "spec" | "plan" | "task-list" | "session" | "unknown";

export type BlockerStatus = "open" | "resolved";

export type AuditEventType =
  | "create"
  | "update"
  | "archive"
  | "supersede"
  | "conflict"
  | "resolve-conflict"
  | "secret-rejected"
  | "confirmation";

export type ConflictDecision = "accept-a" | "accept-b" | "merge" | "replace" | "dismiss";

export type Priority = "P1" | "P2" | "P3" | "P4";

// ─── Base Record ──────────────────────────────────────────────────────────────

export interface BaseRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

// ─── Records ──────────────────────────────────────────────────────────────────

export interface ProjectRecord extends BaseRecord {
  name: string;
  rootPath: string;
  activeFeatureIds: string[];
  subtaskIds: string[];
  sessionIds: string[];
  sharedArtifactIds: string[];
  blockerIds: string[];
  nextActionIds: string[];
  lastRefreshAt: string;
  status: "active" | "archived";
}

export interface FeatureRecord extends BaseRecord {
  directory: string;
  specArtifactId?: string;
  planArtifactId?: string;
  tasksArtifactId?: string;
  artifactIds: string[];
  status: "active" | "stale" | "archived";
}

export interface SubtaskRecord extends BaseRecord {
  projectId: string;
  title: string;
  description?: string;
  status: SubtaskStatus;
  priority: Priority;
  featureIds: string[];
  governingArtifactIds: string[];
  allowedArtifactIds: string[];
  activeSessionId?: string;
  supersededSessionIds: string[];
  blockerIds: string[];
  nextActionId?: string;
  auditEventIds: string[];
}

export interface AgentSessionRecord extends BaseRecord {
  platform: AgentPlatform;
  projectId: string;
  subtaskId: string;
  status: RecordStatus;
  assignedScope: string;
  touchedArtifactIds: string[];
  transcriptRef?: string;
  handoffSummary?: string;
  capabilities: string[];
  startedAt: string;
  lastSeenAt: string;
  supersededBySessionId?: string;
}

export interface SharedArtifactRecord extends BaseRecord {
  projectId: string;
  path: string;
  kind: ArtifactKind;
  ownerSubtaskId?: string;
  linkedSubtaskIds: string[];
  lastKnownFingerprint?: string;
  freshness: ArtifactFreshness;
  authority: ArtifactAuthority;
  conflictIds: string[];
}

export interface SpecArtifactRecord extends BaseRecord {
  featureId: string;
  path: string;
  kind: Exclude<
    ArtifactKind,
    "source" | "docs" | "other"
  >;
  reviewStatus: ReviewStatus;
  linkedSubtaskIds: string[];
  lastKnownFingerprint?: string;
}

export interface BlockerRecord extends BaseRecord {
  projectId: string;
  subtaskId: string;
  description: string;
  owner: string;
  status: BlockerStatus;
  resolvedAt?: string;
  affectedSessionIds: string[];
}

export interface NextActionRecord extends BaseRecord {
  projectId: string;
  subtaskId?: string;
  action: string;
  owner: string;
  targetArtifactId?: string;
  status: NextActionStatus;
  completedAt?: string;
}

export interface FieldChange {
  field: string;
  previousValue: unknown;
  nextValue: unknown;
}

export interface ConflictRecord extends BaseRecord {
  projectId: string;
  recordType: string;
  recordId: string;
  baseVersion: number;
  storedVersion: number;
  updates: CompetingUpdate[];
  involvedSessionIds: string[];
  status: ConflictStatus;
  operatorDecision?: string;
  resolvedAt?: string;
}

export interface CompetingUpdate {
  actor: string;
  sessionId?: string;
  expectedVersion: number;
  changes: FieldChange[];
}

export interface AuditEvent {
  id: string;
  projectId: string;
  actor: string;
  sessionId?: string;
  eventType: AuditEventType;
  recordType: string;
  recordId: string;
  changes: FieldChange[];
  reason?: string;
  createdAt: string;
}

// ─── State File ───────────────────────────────────────────────────────────────

export interface ManagerPiState {
  schemaVersion: number;
  project: ProjectRecord | null;
  features: FeatureRecord[];
  subtasks: SubtaskRecord[];
  sessions: AgentSessionRecord[];
  sharedArtifacts: SharedArtifactRecord[];
  specArtifacts: SpecArtifactRecord[];
  blockers: BlockerRecord[];
  nextActions: NextActionRecord[];
  conflicts: ConflictRecord[];
  metadata: StateMetadata;
}

export interface StateMetadata {
  createdAt: string;
  lastModifiedAt: string;
  auditEventCount: number;
}

// ─── Validation ───────────────────────────────────────────────────────────────

export const VALID_PLATFORMS: AgentPlatform[] = ["claude", "codex", "pi-native"];

export const SUBTASK_TRANSITIONS: Record<SubtaskStatus, SubtaskStatus[]> = {
  "todo": ["in-progress", "blocked", "archived"],
  "in-progress": ["blocked", "review", "done", "archived"],
  "blocked": ["in-progress", "archived"],
  "review": ["in-progress", "done", "archived"],
  "done": ["archived"],
  "archived": [],
};

export const SESSION_TRANSITIONS: Record<RecordStatus, RecordStatus[]> = {
  "active": ["blocked", "stale", "superseded", "archived"],
  "blocked": ["active", "superseded", "archived"],
  "stale": ["active", "superseded", "archived"],
  "superseded": [],
  "archived": [],
};

export function isValidTransition(
  from: SubtaskStatus | RecordStatus,
  to: SubtaskStatus | RecordStatus,
  map: Record<string, string[]>,
): boolean {
  const allowed = map[from];
  if (!allowed) return false;
  return allowed.includes(to);
}
