import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { NightPhase } from "../NightPhase";
import { makeGameContextValue, mockRoomState, mockRole } from "@/test/mockGameContext";

vi.mock("wouter", () => ({
  useLocation: () => ["/night", vi.fn()],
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

const nightRoomState = mockRoomState({
  phase: "night",
  round: 1,
  nightProgress: { submitted: 2, total: 6 },
});

beforeEach(() => {
  mockUseGame.mockReturnValue(
    makeGameContextValue({
      roomState: nightRoomState,
      myRole: mockRole(),
      playerId: "player-1",
    }) as ReturnType<typeof useGame>
  );
});

describe("NightPhase", () => {
  it("shows reconnecting state when myRole is null", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: nightRoomState,
        myRole: null,
      }) as ReturnType<typeof useGame>
    );
    render(<NightPhase />);
    expect(screen.getByText(/reconnecting/i)).toBeInTheDocument();
  });

  it("renders null when roomState is null", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({ roomState: null }) as ReturnType<typeof useGame>
    );
    const { container } = render(<NightPhase />);
    expect(container.firstChild).toBeNull();
  });

  it("renders night round header when alive with a role", () => {
    render(<NightPhase />);
    expect(screen.getByText(/round 1/i)).toBeInTheDocument();
  });

  it("shows 'Night Falls' label", () => {
    render(<NightPhase />);
    expect(screen.getByText(/night falls/i)).toBeInTheDocument();
  });

  it("shows suspicion vote action button", () => {
    render(<NightPhase />);
    expect(screen.getByText(/suspicion vote/i)).toBeInTheDocument();
  });

  it("shows dead observer view when player is eliminated", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "night",
          round: 1,
          players: [
            { id: "host-1", name: "Host", isAlive: true, isSilenced: false, isConnected: true, isHost: true },
            { id: "player-1", name: "Alice", isAlive: false, isSilenced: false, isConnected: true, isHost: false },
            { id: "player-2", name: "Bob", isAlive: true, isSilenced: false, isConnected: true, isHost: false },
            { id: "player-3", name: "Carol", isAlive: true, isSilenced: false, isConnected: true, isHost: false },
            { id: "player-4", name: "Dave", isAlive: true, isSilenced: false, isConnected: true, isHost: false },
            { id: "player-5", name: "Eve", isAlive: true, isSilenced: false, isConnected: true, isHost: false },
          ],
        }),
        myRole: mockRole(),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<NightPhase />);
    expect(screen.getAllByText(/eliminated/i).length).toBeGreaterThan(0);
  });

  it("shows detective investigate button for detective role", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: nightRoomState,
        myRole: mockRole({ roleId: "detective", roleName: "Detective", faction: "civilian" }),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<NightPhase />);
    expect(screen.getByText(/investigate/i)).toBeInTheDocument();
  });

  it("shows mafia kill vote button for mafia player", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: nightRoomState,
        myRole: mockRole({ roleId: "thug", roleName: "Thug", faction: "mafia", mafiaTeammates: [] }),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<NightPhase />);
    expect(screen.getByText(/kill vote/i)).toBeInTheDocument();
  });
});
