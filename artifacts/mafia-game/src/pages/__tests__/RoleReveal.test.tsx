import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { RoleReveal } from "../RoleReveal";
import { makeGameContextValue, mockRoomState, mockRole } from "@/test/mockGameContext";

vi.mock("wouter", () => ({
  useLocation: () => ["/role-reveal", vi.fn()],
}));

vi.mock("@/contexts/GameContext", () => ({
  useGame: vi.fn(),
}));

vi.mock("@/lib/socket", () => ({ getSocket: vi.fn() }));
vi.mock("@/lib/audio", () => ({
  playNightStart: vi.fn(),
  playDayStart: vi.fn(),
  playElimination: vi.fn(),
  playGameEnd: vi.fn(),
}));

import { useGame } from "@/contexts/GameContext";

const mockUseGame = vi.mocked(useGame);

beforeEach(() => {
  mockUseGame.mockReturnValue(
    makeGameContextValue({
      roomState: mockRoomState({ phase: "role-reveal" }),
      myRole: mockRole(),
      playerId: "player-1",
    }) as ReturnType<typeof useGame>
  );
});

describe("RoleReveal", () => {
  it("shows loading state when myRole is null", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({ myRole: null }) as ReturnType<typeof useGame>
    );
    render(<RoleReveal />);
    expect(screen.getByText(/receiving your role/i)).toBeInTheDocument();
  });

  it("renders the role name when myRole is available", () => {
    render(<RoleReveal />);
    expect(screen.getByText("Bystander")).toBeInTheDocument();
  });

  it("shows the 'Memorise your role' instruction", () => {
    render(<RoleReveal />);
    expect(screen.getByText(/memorise your role/i)).toBeInTheDocument();
  });

  it("shows a night countdown timer", () => {
    render(<RoleReveal />);
    expect(screen.getByText(/night begins in/i)).toBeInTheDocument();
  });

  it("renders a detective role correctly", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({ phase: "role-reveal" }),
        myRole: mockRole({
          roleId: "detective",
          roleName: "Detective",
          roleDescription: "Investigate one player each night.",
          faction: "civilian",
        }),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<RoleReveal />);
    expect(screen.getByText("Detective")).toBeInTheDocument();
  });

  it("renders a mafia role correctly", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({ phase: "role-reveal" }),
        myRole: mockRole({
          roleId: "godfather",
          roleName: "Godfather",
          roleDescription: "Lead the mafia.",
          faction: "mafia",
          mafiaTeammates: [{ id: "player-2", name: "Bob" }],
        }),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<RoleReveal />);
    expect(screen.getByText("Godfather")).toBeInTheDocument();
  });

  it("shows Roles in Play section when not in mystery mode and activeRoles are set", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "role-reveal",
          mysteryMode: false,
          activeRoles: [
            { roleId: "bystander", count: 3 },
            { roleId: "detective", count: 1 },
            { roleId: "thug", count: 2 },
          ],
        }),
        myRole: mockRole(),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<RoleReveal />);
    expect(screen.getByText(/roles in play/i)).toBeInTheDocument();
  });

  it("does not show Roles in Play when in mystery mode", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "role-reveal",
          mysteryMode: true,
          activeRoles: [{ roleId: "bystander", count: 6 }],
        }),
        myRole: mockRole(),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<RoleReveal />);
    expect(screen.queryByText(/roles in play/i)).not.toBeInTheDocument();
  });
});
