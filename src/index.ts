import { createProjectCommands } from "./commands/projects.js";
import { createSubtaskCommands } from "./commands/subtasks.js";
import { createSessionCommands } from "./commands/sessions.js";
import { createArtifactCommands } from "./commands/artifacts.js";
import { createConflictCommands } from "./commands/conflicts.js";
import { createStateStore } from "./services/state-store.js";
import { createAuditLog } from "./services/audit-log.js";
import { createSituationView } from "./services/situation-view.js";
import { scanValue, redactSecrets } from "./services/secret-scan.js";

export function createAlfred(projectRoot: string) {
  const store = createStateStore(projectRoot);
  const auditLog = createAuditLog(projectRoot);

  const projectCommands = createProjectCommands(store, auditLog);
  const subtaskCommands = createSubtaskCommands(store, auditLog);
  const sessionCommands = createSessionCommands(store, auditLog);
  const artifactCommands = createArtifactCommands(store, auditLog);
  const conflictCommands = createConflictCommands(store, auditLog);

  return {
    commands: {
      ...projectCommands,
      ...subtaskCommands,
      ...sessionCommands,
      ...artifactCommands,
      ...conflictCommands,
    },
    store,
    auditLog,
  };
}

export {
  createProjectCommands,
  createSubtaskCommands,
  createSessionCommands,
  createArtifactCommands,
  createConflictCommands,
  createStateStore,
  createAuditLog,
  createSituationView,
  scanValue,
  redactSecrets,
};
