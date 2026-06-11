import type { StateStore } from "../services/state-store.js";
import type { AuditLog } from "../services/audit-log.js";
import type {
  ConflictResolveRequest,
  ConflictResolveResponse,
  AuditListRequest,
  AuditListResponse,
  CommandError,
} from "../schemas/contracts.js";

export function createConflictCommands(store: StateStore, auditLog: AuditLog) {
  function makeError(
    msg: string, code: string, rec: boolean, hint: string, w: string[] = [],
  ): CommandError {
    return { ok: false, message: msg, warnings: w, stateVersion: 1, errorCode: code, recoverable: rec, recoveryHint: hint };
  }

  return {
    "alfred.conflict.resolve": async (
      req: ConflictResolveRequest,
    ): Promise<ConflictResolveResponse | CommandError> => {
      if (!req.confirm) {
        return makeError(
          "Conflict resolution requires confirmation.", "CONFIRM_REQUIRED", true,
          "Set confirm: true.",
        );
      }

      const state = store.load();
      const conflict = state.conflicts.find((c) => c.id === req.conflictId);
      if (!conflict) {
        return makeError(
          `Conflict '${req.conflictId}' not found.`, "NOT_FOUND", true, "Check the conflict id.",
        );
      }

      conflict.status = req.decision === "dismiss" ? "dismissed" : "resolved";
      conflict.operatorDecision = req.operatorDecision;
      conflict.resolvedAt = new Date().toISOString();
      conflict.updatedAt = new Date().toISOString();
      conflict.version++;

      store.save(state);

      const event = auditLog.append({
        projectId: state.project!.id,
        actor: req.actor,
        eventType: "resolve-conflict",
        recordType: "conflict",
        recordId: conflict.id,
        changes: [
          { field: "status", previousValue: "open", nextValue: conflict.status },
        ],
        reason: req.operatorDecision,
      });

      return {
        ok: true,
        conflictId: conflict.id,
        auditEventId: event.id,
        stateVersion: 1,
        message: "Conflict resolved.",
        warnings: [],
      };
    },

    "alfred.audit.list": async (
      req: AuditListRequest,
    ): Promise<AuditListResponse | CommandError> => {
      const events = auditLog.tail(req.limit ?? 20);

      // Filter by record type/id if requested
      let filtered = events;
      if (req.recordType) {
        filtered = filtered.filter((e) => e.recordType === req.recordType);
      }
      if (req.recordId) {
        filtered = filtered.filter((e) => e.recordId === req.recordId);
      }

      return {
        ok: true,
        events: filtered,
        stateVersion: 1,
        message: `Found ${filtered.length} audit event(s).`,
        warnings: [],
      };
    },
  };
}
