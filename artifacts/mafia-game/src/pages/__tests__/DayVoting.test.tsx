import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DayVoting } from "../DayVoting";
import { makeGameContextValue, mockRoomState, mockRole } from "@/test/mockGameContext";

vi.mock("wouter", () => ({
  useLocation: () => ["/day-voting", vi.fn()],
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

const dayVotingRoomState = mockRoomState({
  phase: "day-voting",
  round: 1,
  dayVoteLabel: "Day Vote",
  dayVoteEligibleTargets: ["host-1", "player-2", "player-3"],
  dayVoteMyVote: null,
  dayVoteProgress: { submitted: 1, total: 6 },
  dayVoteResults: null,
});

beforeEach(() => {
  mockUseGame.mockReturnValue(
    makeGameContextValue({
      roomState: dayVotingRoomState,
      myRole: mockRole(),
      playerId: "player-1",
      revoteNotice: null,
    }) as ReturnType<typeof useGame>
  );
});

describe("DayVoting", () => {
  it("renders null when roomState is null", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({ roomState: null }) as ReturnType<typeof useGame>
    );
    const { container } = render(<DayVoting />);
    expect(container.firstChild).toBeNull();
  });

  it("renders the day vote heading", () => {
    render(<DayVoting />);
    expect(screen.getByText("Day Vote")).toBeInTheDocument();
  });

  it("shows Elimination Vote label", () => {
    render(<DayVoting />);
    expect(screen.getByText(/elimination vote/i)).toBeInTheDocument();
  });

  it("shows eligible voting targets as buttons", () => {
    render(<DayVoting />);
    expect(screen.getByText("Host")).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
    expect(screen.getByText("Carol")).toBeInTheDocument();
  });

  it("shows an Abstain button on initial vote", () => {
    render(<DayVoting />);
    expect(screen.getByText(/abstain/i)).toBeInTheDocument();
  });

  it("does not show Abstain on re-vote", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: dayVotingRoomState,
        myRole: mockRole(),
        playerId: "player-1",
        revoteNotice: "Re-vote among tied players",
      }) as ReturnType<typeof useGame>
    );
    render(<DayVoting />);
    expect(screen.queryByText(/abstain/i)).not.toBeInTheDocument();
  });

  it("shows dead observer message when player is eliminated", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "day-voting",
          round: 1,
          players: [
            { id: "host-1", name: "Host", isAlive: true, isSilenced: false, isConnected: true, isHost: true },
            { id: "player-1", name: "Alice", isAlive: false, isSilenced: false, isConnected: true, isHost: false },
            { id: "player-2", name: "Bob", isAlive: true, isSilenced: false, isConnected: true, isHost: false },
            { id: "player-3", name: "Carol", isAlive: true, isSilenced: false, isConnected: true, isHost: false },
            { id: "player-4", name: "Dave", isAlive: true, isSilenced: false, isConnected: true, isHost: false },
            { id: "player-5", name: "Eve", isAlive: true, isSilenced: false, isConnected: true, isHost: false },
          ],
          dayVoteEligibleTargets: ["host-1"],
          dayVoteResults: null,
        }),
        myRole: mockRole(),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<DayVoting />);
    expect(screen.getByText(/observe as a spirit/i)).toBeInTheDocument();
  });

  it("shows silenced message when player is silenced", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "day-voting",
          round: 1,
          players: [
            { id: "host-1", name: "Host", isAlive: true, isSilenced: false, isConnected: true, isHost: true },
            { id: "player-1", name: "Alice", isAlive: true, isSilenced: true, isConnected: true, isHost: false },
            { id: "player-2", name: "Bob", isAlive: true, isSilenced: false, isConnected: true, isHost: false },
            { id: "player-3", name: "Carol", isAlive: true, isSilenced: false, isConnected: true, isHost: false },
            { id: "player-4", name: "Dave", isAlive: true, isSilenced: false, isConnected: true, isHost: false },
            { id: "player-5", name: "Eve", isAlive: true, isSilenced: false, isConnected: true, isHost: false },
          ],
          dayVoteEligibleTargets: ["host-1"],
          dayVoteResults: null,
        }),
        myRole: mockRole(),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<DayVoting />);
    expect(screen.getByText(/you are silenced/i)).toBeInTheDocument();
  });

  it("enables Submit Vote button after selecting a target", () => {
    render(<DayVoting />);
    const hostButton = screen.getByText("Host");
    fireEvent.click(hostButton);
    const submitButton = screen.getByRole("button", { name: /submit vote/i });
    expect(submitButton).not.toBeDisabled();
  });

  it("shows results view when dayVoteResults are present", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "day-voting",
          round: 1,
          dayVoteResults: { "host-1": 3, "player-2": 2 },
          dayVoteProgress: { submitted: 5, total: 6 },
        }),
        myRole: mockRole(),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<DayVoting />);
    expect(screen.getByText(/vote results/i)).toBeInTheDocument();
  });
});
