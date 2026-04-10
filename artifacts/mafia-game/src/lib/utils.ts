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
};

export function getRoleDisplayName(roleId: RoleId): string {
  return ROLE_DISPLAY_NAMES[roleId] ?? roleId;
}
