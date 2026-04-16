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
  13: [
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "detective",
    "nurse",
    "bodyguard",
    "judge",
    "thug",
    "thug",
    "godfather",
    "snitch",
  ],
  14: [
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "detective",
    "nurse",
    "bodyguard",
    "judge",
    "sheriff",
    "thug",
    "thug",
    "godfather",
    "snitch",
  ],
  15: [
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "detective",
    "nurse",
    "bodyguard",
    "judge",
    "sheriff",
    "vixen",
    "thug",
    "thug",
    "godfather",
    "snitch",
  ],
  // 16: +hypnotist (civ). bystander×5, thug×2. 12 civ + 4 mafia = 16.
  16: [
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "detective",
    "nurse",
    "bodyguard",
    "judge",
    "sheriff",
    "vixen",
    "hypnotist",
    "thug",
    "thug",
    "godfather",
    "snitch",
  ],
  // 17: +priest (civ). bystander×5, thug×2. 13 civ + 4 mafia = 17.
  17: [
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "detective",
    "nurse",
    "bodyguard",
    "judge",
    "sheriff",
    "vixen",
    "hypnotist",
    "priest",
    "thug",
    "thug",
    "godfather",
    "snitch",
  ],
  // 18: journalist (civ) introduced — replaces 1 bystander.
  //     thief (mafia) introduced — added as 5th mafia, thug×2 maintained.
  //     bystander×4, thug×2. 13 civ + 5 mafia = 18.
  18: [
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "detective",
    "nurse",
    "bodyguard",
    "judge",
    "sheriff",
    "vixen",
    "hypnotist",
    "priest",
    "journalist",
    "thug",
    "thug",
    "godfather",
    "snitch",
    "thief",
  ],
  // 19: +lawyer (6th mafia). bystander×4, thug×2. 13 civ + 6 mafia = 19.
  19: [
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "detective",
    "nurse",
    "bodyguard",
    "judge",
    "sheriff",
    "vixen",
    "hypnotist",
    "priest",
    "journalist",
    "thug",
    "thug",
    "godfather",
    "snitch",
    "thief",
    "lawyer",
  ],
  // 20: +bystander. bystander×5, thug×2. 14 civ + 6 mafia = 20.
  20: [
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "bystander",
    "detective",
    "nurse",
    "bodyguard",
    "judge",
    "sheriff",
    "vixen",
    "hypnotist",
    "priest",
    "journalist",
    "thug",
    "thug",
    "godfather",
    "snitch",
    "thief",
    "lawyer",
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
