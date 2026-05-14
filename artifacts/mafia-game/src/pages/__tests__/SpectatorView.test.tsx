import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SpectatorView } from "../SpectatorView";
import { makeGameContextValue, mockRoomState } from "@/test/mockGameContext";

const mockNavigate = vi.fn();

vi.mock("wouter", () => ({
  useLocation: () => ["/spectate", mockNavigate],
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

const spectatorRoomState = mockRoomState({
  phase: "day",
  round: 2,
  code: "XYZ99",
});

beforeEach(() => {
  mockNavigate.mockReset();
  mockUseGame.mockReturnValue(
    makeGameContextValue({
      roomState: spectatorRoomState,
      spectatorName: "Observer",
      isSpectator: true,
      leaveRoom: vi.fn(),
    }) as ReturnType<typeof useGame>
  );
});

describe("SpectatorView", () => {
  it("renders null and navigates home when roomState is null", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({ roomState: null, spectatorName: "Observer" }) as ReturnType<typeof useGame>
    );
    const { container } = render(<SpectatorView />);
    expect(container.firstChild).toBeNull();
    expect(mockNavigate).toHaveBeenCalledWith("/");
  });

  it("shows the spectator name badge", () => {
    render(<SpectatorView />);
    expect(screen.getByText(/watching as observer/i)).toBeInTheDocument();
  });

  it("shows the room code", () => {
    render(<SpectatorView />);
    expect(screen.getByText("XYZ99")).toBeInTheDocument();
  });

  it("shows the correct phase label for 'day' phase", () => {
    render(<SpectatorView />);
    expect(screen.getByText(/day 2/i)).toBeInTheDocument();
  });

  it("shows 'Night X' label during night phase", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({ phase: "night", round: 3 }),
        spectatorName: "Watcher",
        isSpectator: true,
      }) as ReturnType<typeof useGame>
    );
    render(<SpectatorView />);
    expect(screen.getByText(/night 3/i)).toBeInTheDocument();
  });

  it("shows 'Game Over' label during end phase", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({ phase: "end", winner: "mafia" }),
        spectatorName: "Watcher",
        isSpectator: true,
      }) as ReturnType<typeof useGame>
    );
    render(<SpectatorView />);
    expect(screen.getAllByText(/game over/i).length).toBeGreaterThan(0);
  });

  it("shows 'Game is paused' when paused", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({ phase: "day", round: 1, paused: true }),
        spectatorName: "Watcher",
        isSpectator: true,
      }) as ReturnType<typeof useGame>
    );
    render(<SpectatorView />);
    expect(screen.getByText(/game is paused/i)).toBeInTheDocument();
  });

  it("shows alive and eliminated player lists", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "day",
          round: 1,
          players: [
            { id: "host-1", name: "Host", isAlive: true, isSilenced: false, isConnected: true, isHost: true },
            { id: "player-1", name: "Alice", isAlive: true, isSilenced: false, isConnected: true, isHost: false },
            { id: "player-2", name: "Bob", isAlive: false, isSilenced: false, isConnected: true, isHost: false },
          ],
        }),
        spectatorName: "Watcher",
        isSpectator: true,
      }) as ReturnType<typeof useGame>
    );
    render(<SpectatorView />);
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
  });

  it("shows night actions progress during night phase", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "night",
          round: 1,
          nightProgress: { submitted: 3, total: 5 },
        }),
        spectatorName: "Watcher",
        isSpectator: true,
      }) as ReturnType<typeof useGame>
    );
    render(<SpectatorView />);
    expect(screen.getByText(/3 \/ 5 submitted/i)).toBeInTheDocument();
  });

  it("shows elimination event during elimination phase", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "elimination",
          eliminationEvent: { playerName: "Zara", type: "day-vote", playerId: "player-2", round: 1 },
        }),
        spectatorName: "Watcher",
        isSpectator: true,
      }) as ReturnType<typeof useGame>
    );
    render(<SpectatorView />);
    expect(screen.getByText("Zara")).toBeInTheDocument();
  });

  it("shows day voting progress during day-voting phase", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "day-voting",
          round: 2,
          dayVoteProgress: { submitted: 4, total: 6 },
          dayVoteLabel: "Elimination Vote",
        }),
        spectatorName: "Watcher",
        isSpectator: true,
      }) as ReturnType<typeof useGame>
    );
    render(<SpectatorView />);
    expect(screen.getByText(/4 \/ 6 voted/i)).toBeInTheDocument();
  });

  it("shows the winner during end phase", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({ phase: "end", winner: "civilian" }),
        spectatorName: "Watcher",
        isSpectator: true,
      }) as ReturnType<typeof useGame>
    );
    render(<SpectatorView />);
    expect(screen.getByText(/civilian wins/i)).toBeInTheDocument();
  });

  it("calls leaveRoom and navigates home on Leave click", () => {
    const leaveRoom = vi.fn();
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: spectatorRoomState,
        spectatorName: "Observer",
        isSpectator: true,
        leaveRoom,
      }) as ReturnType<typeof useGame>
    );
    render(<SpectatorView />);
    fireEvent.click(screen.getByText(/leave/i));
    expect(leaveRoom).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith("/");
  });

  it("shows spectator count when more than one spectator is watching", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "day",
          round: 1,
          spectators: [
            { id: "s1", name: "Watcher1" },
            { id: "s2", name: "Watcher2" },
            { id: "s3", name: "Watcher3" },
          ],
        }),
        spectatorName: "Watcher1",
        isSpectator: true,
      }) as ReturnType<typeof useGame>
    );
    render(<SpectatorView />);
    expect(screen.getByText(/3 watching/i)).toBeInTheDocument();
  });
});
