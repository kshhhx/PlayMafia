import { describe, it, expect } from "vitest";
import { cn, getRoleDisplayName, getRoleFaction } from "../utils";

describe("cn", () => {
  it("returns a single class unchanged", () => {
    expect(cn("foo")).toBe("foo");
  });

  it("merges multiple classes", () => {
    expect(cn("a", "b", "c")).toBe("a b c");
  });

  it("resolves tailwind conflicts (last wins)", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
  });

  it("ignores falsy values", () => {
    expect(cn("a", false, undefined, null, "b")).toBe("a b");
  });
});

describe("getRoleDisplayName", () => {
  it("returns the display name for known civilian roles", () => {
    expect(getRoleDisplayName("bystander")).toBe("Bystander");
    expect(getRoleDisplayName("detective")).toBe("Detective");
    expect(getRoleDisplayName("nurse")).toBe("Nurse");
    expect(getRoleDisplayName("priest")).toBe("Priest");
    expect(getRoleDisplayName("judge")).toBe("Judge");
    expect(getRoleDisplayName("sheriff")).toBe("Sheriff");
    expect(getRoleDisplayName("bodyguard")).toBe("Bodyguard");
    expect(getRoleDisplayName("vixen")).toBe("Vixen");
    expect(getRoleDisplayName("hypnotist")).toBe("Hypnotist");
    expect(getRoleDisplayName("journalist")).toBe("Journalist");
  });

  it("returns the display name for known mafia roles", () => {
    expect(getRoleDisplayName("thug")).toBe("Thug");
    expect(getRoleDisplayName("godfather")).toBe("Godfather");
    expect(getRoleDisplayName("thief")).toBe("Thief");
    expect(getRoleDisplayName("lawyer")).toBe("Lawyer");
    expect(getRoleDisplayName("snitch")).toBe("Snitch");
  });
});

describe("getRoleFaction", () => {
  it("returns 'civilian' for civilian roles", () => {
    const civilianRoles = [
      "bystander",
      "detective",
      "nurse",
      "priest",
      "judge",
      "sheriff",
      "bodyguard",
      "vixen",
      "hypnotist",
      "journalist",
    ] as const;

    for (const role of civilianRoles) {
      expect(getRoleFaction(role)).toBe("civilian");
    }
  });

  it("returns 'mafia' for mafia roles", () => {
    const mafiaRoles = [
      "thug",
      "godfather",
      "thief",
      "lawyer",
      "snitch",
    ] as const;

    for (const role of mafiaRoles) {
      expect(getRoleFaction(role)).toBe("mafia");
    }
  });
});
