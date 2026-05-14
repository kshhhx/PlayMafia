import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { DayPhase } from "../DayPhase";
import { makeGameContextValue, mockRoomState, mockRole } from "@/test/mockGameContext";

vi.mock("wouter", () => ({
  useLocation: () => ["/day", vi.fn()],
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

vi.mock("@/components/RoleCard", () => ({
  RoleCard: ({ role }: { role: { roleName: string } }) => (
    <div data-testid="role-card">{role.roleName}</div>
  ),
}));

vi.mock("@/components/RolesInPlay", () => ({
  RolesInPlay: () => <div data-testid="roles-in-play" />,
}));

vi.mock("@/components/PlayerList", () => ({
  PlayerList: () => <div data-testid="player-list" />,
}));

vi.mock("@/components/GameTabs", () => ({
  GameTabs: ({ header, announcements, actions, identity, hostControls }: {
    header: React.ReactNode;
    announcements: React.ReactNode;
    actions: React.ReactNode;
    identity: React.ReactNode;
    hostControls: React.ReactNode;
  }) => (
    <div>
      <div data-testid="tab-header">{header}</div>
      <div data-testid="tab-announcements">{announcements}</div>
      <div data-testid="tab-actions">{actions}</div>
      <div data-testid="tab-identity">{identity}</div>
      {hostControls && <div data-testid="tab-host-controls">{hostControls}</div>}
    </div>
  ),
}));

import { useGame } from "@/contexts/GameContext";

const mockUseGame = vi.mocked(useGame);

const dayRoomState = mockRoomState({
  phase: "day",
  round: 2,
  nightEliminated: null,
  nightSilenced: null,
  mysteryMode: false,
});

beforeEach(() => {
  mockUseGame.mockReturnValue(
    makeGameContextValue({
      roomState: dayRoomState,
      myRole: mockRole(),
      playerId: "player-1",
      detectiveResults: [],
      judgeResults: [],
      lawyerResults: [],
      journalistResults: [],
      priestInvestigateResults: [],
      privateNotifications: [],
    }) as ReturnType<typeof useGame>
  );
});

describe("DayPhase", () => {
  it("renders null when roomState is null", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({ roomState: null }) as ReturnType<typeof useGame>
    );
    const { container } = render(<DayPhase />);
    expect(container.firstChild).toBeNull();
  });

  it("shows round number in the header", () => {
    render(<DayPhase />);
    expect(screen.getByText(/round 2/i)).toBeInTheDocument();
  });

  it("shows 'Day Breaks' label", () => {
    render(<DayPhase />);
    expect(screen.getByText(/day breaks/i)).toBeInTheDocument();
  });

  it("shows 'No one was killed last night' when nightEliminated is null", () => {
    render(<DayPhase />);
    expect(screen.getByText(/no one was killed last night/i)).toBeInTheDocument();
  });

  it("shows the eliminated player name when there was a night kill", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "day",
          round: 2,
          nightEliminated: { playerName: "Dave", roleId: "thug" },
          mysteryMode: false,
        }),
        myRole: mockRole(),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<DayPhase />);
    expect(screen.getByText("Dave")).toBeInTheDocument();
    expect(screen.getByText(/was found dead/i)).toBeInTheDocument();
  });

  it("reveals the role of the night kill victim when mystery mode is off", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "day",
          round: 1,
          nightEliminated: { playerName: "Bob", roleId: "thug" },
          mysteryMode: false,
        }),
        myRole: mockRole(),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<DayPhase />);
    expect(screen.getByText(/role revealed/i)).toBeInTheDocument();
    expect(screen.getByText(/thug/i)).toBeInTheDocument();
  });

  it("does not reveal night kill victim role when mystery mode is on", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "day",
          round: 1,
          nightEliminated: { playerName: "Bob", roleId: "thug" },
          mysteryMode: true,
        }),
        myRole: mockRole(),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<DayPhase />);
    expect(screen.queryByText(/role revealed/i)).not.toBeInTheDocument();
  });

  it("shows silenced player name when nightSilenced is set", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "day",
          round: 1,
          nightEliminated: null,
          nightSilenced: { playerName: "Carol" },
        }),
        myRole: mockRole(),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<DayPhase />);
    expect(screen.getByText(/carol/i)).toBeInTheDocument();
    expect(screen.getByText(/silenced/i)).toBeInTheDocument();
  });

  it("shows detective result in announcements", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: dayRoomState,
        myRole: mockRole({ roleId: "detective", roleName: "Detective" }),
        playerId: "player-1",
        detectiveResults: [{ targetName: "Bob", verdict: "mafia" }],
      }) as ReturnType<typeof useGame>
    );
    render(<DayPhase />);
    expect(screen.getByText(/your investigation/i)).toBeInTheDocument();
    expect(screen.getByText(/mafia/i)).toBeInTheDocument();
  });

  it("shows silenced warning when current player is silenced", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "day",
          round: 1,
          players: [
            { id: "host-1", name: "Host", isAlive: true, isSilenced: false, isConnected: true, isHost: true },
            { id: "player-1", name: "Alice", isAlive: true, isSilenced: true, isConnected: true, isHost: false },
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
    render(<DayPhase />);
    expect(screen.getByText(/you have been silenced/i)).toBeInTheDocument();
  });

  it("shows host controls tab section for host player", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: dayRoomState,
        myRole: mockRole(),
        playerId: "host-1",
      }) as ReturnType<typeof useGame>
    );
    render(<DayPhase />);
    expect(screen.getByTestId("tab-host-controls")).toBeInTheDocument();
  });

  it("does not show host controls tab for non-host players", () => {
    render(<DayPhase />);
    expect(screen.queryByTestId("tab-host-controls")).not.toBeInTheDocument();
  });

  it("shows the role card in identity tab", () => {
    render(<DayPhase />);
    expect(screen.getByTestId("role-card")).toBeInTheDocument();
  });

  it("shows host transfer notice when justBecameHost is true", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: dayRoomState,
        myRole: mockRole(),
        playerId: "host-1",
        justBecameHost: true,
      }) as ReturnType<typeof useGame>
    );
    render(<DayPhase />);
    expect(screen.getByText(/you are now the host/i)).toBeInTheDocument();
  });

  it("shows previous vote breakdown when mystery mode is off and data is present", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "day",
          round: 2,
          mysteryMode: false,
          prevDayVoteBreakdown: [
            { voterName: "Alice", targetName: "Bob" },
            { voterName: "Carol", targetName: "Bob" },
          ],
        }),
        myRole: mockRole(),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<DayPhase />);
    expect(screen.getByText(/previous elimination votes/i)).toBeInTheDocument();
  });

  it("does not show previous vote breakdown when mystery mode is on", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "day",
          round: 2,
          mysteryMode: true,
          prevDayVoteBreakdown: [
            { voterName: "Alice", targetName: "Bob" },
          ],
        }),
        myRole: mockRole(),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<DayPhase />);
    expect(screen.queryByText(/previous elimination votes/i)).not.toBeInTheDocument();
  });
});
