import type { AgentSessionRecord, CompetingUpdate } from "../schemas/state.js";

export interface AgentAdapter {
  platform: "claude";
  normalizeSession(session: Partial<AgentSessionRecord>): Partial<AgentSessionRecord>;
  normalizeUpdate(update: Partial<CompetingUpdate>): Partial<CompetingUpdate>;
}

export function createClaudeAdapter(): AgentAdapter {
  return {
    platform: "claude",

    normalizeSession(session) {
      return {
        ...session,
        platform: "claude",
        capabilities: session.capabilities ?? ["filesystem", "shell", "browser"],
      };
    },

    normalizeUpdate(update) {
      return {
        ...update,
        actor: update.actor ?? "claude",
      };
    },
  };
}
