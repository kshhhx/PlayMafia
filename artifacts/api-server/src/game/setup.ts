import type { RoleId } from "./types.js";

export const FIXED_SETUP: Record<number, RoleId[]> = {
  6: ["bystander", "bystander", "bystander", "detective", "thug", "thug"],
  7: [
    "bystander",
    "bystander",
    "bystander",
    "detective",
    "nurse",
    "thug",
    "thug",
  ],
  8: [
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "detective",
    "nurse",
    "thug",
    "godfather",
  ],
  9: [
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "detective",
    "nurse",
    "thug",
    "thug",
  ],
  10: [
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "detective",
    "nurse",
    "thug",
    "thug",
    "godfather",
  ],
  11: [
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "detective",
    "nurse",
    "thug",
    "thug",
    "godfather",
  ],
  12: [
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "detective",
    "nurse",
    "thug",
    "thug",
    "thug",
    "godfather",
  ],
};

export function getRoleSetup(playerCount: number): RoleId[] | null {
  return FIXED_SETUP[playerCount] ?? null;
}

export function shuffleArray<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

export function generateSessionId(): string {
  return crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
}
