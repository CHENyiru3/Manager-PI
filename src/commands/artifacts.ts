import { existsSync, statSync } from "node:fs";
import { resolve, relative } from "node:path";
import type { StateStore } from "../services/state-store.js";
import type { AuditLog } from "../services/audit-log.js";
import { nextId } from "../services/state-store.js";
import type {
  ArtifactRefreshRequest,
  ArtifactRefreshResponse,
  CommandError,
} from "../schemas/contracts.js";
import type { SharedArtifactRecord, SpecArtifactRecord, ArtifactKind } from "../schemas/state.js";

// ─── Fingerprinting ───────────────────────────────────────────────────────────

function fingerprint(path: string): string | null {
  try {
    const stat = statSync(path);
    return `${stat.mtimeMs}:${stat.size}`;
  } catch {
    return null;
  }
}

function inferKind(path: string): ArtifactKind {
  const name = path.toLowerCase();
  if (name.includes("spec.md") || name.endsWith("/spec.md")) return "spec";
  if (name.includes("plan.md") || name.endsWith("/plan.md")) return "plan";
  if (name.includes("tasks.md") || name.endsWith("/tasks.md")) return "tasks";
  if (name.includes("checklist")) return "checklist";
  if (name.includes("research.md")) return "research";
  if (name.includes("data-model.md")) return "data-model";
  if (name.includes("quickstart.md")) return "quickstart";
  if (name.includes("contract")) return "contract";
  if (name.match(/\.(ts|tsx|js|jsx|py|go|rs|java)$/)) return "source";
  if (name.match(/\.(md|txt|rst)$/)) return "docs";
  return "other";
}

export function createArtifactCommands(store: StateStore, auditLog: AuditLog) {
  function makeError(
    msg: string, code: string, rec: boolean, hint: string, w: string[] = [],
  ): CommandError {
    return { ok: false, message: msg, warnings: w, stateVersion: 1, errorCode: code, recoverable: rec, recoveryHint: hint };
  }

  return {
    "alfred.artifact.refresh": async (
      req: ArtifactRefreshRequest,
    ): Promise<ArtifactRefreshResponse | CommandError> => {
      const state = store.load();
      const projectRoot = state.project?.rootPath ?? process.cwd();
      const changed: string[] = [];
      const missing: string[] = [];
      const current: string[] = [];
      const affectedSessions: string[] = [];

      for (const p of req.paths) {
        // Path must stay inside project root
        if (p.includes("..")) {
          return makeError(
            `Path '${p}' escapes project root.`, "PATH_ESCAPE", true,
            "Artifact paths must stay inside the project root.",
          );
        }

        const absolutePath = resolve(projectRoot, p);
        const fp = fingerprint(absolutePath);

        if (fp === null) {
          missing.push(p);
          // Mark existing record as missing
          const existing = state.sharedArtifacts.find((a) => a.path === p);
          if (existing) {
            existing.freshness = "missing";
            existing.lastKnownFingerprint = undefined;
            existing.updatedAt = new Date().toISOString();
            existing.version++;
          }
          continue;
        }

        const existing = state.sharedArtifacts.find((a) => a.path === p);

        if (existing) {
          if (existing.lastKnownFingerprint && existing.lastKnownFingerprint !== fp) {
            // Artifact changed — mark affected sessions stale
            changed.push(p);
            existing.freshness = "changed";
            existing.lastKnownFingerprint = fp;
            existing.updatedAt = new Date().toISOString();
            existing.version++;

            // Find subtasks governed by this artifact
            for (const subtask of state.subtasks) {
              if (subtask.governingArtifactIds.includes(existing.id)) {
                if (subtask.activeSessionId) {
                  affectedSessions.push(subtask.activeSessionId);
                }
              }
            }

            // Mark those sessions as stale
            for (const sid of affectedSessions) {
              const session = state.sessions.find((s) => s.id === sid);
              if (session && session.status === "active") {
                session.status = "stale";
                session.lastSeenAt = new Date().toISOString();
                session.version++;

                auditLog.append({
                  projectId: state.project!.id,
                  actor: req.actor,
                  eventType: "update",
                  recordType: "session",
                  recordId: sid,
                  changes: [
                    { field: "status", previousValue: "active", nextValue: "stale" },
                  ],
                  reason: `Governing artifact '${p}' changed.`,
                });
              }
            }
          } else {
            // Unchanged
            existing.freshness = "current";
            existing.lastKnownFingerprint = fp;
            existing.updatedAt = new Date().toISOString();
            existing.version++;
            current.push(p);
          }
        } else {
          // New artifact — register it
          const now = new Date().toISOString();
          const id = `artifact_${p.replace(/[^a-zA-Z0-9-_]/g, "_")}`;
          const kind = inferKind(p);

          const artifact: SharedArtifactRecord = {
            id,
            projectId: state.project!.id,
            path: p,
            kind,
            linkedSubtaskIds: [],
            lastKnownFingerprint: fp,
            freshness: "current",
            authority: "unknown",
            conflictIds: [],
            createdAt: now,
            updatedAt: now,
            version: 1,
          };

          state.sharedArtifacts.push(artifact);
          state.project!.sharedArtifactIds.push(artifact.id);

          // Also create a SpecArtifactRecord if it looks like a Spec Kit artifact
          if (["spec", "plan", "tasks", "checklist", "research", "data-model", "quickstart", "contract"].includes(kind)) {
            const specArtifact: SpecArtifactRecord = {
              id: `spec_${p.replace(/[^a-zA-Z0-9-_]/g, "_")}`,
              featureId: "001-manager-pi-package", // default — can be refined later
              path: p,
              kind: kind as SpecArtifactRecord["kind"],
              reviewStatus: "current",
              linkedSubtaskIds: [],
              lastKnownFingerprint: fp,
              createdAt: now,
              updatedAt: now,
              version: 1,
            };
            state.specArtifacts.push(specArtifact);
          }

          current.push(p);

          auditLog.append({
            projectId: state.project!.id,
            actor: req.actor,
            eventType: "create",
            recordType: "sharedArtifact",
            recordId: id,
            changes: [{ field: "path", previousValue: null, nextValue: p }],
            reason: req.reason,
          });
        }
      }

      store.save(state);

      return {
        ok: true,
        changed,
        missing,
        current,
        affectedSessions: [...new Set(affectedSessions)],
        stateVersion: 1,
        message: `Refreshed ${req.paths.length} artifact(s): ${current.length} current, ${changed.length} changed, ${missing.length} missing.`,
        warnings: missing.length > 0
          ? [`${missing.length} artifact(s) missing: ${missing.join(", ")}`]
          : [],
      };
    },
  };
}
