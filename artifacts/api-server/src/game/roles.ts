import type { RoleDefinition, RoleId } from "./types.js";

export const ROLE_REGISTRY: Record<RoleId, RoleDefinition> = {
  bystander: {
    id: "bystander",
    faction: "civilian",
    displayName: "Bystander",
    description:
      "An innocent civilian. You have no special powers but your vote matters. Use the night suspicion vote to share your instincts.",
    hasNightAction: false,
    hasMafiaKillVote: false,
    hasSilenceAction: false,
  },
  detective: {
    id: "detective",
    faction: "civilian",
    displayName: "Detective",
    description:
      "Each night, investigate one player to learn if they are Mafia or not. Keep your findings secret — the Mafia will silence you if they suspect.",
    hasNightAction: true,
    hasMafiaKillVote: false,
    hasSilenceAction: false,
  },
  nurse: {
    id: "nurse",
    faction: "civilian",
    displayName: "Nurse",
    description:
      "Each night, protect one player from being killed. If the Mafia targets your patient, they survive. You cannot protect yourself.",
    hasNightAction: true,
    hasMafiaKillVote: false,
    hasSilenceAction: false,
  },
  thug: {
    id: "thug",
    faction: "mafia",
    displayName: "Thug",
    description:
      "A Mafia enforcer. Vote each night with your crew to eliminate a civilian. Work together — you know who your allies are.",
    hasNightAction: false,
    hasMafiaKillVote: true,
    hasSilenceAction: false,
  },
  godfather: {
    id: "godfather",
    faction: "mafia",
    displayName: "Godfather",
    description:
      "The Mafia boss. Each night you silence one player, preventing them from voting in the next day elimination. You also vote with the crew on the kill target.",
    hasNightAction: true,
    hasMafiaKillVote: true,
    hasSilenceAction: true,
  },
};

export function getRole(id: RoleId): RoleDefinition {
  return ROLE_REGISTRY[id];
}
