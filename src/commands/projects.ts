import type { StateStore } from "../services/state-store.js";
import { createEmptyState, stamp, timestamp } from "../services/state-store.js";
import type { AuditLog } from "../services/audit-log.js";
import { scanValue } from "../services/secret-scan.js";
import { createSituationView } from "../services/situation-view.js";
import type {
  ProjectInitRequest,
  ProjectInitResponse,
  ProjectStatusRequest,
  ProjectStatusResponse,
  CommandError,
} from "../schemas/contracts.js";

export function createProjectCommands(store: StateStore, auditLog: AuditLog) {
  function makeError(
    message: string,
    errorCode: string,
    recoverable: boolean,
    recoveryHint: string,
    warnings: string[] = [],
  ): CommandError {
    return {
      ok: false,
      message,
      warnings,
      stateVersion: 1,
      errorCode,
      recoverable,
      recoveryHint,
    };
  }

  return {
    "alfred.project.init": async (req: ProjectInitRequest): Promise<ProjectInitResponse | CommandError> => {
      const warnings: string[] = [];

      // Confirm required
      if (!req.confirm) {
        return makeError(
          "Project initialization requires confirmation. Set confirm: true.",
          "CONFIRM_REQUIRED",
          true,
          "Set confirm: true to proceed.",
        );
      }

      // Secret scan on project name
      const nameScan = scanValue(req.projectName, "projectName");
      if (!nameScan.safe) {
        return makeError(
          "Project name contains potentially sensitive content.",
          "SECRET_REJECTED",
          true,
          "Use a different project name without secret-like values.",
        );
      }

      // Don't overwrite existing state without confirmation
      if (store.exists() && !req.confirm) {
        return makeError(
          "Alfred state already exists. Reinitialization requires confirmation.",
          "STATE_EXISTS",
          true,
          "Set confirm: true to reinitialize.",
        );
      }

      const state = createEmptyState(req.projectName, req.rootPath);

      store.save(state);

      auditLog.append({
        projectId: state.project!.id,
        actor: req.actor,
        eventType: "create",
        recordType: "project",
        recordId: state.project!.id,
        changes: [
          { field: "name", previousValue: null, nextValue: req.projectName },
          { field: "rootPath", previousValue: null, nextValue: req.rootPath },
        ],
        reason: req.reason,
      });

      return {
        ok: true,
        projectId: state.project!.id,
        createdFiles: [store.statePath, `${store.stateDir}/audit.jsonl`],
        stateVersion: state.schemaVersion,
        message: "Alfred initialized project state.",
        warnings,
      };
    },

    "alfred.project.status": async (req: ProjectStatusRequest): Promise<ProjectStatusResponse | CommandError> => {
      if (!store.exists()) {
        return {
          ok: true,
          project: null,
          activeSubtasks: [],
          activeSessions: [],
          openBlockers: [],
          openConflicts: [],
          nextActions: [],
          staleArtifacts: [],
          stateVersion: 1,
          message: "No project initialized. Run alfred init first.",
          warnings: ["No Alfred state found."],
        };
      }

      const state = store.load();
      const view = createSituationView(state);

      const events = req.includeAuditTail
        ? auditLog.tail(req.includeAuditTail)
        : [];

      return {
        ok: true,
        project: view.project,
        activeSubtasks: view.activeSubtasks,
        activeSessions: view.activeSessions,
        openBlockers: view.openBlockers,
        openConflicts: view.openConflicts,
        nextActions: view.nextActions,
        staleArtifacts: view.staleArtifacts,
        stateVersion: state.schemaVersion,
        message: view.summary,
        warnings: view.warnings,
      };
    },
  };
}
