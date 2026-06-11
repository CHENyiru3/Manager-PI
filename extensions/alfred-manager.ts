/**
 * Alfred Manager Pi Extension
 *
 * Exposes Alfred project-coordination commands as Pi extension resources.
 * All state logic lives in src/ and is platform-agnostic — Claude, Codex,
 * and Pi-native sessions share the same schemas and storage.
 *
 * @package manager-pi
 */
import { createAlfred } from "../dist/index.js";

import type {
  ProjectInitRequest,
  ProjectInitResponse,
  ProjectStatusRequest,
  ProjectStatusResponse,
  SubtaskUpsertRequest,
  SubtaskUpsertResponse,
  SessionRegisterRequest,
  SessionRegisterResponse,
  SessionUpdateRequest,
  SessionUpdateResponse,
  ArtifactRefreshRequest,
  ArtifactRefreshResponse,
  ConflictResolveRequest,
  ConflictResolveResponse,
  AuditListRequest,
  AuditListResponse,
  CommandError,
} from "../src/schemas/contracts.js";

// ─── Extension Definition ─────────────────────────────────────────────────────

const extension = {
  name: "alfred-manager",
  description:
    "Alfred project and subtask manager. Coordinates work across Claude, Codex, and Pi-native sessions.",
  version: "0.1.0",

  /**
   * Initialize extension with project-root context.
   * Called once by the Pi agent host when the extension is loaded.
   */
  activate(projectRoot: string) {
    const { commands } = createAlfred(projectRoot);

    return {
      commands: {
        // ── Project ──────────────────────────────────────────────

        "alfred.project.init": (
          req: ProjectInitRequest,
        ): Promise<ProjectInitResponse | CommandError> =>
          commands["alfred.project.init"](req),

        "alfred.project.status": (
          req: ProjectStatusRequest,
        ): Promise<ProjectStatusResponse | CommandError> =>
          commands["alfred.project.status"](req),

        // ── Subtask ──────────────────────────────────────────────

        "alfred.subtask.upsert": (
          req: SubtaskUpsertRequest,
        ): Promise<SubtaskUpsertResponse | CommandError> =>
          commands["alfred.subtask.upsert"](req),

        // ── Session ──────────────────────────────────────────────

        "alfred.session.register": (
          req: SessionRegisterRequest,
        ): Promise<SessionRegisterResponse | CommandError> =>
          commands["alfred.session.register"](req),

        "alfred.session.update": (
          req: SessionUpdateRequest,
        ): Promise<SessionUpdateResponse | CommandError> =>
          commands["alfred.session.update"](req),

        // ── Artifact ─────────────────────────────────────────────

        "alfred.artifact.refresh": (
          req: ArtifactRefreshRequest,
        ): Promise<ArtifactRefreshResponse | CommandError> =>
          commands["alfred.artifact.refresh"](req),

        // ── Conflict & Audit ─────────────────────────────────────

        "alfred.conflict.resolve": (
          req: ConflictResolveRequest,
        ): Promise<ConflictResolveResponse | CommandError> =>
          commands["alfred.conflict.resolve"](req),

        "alfred.audit.list": (
          req: AuditListRequest,
        ): Promise<AuditListResponse | CommandError> =>
          commands["alfred.audit.list"](req),
      },
    };
  },
};

export default extension;
