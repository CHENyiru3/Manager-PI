import type {
  AgentPlatform,
  ConflictDecision,
  Priority,
  RecordStatus,
  SubtaskStatus,
} from "./state.js";

// ─── Common ───────────────────────────────────────────────────────────────────

export interface CommonRequest {
  actor: string;
  reason?: string;
}

export interface VersionedRequest extends CommonRequest {
  expectedVersion?: number;
}

export interface ConfirmationRequest extends CommonRequest {
  confirm?: boolean;
}

export interface CommandResponse {
  ok: true;
  message: string;
  warnings: string[];
  stateVersion: number;
}

export interface CommandError {
  ok: false;
  message: string;
  warnings: string[];
  stateVersion: number;
  errorCode: string;
  recoverable: boolean;
  recoveryHint: string;
}

// ─── Project Commands ─────────────────────────────────────────────────────────

export interface ProjectInitRequest extends ConfirmationRequest {
  projectName: string;
  rootPath: string;
}

export interface ProjectInitResponse extends CommandResponse {
  projectId: string;
  createdFiles: string[];
}

export interface ProjectStatusRequest {
  includeArchived?: boolean;
  includeAuditTail?: number;
}

export interface ProjectStatusResponse extends CommandResponse {
  project: unknown;
  activeSubtasks: unknown[];
  activeSessions: unknown[];
  openBlockers: unknown[];
  openConflicts: unknown[];
  nextActions: unknown[];
  staleArtifacts: unknown[];
}

// ─── Subtask Commands ─────────────────────────────────────────────────────────

export interface SubtaskUpsertFields {
  id?: string;
  title: string;
  status: SubtaskStatus;
  priority: Priority;
  description?: string;
  featureIds?: string[];
  governingArtifactIds?: string[];
  allowedArtifactIds?: string[];
  activeSessionId?: string;
}

export interface SubtaskUpsertRequest extends VersionedRequest, ConfirmationRequest {
  subtask: SubtaskUpsertFields;
}

export interface SubtaskUpsertResponse extends CommandResponse {
  subtaskId: string;
  version: number;
  auditEventId: string;
}

// ─── Session Commands ─────────────────────────────────────────────────────────

export interface SessionRegisterFields {
  id: string;
  platform: AgentPlatform;
  subtaskId: string;
  assignedScope: string;
  touchedArtifactIds?: string[];
  capabilities?: string[];
  transcriptRef?: string;
}

export interface SessionRegisterRequest extends CommonRequest {
  session: SessionRegisterFields;
}

export interface SessionRegisterResponse extends CommandResponse {
  sessionId: string;
  subtaskId: string;
  auditEventId: string;
}

export interface SessionUpdateRequest extends VersionedRequest, ConfirmationRequest {
  sessionId: string;
  status?: RecordStatus;
  handoffSummary?: string;
  touchedArtifactIds?: string[];
  supersededBySessionId?: string;
}

export interface SessionUpdateResponse extends CommandResponse {
  sessionId: string;
  auditEventId: string;
}

// ─── Artifact Commands ────────────────────────────────────────────────────────

export interface ArtifactRefreshRequest extends CommonRequest {
  paths: string[];
}

export interface ArtifactRefreshResponse extends CommandResponse {
  changed: string[];
  missing: string[];
  current: string[];
  affectedSessions: string[];
}

// ─── Conflict Commands ────────────────────────────────────────────────────────

export interface ConflictResolveRequest extends ConfirmationRequest {
  conflictId: string;
  decision: ConflictDecision;
  operatorDecision: string;
}

export interface ConflictResolveResponse extends CommandResponse {
  conflictId: string;
  auditEventId: string;
}

export interface AuditListRequest {
  recordType?: string;
  recordId?: string;
  limit?: number;
}

export interface AuditListResponse extends CommandResponse {
  events: unknown[];
}
