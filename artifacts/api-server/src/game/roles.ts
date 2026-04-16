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
  priest: {
    id: "priest",
    faction: "civilian",
    displayName: "Priest",
    description:
      "Each night, choose to either Kill a target (eliminated like a Mafia kill, your identity stays hidden) or Investigate a target (learn their faction; they are told they were investigated). If blocked or seduced, your action is discarded.",
    hasNightAction: true,
    hasMafiaKillVote: false,
    hasSilenceAction: false,
    hasPriestAction: true,
  },
  judge: {
    id: "judge",
    faction: "civilian",
    displayName: "Judge",
    description:
      "Each night, investigate one player to learn their faction (same as Detective). During the day, your elimination vote counts as two votes — silently. If silenced, you cannot vote at all.",
    hasNightAction: true,
    hasMafiaKillVote: false,
    hasSilenceAction: false,
    hasJudgeInvestigate: true,
  },
  sheriff: {
    id: "sheriff",
    faction: "civilian",
    displayName: "Sheriff",
    description:
      "Each night, choose one player to kill. They are eliminated at the end of the night. You cannot kill yourself. If blocked or seduced, the kill is discarded.",
    hasNightAction: true,
    hasMafiaKillVote: false,
    hasSilenceAction: false,
    hasKillAction: true,
  },
  bodyguard: {
    id: "bodyguard",
    faction: "civilian",
    displayName: "Bodyguard",
    description:
      "Each night, protect one player. If the Mafia targets your ward, you die in their place and they survive. You cannot protect yourself. If blocked or seduced, the protection is discarded.",
    hasNightAction: true,
    hasMafiaKillVote: false,
    hasSilenceAction: false,
    hasBodyguardAction: true,
  },
  vixen: {
    id: "vixen",
    faction: "civilian",
    displayName: "Vixen",
    description:
      "Each night, seduce one player. Their night ability is discarded and they cannot be killed that night. The seduced player is told the next day. If the Vixen is blocked, the seduction fails.",
    hasNightAction: true,
    hasMafiaKillVote: false,
    hasSilenceAction: false,
    hasSeduce: true,
  },
  hypnotist: {
    id: "hypnotist",
    faction: "civilian",
    displayName: "Hypnotist",
    description:
      "Each night, hypnotize one player. During the next day vote, their vote is silently replaced by a copy of your vote. They are told the next day. If blocked or seduced, the hypnosis fails.",
    hasNightAction: true,
    hasMafiaKillVote: false,
    hasSilenceAction: false,
    hasHypnotize: true,
  },
  journalist: {
    id: "journalist",
    faction: "civilian",
    displayName: "Journalist",
    description:
      "Each night, choose two players to research. You learn whether they are on the same team (both civilian or both mafia) — a boolean result only. If blocked or seduced, the research is discarded.",
    hasNightAction: true,
    hasMafiaKillVote: false,
    hasSilenceAction: false,
    hasJournalistAction: true,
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
  thief: {
    id: "thief",
    faction: "mafia",
    displayName: "Thief",
    description:
      "Each night, choose one player to block. Their night role ability is discarded. The blocked player is told the next day. You also participate in the Mafia kill vote.",
    hasNightAction: true,
    hasMafiaKillVote: true,
    hasSilenceAction: false,
    hasBlockAction: true,
  },
  lawyer: {
    id: "lawyer",
    faction: "mafia",
    displayName: "Lawyer",
    description:
      "Each night, investigate one player to learn their exact role (e.g. \"Detective\"). Result is private to you. Snitch masking applies if the target was badmouthed. You also participate in the Mafia kill vote.",
    hasNightAction: true,
    hasMafiaKillVote: true,
    hasSilenceAction: false,
    hasLawyerInvestigate: true,
  },
  snitch: {
    id: "snitch",
    faction: "mafia",
    displayName: "Snitch",
    description:
      "Each night, choose one player to badmouth. Any investigation targeting that player returns 'Mafia Thug' instead of their real identity. You also participate in the Mafia kill vote.",
    hasNightAction: true,
    hasMafiaKillVote: true,
    hasSilenceAction: false,
    hasBadmouth: true,
  },
};

export function getRole(id: RoleId): RoleDefinition {
  return ROLE_REGISTRY[id];
}
