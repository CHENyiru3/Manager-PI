import type { AgentSessionRecord, CompetingUpdate } from "../schemas/state.js";

export interface AgentAdapter {
  platform: "pi-native";
  normalizeSession(session: Partial<AgentSessionRecord>): Partial<AgentSessionRecord>;
  normalizeUpdate(update: Partial<CompetingUpdate>): Partial<CompetingUpdate>;
}

export function createPiNativeAdapter(): AgentAdapter {
  return {
    platform: "pi-native",

    normalizeSession(session) {
      return {
        ...session,
        platform: "pi-native",
        capabilities: session.capabilities ?? ["filesystem", "shell", "browser", "network"],
      };
    },

    normalizeUpdate(update) {
      return {
        ...update,
        actor: update.actor ?? "pi-native",
      };
    },
  };
}
