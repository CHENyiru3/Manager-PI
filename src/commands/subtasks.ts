import type { StateStore } from "../services/state-store.js";
import type { AuditLog } from "../services/audit-log.js";
import { stamp, nextId } from "../services/state-store.js";
import { scanValue } from "../services/secret-scan.js";
import type {
  SubtaskUpsertRequest,
  SubtaskUpsertResponse,
  CommandError,
  CommandResponse,
} from "../schemas/contracts.js";
import type { SubtaskRecord, BlockerRecord, NextActionRecord } from "../schemas/state.js";

export function createSubtaskCommands(store: StateStore, auditLog: AuditLog) {
  function makeError(
    msg: string,
    code: string,
    recoverable: boolean,
    hint: string,
    warnings: string[] = [],
  ): CommandError {
    return {
      ok: false, message: msg, warnings, stateVersion: 1,
      errorCode: code, recoverable, recoveryHint: hint,
    };
  }

  return {
    "alfred.subtask.upsert": async (
      req: SubtaskUpsertRequest,
    ): Promise<SubtaskUpsertResponse | CommandError> => {
      const state = store.load();

      // Scan for secrets
      const scan = scanValue(req.subtask);
      if (!scan.safe) {
        return makeError(
          "Subtask data contains potentially sensitive content.",
          "SECRET_REJECTED",
          true,
          "Remove secret-looking values from subtask fields.",
        );
      }

      const existing = req.subtask.id
        ? state.subtasks.find((s) => s.id === req.subtask.id)
        : undefined;

      if (existing) {
        // Update — version check
        if (req.expectedVersion !== undefined && existing.version !== req.expectedVersion) {
          const conflict = {
            id: nextId("conflict"),
            projectId: state.project!.id,
            recordType: "subtask",
            recordId: existing.id,
            baseVersion: req.expectedVersion,
            storedVersion: existing.version,
            updates: [],
            involvedSessionIds: [],
            status: "open" as const,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            version: 1,
          };
          state.conflicts.push(conflict);
          store.save(state);

          return makeError(
            `Version conflict: expected ${req.expectedVersion}, stored ${existing.version}.`,
            "VERSION_CONFLICT",
            true,
            "Review the conflict and resolve before retrying.",
          );
        }

        const updated = stamp(existing, false) as SubtaskRecord;
        Object.assign(updated, req.subtask);
        updated.updatedAt = new Date().toISOString();
        state.subtasks = state.subtasks.map((s) => (s.id === updated.id ? updated : s));
        store.save(state);

        const event = auditLog.append({
          projectId: state.project!.id,
          actor: req.actor,
          eventType: "update",
          recordType: "subtask",
          recordId: updated.id,
          changes: [],
          reason: req.reason,
        });

        return {
          ok: true,
          subtaskId: updated.id,
          version: updated.version,
          auditEventId: event.id,
          stateVersion: 1,
          message: "Subtask saved.",
          warnings: [],
        };
      }

      // Create new
      const now = new Date().toISOString();
      const record: SubtaskRecord = {
        id: req.subtask.id ?? nextId("subtask"),
        projectId: state.project!.id,
        title: req.subtask.title,
        description: req.subtask.description,
        status: req.subtask.status,
        priority: req.subtask.priority,
        featureIds: req.subtask.featureIds ?? [],
        governingArtifactIds: req.subtask.governingArtifactIds ?? [],
        allowedArtifactIds: req.subtask.allowedArtifactIds ?? [],
        activeSessionId: req.subtask.activeSessionId,
        supersededSessionIds: [],
        blockerIds: [],
        nextActionId: undefined,
        auditEventIds: [],
        createdAt: now,
        updatedAt: now,
        version: 1,
      };

      state.subtasks.push(record);
      state.project!.subtaskIds.push(record.id);
      store.save(state);

      const event = auditLog.append({
        projectId: state.project!.id,
        actor: req.actor,
        eventType: "create",
        recordType: "subtask",
        recordId: record.id,
        changes: [{ field: "title", previousValue: null, nextValue: record.title }],
        reason: req.reason,
      });

      return {
        ok: true,
        subtaskId: record.id,
        version: record.version,
        auditEventId: event.id,
        stateVersion: 1,
        message: "Subtask created.",
        warnings: [],
      };
    },

    "alfred.blocker.add": async (req: {
      subtaskId: string;
      description: string;
      owner: string;
      actor: string;
      reason?: string;
    }): Promise<CommandResponse | CommandError> => {
      const state = store.load();

      const subtask = state.subtasks.find((s) => s.id === req.subtaskId);
      if (!subtask) {
        return makeError(`Subtask '${req.subtaskId}' not found.`, "NOT_FOUND", true, "Check the subtask id.");
      }

      const scan = scanValue(req.description);
      if (!scan.safe) {
        return makeError("Blocker description contains sensitive content.", "SECRET_REJECTED", true, "Remove secret-looking values.");
      }

      const now = new Date().toISOString();
      const blocker: BlockerRecord = {
        id: nextId("blocker"),
        projectId: state.project!.id,
        subtaskId: req.subtaskId,
        description: req.description,
        owner: req.owner,
        status: "open",
        affectedSessionIds: subtask.activeSessionId ? [subtask.activeSessionId] : [],
        createdAt: now,
        updatedAt: now,
        version: 1,
      };

      state.blockers.push(blocker);
      state.project!.blockerIds.push(blocker.id);
      subtask.blockerIds.push(blocker.id);
      subtask.status = "blocked";
      subtask.updatedAt = now;
      subtask.version++;

      // Also mark active session as blocked
      if (subtask.activeSessionId) {
        const session = state.sessions.find((s) => s.id === subtask.activeSessionId);
        if (session) {
          session.status = "blocked";
          session.updatedAt = now;
          session.version++;
        }
      }

      store.save(state);

      const event = auditLog.append({
        projectId: state.project!.id,
        actor: req.actor,
        eventType: "create",
        recordType: "blocker",
        recordId: blocker.id,
        changes: [{ field: "description", previousValue: null, nextValue: req.description }],
        reason: req.reason,
      });

      return { ok: true, message: "Blocker added.", warnings: [], stateVersion: 1 };
    },

    "alfred.blocker.resolve": async (req: {
      blockerId: string;
      actor: string;
      reason?: string;
    }): Promise<CommandResponse | CommandError> => {
      const state = store.load();

      const blocker = state.blockers.find((b) => b.id === req.blockerId);
      if (!blocker) {
        return makeError(`Blocker '${req.blockerId}' not found.`, "NOT_FOUND", true, "Check the blocker id.");
      }

      if (blocker.status !== "open") {
        return makeError("Blocker is already resolved.", "INVALID_STATE", true, "No action needed.");
      }

      const now = new Date().toISOString();
      blocker.status = "resolved";
      blocker.resolvedAt = now;
      blocker.updatedAt = now;
      blocker.version++;

      // Unblock the subtask
      const subtask = state.subtasks.find((s) => s.id === blocker.subtaskId);
      if (subtask && subtask.status === "blocked") {
        subtask.status = "in-progress";
        subtask.updatedAt = now;
        subtask.version++;
      }

      // Unblock affected sessions
      for (const sid of blocker.affectedSessionIds) {
        const session = state.sessions.find((s) => s.id === sid);
        if (session && session.status === "blocked") {
          session.status = "active";
          session.updatedAt = now;
          session.version++;
        }
      }

      store.save(state);

      auditLog.append({
        projectId: state.project!.id,
        actor: req.actor,
        eventType: "update",
        recordType: "blocker",
        recordId: blocker.id,
        changes: [{ field: "status", previousValue: "open", nextValue: "resolved" }],
        reason: req.reason,
      });

      return { ok: true, message: "Blocker resolved.", warnings: [], stateVersion: 1 };
    },

    "alfred.next-action.set": async (req: {
      subtaskId?: string;
      action: string;
      owner: string;
      targetArtifactId?: string;
      actor: string;
      reason?: string;
    }): Promise<CommandResponse | CommandError> => {
      const state = store.load();

      const scan = scanValue(req.action);
      if (!scan.safe) {
        return makeError("Next action contains sensitive content.", "SECRET_REJECTED", true, "Remove secret-looking values.");
      }

      const now = new Date().toISOString();
      const nextAction: NextActionRecord = {
        id: nextId("next"),
        projectId: state.project!.id,
        subtaskId: req.subtaskId,
        action: req.action,
        owner: req.owner,
        targetArtifactId: req.targetArtifactId,
        status: "open",
        createdAt: now,
        updatedAt: now,
        version: 1,
      };

      state.nextActions.push(nextAction);
      state.project!.nextActionIds.push(nextAction.id);

      // Link to subtask if specified
      if (req.subtaskId) {
        const subtask = state.subtasks.find((s) => s.id === req.subtaskId);
        if (subtask) {
          subtask.nextActionId = nextAction.id;
          subtask.updatedAt = now;
          subtask.version++;
        }
      }

      store.save(state);

      auditLog.append({
        projectId: state.project!.id,
        actor: req.actor,
        eventType: "create",
        recordType: "nextAction",
        recordId: nextAction.id,
        changes: [{ field: "action", previousValue: null, nextValue: req.action }],
        reason: req.reason,
      });

      return { ok: true, message: "Next action set.", warnings: [], stateVersion: 1 };
    },
  };
}

