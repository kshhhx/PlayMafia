import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { RoleId } from "@/types";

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

export function getRoleDisplayName(roleId: RoleId): string {
  return ROLE_DISPLAY_NAMES[roleId] ?? roleId;
}
