import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { LobbyRoom } from "../LobbyRoom";
import { makeGameContextValue, mockRoomState } from "@/test/mockGameContext";

vi.mock("wouter", () => ({
  useLocation: () => ["/lobby", vi.fn()],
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
  mockUseGame.mockReturnValue(makeGameContextValue() as ReturnType<typeof useGame>);
});

describe("LobbyRoom", () => {
  it("renders the room code", () => {
    render(<LobbyRoom />);
    expect(screen.getByText("ABC123")).toBeInTheDocument();
  });

  it("renders the player list", () => {
    render(<LobbyRoom />);
    expect(screen.getByText(/alice/i)).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
  });

  it("shows 'Waiting for the host' message when viewer is not host", () => {
    render(<LobbyRoom />);
    expect(
      screen.getByText(/waiting for the host to start/i)
    ).toBeInTheDocument();
  });

  it("shows Start Game button when viewer is host", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({ playerId: "host-1" }) as ReturnType<typeof useGame>
    );
    render(<LobbyRoom />);
    expect(screen.getByRole("button", { name: /start game/i })).toBeInTheDocument();
  });

  it("shows 'Need more players' when player count is below 6", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        playerId: "host-1",
        roomState: mockRoomState({
          players: [
            { id: "host-1", name: "Host", isAlive: true, isSilenced: false, isConnected: true, isHost: true },
            { id: "player-2", name: "Bob", isAlive: true, isSilenced: false, isConnected: true, isHost: false },
          ],
        }),
      }) as ReturnType<typeof useGame>
    );
    render(<LobbyRoom />);
    expect(screen.getByText(/need \d+ more/i)).toBeInTheDocument();
  });

  it("renders null when roomState is null", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({ roomState: null }) as ReturnType<typeof useGame>
    );
    const { container } = render(<LobbyRoom />);
    expect(container.firstChild).toBeNull();
  });

  it("shows an error when error is present", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({ error: "Something went wrong" }) as ReturnType<typeof useGame>
    );
    render(<LobbyRoom />);
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
  });

  it("shows Mystery Mode toggle", () => {
    render(<LobbyRoom />);
    expect(screen.getByText(/mystery mode/i)).toBeInTheDocument();
  });
});
