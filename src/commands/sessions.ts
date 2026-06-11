import type { StateStore } from "../services/state-store.js";
import type { AuditLog } from "../services/audit-log.js";
import { stamp } from "../services/state-store.js";
import { scanValue } from "../services/secret-scan.js";
import { VALID_PLATFORMS } from "../schemas/state.js";
import type { AgentSessionRecord } from "../schemas/state.js";
import type {
  SessionRegisterRequest,
  SessionRegisterResponse,
  SessionUpdateRequest,
  SessionUpdateResponse,
  CommandError,
} from "../schemas/contracts.js";

export function createSessionCommands(store: StateStore, auditLog: AuditLog) {
  function makeError(
    msg: string, code: string, rec: boolean, hint: string, w: string[] = [],
  ): CommandError {
    return { ok: false, message: msg, warnings: w, stateVersion: 1, errorCode: code, recoverable: rec, recoveryHint: hint };
  }

  return {
    "alfred.session.register": async (
      req: SessionRegisterRequest,
    ): Promise<SessionRegisterResponse | CommandError> => {
      const state = store.load();

      // Validate platform
      if (!VALID_PLATFORMS.includes(req.session.platform)) {
        return makeError(
          `Invalid platform '${req.session.platform}'.`, "INVALID_PLATFORM", true,
          `Platform must be one of: ${VALID_PLATFORMS.join(", ")}.`,
        );
      }

      // Check subtask exists
      const subtask = state.subtasks.find((s) => s.id === req.session.subtaskId);
      if (!subtask) {
        return makeError(
          `Subtask '${req.session.subtaskId}' not found.`, "NOT_FOUND", true,
          "Create the subtask first.",
        );
      }

      // Secret scan
      const scan = scanValue(req.session);
      if (!scan.safe) {
        return makeError(
          "Session data contains potentially sensitive content.", "SECRET_REJECTED", true,
          "Remove secret-looking values.",
        );
      }

      const now = new Date().toISOString();
      const record: AgentSessionRecord = {
        id: req.session.id,
        platform: req.session.platform,
        projectId: state.project!.id,
        subtaskId: req.session.subtaskId,
        status: "active",
        assignedScope: req.session.assignedScope,
        touchedArtifactIds: req.session.touchedArtifactIds ?? [],
        transcriptRef: req.session.transcriptRef,
        handoffSummary: undefined,
        capabilities: req.session.capabilities ?? [],
        startedAt: now,
        lastSeenAt: now,
        supersededBySessionId: undefined,
        createdAt: now,
        updatedAt: now,
        version: 1,
      };

      state.sessions.push(record);
      state.project!.sessionIds.push(record.id);

      // Link session to subtask
      subtask.activeSessionId = record.id;
      subtask.updatedAt = now;

      store.save(state);

      const event = auditLog.append({
        projectId: state.project!.id,
        actor: req.actor,
        eventType: "create",
        recordType: "session",
        recordId: record.id,
        changes: [
          { field: "platform", previousValue: null, nextValue: record.platform },
          { field: "subtaskId", previousValue: null, nextValue: record.subtaskId },
        ],
        reason: req.reason,
      });

      return {
        ok: true,
        sessionId: record.id,
        subtaskId: record.subtaskId,
        auditEventId: event.id,
        stateVersion: 1,
        message: "Session registered.",
        warnings: [],
      };
    },

    "alfred.session.update": async (
      req: SessionUpdateRequest,
    ): Promise<SessionUpdateResponse | CommandError> => {
      const state = store.load();
      const session = state.sessions.find((s) => s.id === req.sessionId);
      if (!session) {
        return makeError(
          `Session '${req.sessionId}' not found.`, "NOT_FOUND", true, "Check the session id.",
        );
      }

      if (req.status === "superseded" && !req.confirm) {
        return makeError(
          "Session supersession requires confirmation.", "CONFIRM_REQUIRED", true,
          "Set confirm: true.",
        );
      }

      if (req.status) {
        session.status = req.status;
      }
      if (req.handoffSummary !== undefined) {
        session.handoffSummary = req.handoffSummary;
      }
      if (req.touchedArtifactIds) {
        session.touchedArtifactIds = req.touchedArtifactIds;
      }
      if (req.supersededBySessionId) {
        session.supersededBySessionId = req.supersededBySessionId;
      }
      session.lastSeenAt = new Date().toISOString();
      session.updatedAt = new Date().toISOString();
      session.version++;

      store.save(state);

      const event = auditLog.append({
        projectId: state.project!.id,
        actor: req.actor,
        eventType: "update",
        recordType: "session",
        recordId: session.id,
        changes: [],
        reason: req.reason,
        sessionId: session.id,
      });

      return {
        ok: true,
        sessionId: session.id,
        auditEventId: event.id,
        stateVersion: 1,
        message: "Session updated.",
        warnings: [],
      };
    },
  };
}
