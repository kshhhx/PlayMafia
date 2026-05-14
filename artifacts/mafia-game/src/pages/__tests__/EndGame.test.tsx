import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EndGame } from "../EndGame";
import { makeGameContextValue, mockRoomState } from "@/test/mockGameContext";

vi.mock("wouter", () => ({
  useLocation: () => ["/end", vi.fn()],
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

const civilianWinState = mockRoomState({
  phase: "end",
  winner: "civilian",
  endRoles: {
    "host-1": "detective",
    "player-1": "bystander",
    "player-2": "thug",
  },
});

const mafiaWinState = mockRoomState({
  phase: "end",
  winner: "mafia",
  endRoles: {
    "host-1": "godfather",
    "player-1": "bystander",
    "player-2": "thug",
  },
});

beforeEach(() => {
  mockUseGame.mockReturnValue(
    makeGameContextValue({
      roomState: civilianWinState,
      playerId: "player-1",
      restartGame: vi.fn(),
      leaveRoom: vi.fn(),
    }) as ReturnType<typeof useGame>
  );
});

describe("EndGame", () => {
  it("renders null when roomState is null", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({ roomState: null }) as ReturnType<typeof useGame>
    );
    const { container } = render(<EndGame />);
    expect(container.firstChild).toBeNull();
  });

  it("shows 'Civilians Win' when civilians win", () => {
    render(<EndGame />);
    expect(screen.getByText(/civilians win/i)).toBeInTheDocument();
  });

  it("shows civilian flavor text when civilians win", () => {
    render(<EndGame />);
    expect(screen.getByText(/justice prevails/i)).toBeInTheDocument();
  });

  it("shows 'Mafia Wins' when mafia wins", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mafiaWinState,
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<EndGame />);
    expect(screen.getByText(/mafia wins/i)).toBeInTheDocument();
  });

  it("shows mafia flavor text when mafia wins", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mafiaWinState,
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<EndGame />);
    expect(screen.getByText(/underworld/i)).toBeInTheDocument();
  });

  it("shows 'The Mafia' and 'Civilians' section headers when endRoles are present", () => {
    render(<EndGame />);
    expect(screen.getByText(/the mafia/i)).toBeInTheDocument();
    expect(screen.getAllByText(/civilians/i).length).toBeGreaterThan(0);
  });

  it("shows 'Play Again' button for the host", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: civilianWinState,
        playerId: "host-1",
      }) as ReturnType<typeof useGame>
    );
    render(<EndGame />);
    expect(screen.getByRole("button", { name: /play again/i })).toBeInTheDocument();
  });

  it("calls restartGame when host clicks 'Play Again'", () => {
    const restartGame = vi.fn();
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: civilianWinState,
        playerId: "host-1",
        restartGame,
      }) as ReturnType<typeof useGame>
    );
    render(<EndGame />);
    fireEvent.click(screen.getByRole("button", { name: /play again/i }));
    expect(restartGame).toHaveBeenCalled();
  });

  it("shows 'Leave Game' button for non-host players", () => {
    render(<EndGame />);
    expect(screen.getByRole("button", { name: /leave game/i })).toBeInTheDocument();
  });

  it("calls leaveRoom when non-host clicks 'Leave Game'", () => {
    const leaveRoom = vi.fn();
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: civilianWinState,
        playerId: "player-1",
        leaveRoom,
      }) as ReturnType<typeof useGame>
    );
    render(<EndGame />);
    fireEvent.click(screen.getByRole("button", { name: /leave game/i }));
    expect(leaveRoom).toHaveBeenCalled();
  });

  it("shows player outcome sections (Victory / Defeat)", () => {
    render(<EndGame />);
    expect(screen.getByText(/victory/i)).toBeInTheDocument();
    expect(screen.getByText(/defeat/i)).toBeInTheDocument();
  });

  it("marks the current player with '(you)'", () => {
    render(<EndGame />);
    expect(screen.getByText(/alice.*\(you\)/i)).toBeInTheDocument();
  });

  it("renders chronicle section when gameHistory is present", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "end",
          winner: "civilian",
          endRoles: { "player-1": "bystander" },
          gameHistory: [
            { round: 1, nightKill: "Bob", dayElimination: "Carol", nightSilence: null },
          ],
        }),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<EndGame />);
    expect(screen.getByText(/the chronicle/i)).toBeInTheDocument();
    expect(screen.getByText(/round 1/i)).toBeInTheDocument();
  });

  it("shows 'Unknown Player' when a player in endRoles has left the game", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "end",
          winner: "civilian",
          endRoles: {
            "player-1": "bystander",
            "disconnected-99": "thug",
          },
          players: [
            { id: "host-1", name: "Host", isAlive: true, isSilenced: false, isConnected: true, isHost: true },
            { id: "player-1", name: "Alice", isAlive: true, isSilenced: false, isConnected: true, isHost: false },
          ],
        }),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<EndGame />);
    expect(screen.getAllByText("Unknown Player").length).toBeGreaterThan(0);
  });

  it("does not render role section when endRoles is empty", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({ phase: "end", winner: "civilian", endRoles: {} }),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<EndGame />);
    expect(screen.queryByText(/the mafia/i)).not.toBeInTheDocument();
  });

  describe("Chronicle", () => {
    it("renders multiple rounds in reverse order", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: mockRoomState({
            phase: "end",
            winner: "civilian",
            endRoles: { "player-1": "bystander" },
            gameHistory: [
              { round: 1, nightKill: "Alice", nightSilence: null, dayElimination: null },
              { round: 2, nightKill: "Bob", nightSilence: null, dayElimination: null },
              { round: 3, nightKill: "Carol", nightSilence: null, dayElimination: null },
            ],
          }),
          playerId: "player-1",
        }) as ReturnType<typeof useGame>
      );
      render(<EndGame />);

      const roundHeadings = screen.getAllByText(/round \d/i);
      expect(roundHeadings).toHaveLength(3);
      const roundNumbers = roundHeadings.map((el) => el.textContent);
      expect(roundNumbers).toEqual(["Round 3", "Round 2", "Round 1"]);
    });

    it("shows 'No one was killed' when a round has no events", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: mockRoomState({
            phase: "end",
            winner: "civilian",
            endRoles: { "player-1": "bystander" },
            gameHistory: [
              { round: 1, nightKill: null, nightSilence: null, dayElimination: null },
            ],
          }),
          playerId: "player-1",
        }) as ReturnType<typeof useGame>
      );
      render(<EndGame />);
      expect(screen.getByText(/no one was killed/i)).toBeInTheDocument();
    });

    it("shows night silence events in the chronicle", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: mockRoomState({
            phase: "end",
            winner: "civilian",
            endRoles: { "player-1": "bystander" },
            gameHistory: [
              { round: 1, nightKill: null, nightSilence: "Dave", dayElimination: null },
            ],
          }),
          playerId: "player-1",
        }) as ReturnType<typeof useGame>
      );
      render(<EndGame />);
      expect(screen.getByText(/dave was silenced/i)).toBeInTheDocument();
    });

    it("shows both night kill and day elimination in the same round", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: mockRoomState({
            phase: "end",
            winner: "civilian",
            endRoles: { "player-1": "bystander" },
            gameHistory: [
              { round: 1, nightKill: "Eve", nightSilence: null, dayElimination: "Frank" },
            ],
          }),
          playerId: "player-1",
        }) as ReturnType<typeof useGame>
      );
      render(<EndGame />);
      expect(screen.getByText(/eve was killed by the mafia/i)).toBeInTheDocument();
      expect(screen.getByText(/frank was voted out/i)).toBeInTheDocument();
    });
  });
});
