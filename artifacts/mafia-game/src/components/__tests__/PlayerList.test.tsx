import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PlayerList } from "@/components/PlayerList";
import { makeGameContextValue, mockPlayer, mockRole } from "@/test/mockGameContext";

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

vi.mock("@/components/RoleCardOverlay", () => ({
  RoleCardOverlay: ({ onClose }: { onClose: () => void }) => (
    <div data-testid="role-card-overlay">
      <button onClick={onClose}>Close overlay</button>
    </div>
  ),
}));

import { useGame } from "@/contexts/GameContext";

const mockUseGame = vi.mocked(useGame);

const alivePlayers = [
  mockPlayer({ id: "p1", name: "Alice", isAlive: true, isSilenced: false }),
  mockPlayer({ id: "p2", name: "Bob", isAlive: true, isSilenced: false }),
  mockPlayer({ id: "p3", name: "Carol", isAlive: false, isSilenced: false }),
];

beforeEach(() => {
  mockUseGame.mockReturnValue(
    makeGameContextValue({ myRole: null }) as ReturnType<typeof useGame>
  );
});

describe("PlayerList", () => {
  it("renders all player names", () => {
    render(<PlayerList players={alivePlayers} playerId={null} />);
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
    expect(screen.getByText(/carol/i)).toBeInTheDocument();
  });

  it("renders alive players without the eliminated label", () => {
    render(<PlayerList players={alivePlayers} playerId={null} />);
    const eliminatedLabels = screen.getAllByText("eliminated");
    expect(eliminatedLabels).toHaveLength(1);
  });

  it("renders dead players with 'eliminated' label", () => {
    render(<PlayerList players={alivePlayers} playerId={null} />);
    expect(screen.getByText("eliminated")).toBeInTheDocument();
  });

  it("renders dead players with a skull emoji", () => {
    render(<PlayerList players={alivePlayers} playerId={null} />);
    expect(screen.getByText("☠️")).toBeInTheDocument();
  });

  it("renders silenced alive players with 'silenced' label", () => {
    const players = [mockPlayer({ id: "p1", name: "Dave", isAlive: true, isSilenced: true })];
    render(<PlayerList players={players} playerId={null} />);
    expect(screen.getByText("silenced")).toBeInTheDocument();
  });

  it("does not show 'silenced' for dead silenced players", () => {
    const players = [mockPlayer({ id: "p1", name: "Eve", isAlive: false, isSilenced: true })];
    render(<PlayerList players={players} playerId={null} />);
    expect(screen.queryByText("silenced")).not.toBeInTheDocument();
  });

  it("labels the current player with '(you)'", () => {
    render(<PlayerList players={alivePlayers} playerId="p1" />);
    expect(screen.getByText(/alice.*\(you\)/i)).toBeInTheDocument();
  });

  it("does not label other players with '(you)'", () => {
    render(<PlayerList players={alivePlayers} playerId="p1" />);
    expect(screen.queryByText(/bob.*\(you\)/i)).not.toBeInTheDocument();
  });

  it("shows a checkmark for players who completed their action", () => {
    const players = [mockPlayer({ id: "p1", name: "Alice", hasCompletedAction: true })];
    render(<PlayerList players={players} playerId={null} />);
    expect(screen.getByText("✔️")).toBeInTheDocument();
  });

  it("shows a hourglass for players who have not completed their action", () => {
    const players = [mockPlayer({ id: "p1", name: "Alice", hasCompletedAction: false })];
    render(<PlayerList players={players} playerId={null} />);
    expect(screen.getByText("⏳")).toBeInTheDocument();
  });

  it("shows 'view role' hint when current player has a role", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({ myRole: mockRole(), playerId: "p1" }) as ReturnType<typeof useGame>
    );
    render(<PlayerList players={alivePlayers} playerId="p1" />);
    expect(screen.getByText("view role")).toBeInTheDocument();
  });

  it("does not show 'view role' hint when player has no role", () => {
    render(<PlayerList players={alivePlayers} playerId="p1" />);
    expect(screen.queryByText("view role")).not.toBeInTheDocument();
  });

  it("opens role overlay when current player with role row is clicked", async () => {
    const user = userEvent.setup();
    mockUseGame.mockReturnValue(
      makeGameContextValue({ myRole: mockRole(), playerId: "p1" }) as ReturnType<typeof useGame>
    );
    render(<PlayerList players={alivePlayers} playerId="p1" />);
    await user.click(screen.getByText(/alice.*\(you\)/i));
    expect(screen.getByTestId("role-card-overlay")).toBeInTheDocument();
  });

  it("closes role overlay when onClose is triggered", async () => {
    const user = userEvent.setup();
    mockUseGame.mockReturnValue(
      makeGameContextValue({ myRole: mockRole(), playerId: "p1" }) as ReturnType<typeof useGame>
    );
    render(<PlayerList players={alivePlayers} playerId="p1" />);
    await user.click(screen.getByText(/alice.*\(you\)/i));
    await user.click(screen.getByRole("button", { name: /close overlay/i }));
    expect(screen.queryByTestId("role-card-overlay")).not.toBeInTheDocument();
  });

  it("renders an empty list without errors", () => {
    const { container } = render(<PlayerList players={[]} playerId={null} />);
    expect(container.firstChild).toBeInTheDocument();
  });
});
