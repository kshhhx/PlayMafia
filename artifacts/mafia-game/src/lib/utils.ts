import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { RoleId, Faction } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const ROLE_DISPLAY_NAMES: Record<RoleId, string> = {
  bystander: "Bystander",
  detective: "Detective",
  nurse: "Nurse",
  thug: "Thug",
  godfather: "Godfather",
  priest: "Priest",
  judge: "Judge",
  sheriff: "Sheriff",
  bodyguard: "Bodyguard",
  vixen: "Vixen",
  hypnotist: "Hypnotist",
  journalist: "Journalist",
  thief: "Thief",
  lawyer: "Lawyer",
  snitch: "Snitch",
};

const ROLE_FACTIONS: Record<RoleId, Faction> = {
  bystander: "civilian",
  detective: "civilian",
  nurse: "civilian",
  priest: "civilian",
  judge: "civilian",
  sheriff: "civilian",
  bodyguard: "civilian",
  vixen: "civilian",
  hypnotist: "civilian",
  journalist: "civilian",
  thug: "mafia",
  godfather: "mafia",
  thief: "mafia",
  lawyer: "mafia",
  snitch: "mafia",
};

export function getRoleDisplayName(roleId: RoleId): string {
  return ROLE_DISPLAY_NAMES[roleId] ?? roleId;
}

export function getRoleFaction(roleId: RoleId): Faction {
  return ROLE_FACTIONS[roleId] ?? "civilian";
}
