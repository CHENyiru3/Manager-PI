import type { AgentSessionRecord, CompetingUpdate } from "../schemas/state.js";

export interface AgentAdapter {
  platform: "codex";
  normalizeSession(session: Partial<AgentSessionRecord>): Partial<AgentSessionRecord>;
  normalizeUpdate(update: Partial<CompetingUpdate>): Partial<CompetingUpdate>;
}

export function createCodexAdapter(): AgentAdapter {
  return {
    platform: "codex",

    normalizeSession(session) {
      return {
        ...session,
        platform: "codex",
        capabilities: session.capabilities ?? ["filesystem", "shell"],
      };
    },

    normalizeUpdate(update) {
      return {
        ...update,
        actor: update.actor ?? "codex",
      };
    },
  };
}
