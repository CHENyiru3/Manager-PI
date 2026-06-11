import type { ManagerPiState } from "../schemas/state.js";

export interface SituationView {
  summary: string;
  project: unknown;
  activeSubtasks: unknown[];
  activeSessions: unknown[];
  openBlockers: unknown[];
  openConflicts: unknown[];
  nextActions: unknown[];
  staleArtifacts: unknown[];
  warnings: string[];
}

export function createSituationView(state: ManagerPiState): SituationView {
  const project = state.project;

  if (!project) {
    return {
      summary: "No project initialized. Run 'alfred init' first.",
      project: null,
      activeSubtasks: [],
      activeSessions: [],
      openBlockers: [],
      openConflicts: [],
      nextActions: [],
      staleArtifacts: [],
      warnings: ["No project state found."],
    };
  }

  const activeSubtasks = state.subtasks.filter(
    (s) => s.status !== "archived" && s.status !== "done",
  );
  const activeSessions = state.sessions.filter(
    (s) => s.status === "active" || s.status === "blocked",
  );
  const openBlockers = state.blockers.filter((b) => b.status === "open");
  const openConflicts = state.conflicts.filter((c) => c.status === "open");
  const openNextActions = state.nextActions.filter((n) => n.status === "open");
  const staleArtifacts = state.sharedArtifacts.filter(
    (a) => a.freshness === "changed" || a.freshness === "missing",
  );

  const warnings: string[] = [];

  for (const subtask of activeSubtasks) {
    if (
      subtask.status === "in-progress" &&
      subtask.governingArtifactIds.length === 0
    ) {
      warnings.push(
        `Subtask '${subtask.id}' is in-progress but has no governing artifacts. ` +
          `Recommend linking or creating a spec, plan, or tasks artifact before implementation work continues.`,
      );
    }
    if (subtask.status === "done" && subtask.blockerIds.length > 0) {
      warnings.push(
        `Subtask '${subtask.id}' is done but still has open blockers.`,
      );
    }

    // Check each governing artifact for freshness
    for (const gaid of subtask.governingArtifactIds) {
      const ga = state.sharedArtifacts.find((a) => a.id === gaid);
      if (!ga) {
        warnings.push(
          `Subtask '${subtask.id}' references governing artifact '${gaid}' which does not exist.`,
        );
      } else if (ga.freshness === "missing") {
        warnings.push(
          `Subtask '${subtask.id}': governing artifact '${ga.path}' is missing. ` +
            `Recommend restoring or replacing the artifact.`,
        );
      } else if (ga.freshness === "changed") {
        warnings.push(
          `Subtask '${subtask.id}': governing artifact '${ga.path}' has changed. ` +
            `Affected sessions may need context review.`,
        );
      }
    }
  }

  // Stale session warnings
  const staleSessions = state.sessions.filter((s) => s.status === "stale");
  for (const ss of staleSessions) {
    warnings.push(
      `Session '${ss.id}' is stale — its governing artifacts may have changed. ` +
        `Recommend context review before proceeding.`,
    );
  }

  for (const artifact of staleArtifacts) {
    warnings.push(
      `Artifact '${artifact.path}' is ${artifact.freshness}.`,
    );
  }

  return {
    summary: `Project: ${project.name} — ${activeSubtasks.length} active subtask(s), ${activeSessions.length} active session(s), ${openBlockers.length} blocker(s), ${openConflicts.length} conflict(s).`,
    project,
    activeSubtasks,
    activeSessions,
    openBlockers,
    openConflicts,
    nextActions: openNextActions,
    staleArtifacts,
    warnings,
  };
}
