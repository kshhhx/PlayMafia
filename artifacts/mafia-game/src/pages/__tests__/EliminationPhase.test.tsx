import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { EliminationPhase } from "../EliminationPhase";
import { makeGameContextValue, mockRoomState } from "@/test/mockGameContext";

vi.mock("wouter", () => ({
  useLocation: () => ["/elimination", vi.fn()],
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

vi.mock("@/components/HostControls", () => ({
  HostControls: () => <div data-testid="host-controls" />,
}));

import { useGame } from "@/contexts/GameContext";

const mockUseGame = vi.mocked(useGame);

const eliminationRoomState = mockRoomState({
  phase: "elimination",
  round: 1,
  eliminationEvent: { playerName: "Bob", type: "day-vote", playerId: "player-2", round: 1 },
  eliminationRoleId: "thug",
  mysteryMode: false,
});

beforeEach(() => {
  mockUseGame.mockReturnValue(
    makeGameContextValue({
      roomState: eliminationRoomState,
      playerId: "player-1",
    }) as ReturnType<typeof useGame>
  );
});

describe("EliminationPhase", () => {
  it("renders null when roomState is null", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({ roomState: null }) as ReturnType<typeof useGame>
    );
    const { container } = render(<EliminationPhase />);
    expect(container.firstChild).toBeNull();
  });

  it("shows 'Eliminated' heading when there is an elimination event", () => {
    render(<EliminationPhase />);
    expect(screen.getByText(/eliminated/i)).toBeInTheDocument();
  });

  it("displays the eliminated player name", () => {
    render(<EliminationPhase />);
    expect(screen.getByText("Bob")).toBeInTheDocument();
  });

  it("shows 'Voted out by the town' for a day-vote elimination", () => {
    render(<EliminationPhase />);
    expect(screen.getByText(/voted out by the town/i)).toBeInTheDocument();
  });

  it("shows 'Killed in the night' for a night-kill elimination", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "elimination",
          eliminationEvent: { playerName: "Carol", type: "night-kill", playerId: "player-3", round: 1 },
          eliminationRoleId: "bystander",
          mysteryMode: false,
        }),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<EliminationPhase />);
    expect(screen.getByText(/killed in the night/i)).toBeInTheDocument();
  });

  it("reveals the eliminated player's role when mystery mode is off", () => {
    render(<EliminationPhase />);
    expect(screen.getByText(/role revealed/i)).toBeInTheDocument();
    expect(screen.getByText(/thug/i)).toBeInTheDocument();
  });

  it("does not reveal role when mystery mode is on", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "elimination",
          eliminationEvent: { playerName: "Bob", type: "day-vote", playerId: "player-2", round: 1 },
          eliminationRoleId: "thug",
          mysteryMode: true,
        }),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<EliminationPhase />);
    expect(screen.queryByText(/role revealed/i)).not.toBeInTheDocument();
  });

  it("shows 'No Elimination' heading when eliminationEvent is null (tied vote)", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "elimination",
          eliminationEvent: null,
        }),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<EliminationPhase />);
    expect(screen.getByText(/no elimination/i)).toBeInTheDocument();
    expect(screen.getByText(/vote was tied/i)).toBeInTheDocument();
  });

  it("shows host controls when the current player is the host", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: eliminationRoomState,
        playerId: "host-1",
      }) as ReturnType<typeof useGame>
    );
    render(<EliminationPhase />);
    expect(screen.getByTestId("host-controls")).toBeInTheDocument();
  });

  it("does not show host controls for non-host players", () => {
    render(<EliminationPhase />);
    expect(screen.queryByTestId("host-controls")).not.toBeInTheDocument();
  });

  it("shows host transfer notice when justBecameHost is true", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: eliminationRoomState,
        playerId: "host-1",
        justBecameHost: true,
      }) as ReturnType<typeof useGame>
    );
    render(<EliminationPhase />);
    expect(screen.getByText(/you are now the host/i)).toBeInTheDocument();
  });
});
