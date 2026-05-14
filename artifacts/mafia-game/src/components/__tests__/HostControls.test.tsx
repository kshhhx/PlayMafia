import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HostControls } from "@/components/HostControls";
import { makeGameContextValue, mockRoomState } from "@/test/mockGameContext";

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
    makeGameContextValue() as ReturnType<typeof useGame>
  );
});

describe("HostControls", () => {
  it("renders null when roomState is null", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({ roomState: null }) as ReturnType<typeof useGame>
    );
    const { container } = render(<HostControls />);
    expect(container.firstChild).toBeNull();
  });

  it("renders the Host Controls label", () => {
    render(<HostControls />);
    expect(screen.getByText(/host controls/i)).toBeInTheDocument();
  });

  it("renders 'Pause Game' button when game is not paused", () => {
    render(<HostControls />);
    expect(screen.getByRole("button", { name: /pause game/i })).toBeInTheDocument();
  });

  it("does not render 'Resume Game' button when game is not paused", () => {
    render(<HostControls />);
    expect(screen.queryByRole("button", { name: /resume game/i })).not.toBeInTheDocument();
  });

  it("renders 'Resume Game' button when game is paused", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({ roomState: mockRoomState({ paused: true }) }) as ReturnType<typeof useGame>
    );
    render(<HostControls />);
    expect(screen.getByRole("button", { name: /resume game/i })).toBeInTheDocument();
  });

  it("does not render 'Pause Game' button when game is paused", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({ roomState: mockRoomState({ paused: true }) }) as ReturnType<typeof useGame>
    );
    render(<HostControls />);
    expect(screen.queryByRole("button", { name: /pause game/i })).not.toBeInTheDocument();
  });

  it("always renders the 'End Game' button", () => {
    render(<HostControls />);
    expect(screen.getByRole("button", { name: /end game/i })).toBeInTheDocument();
  });

  it("renders 'Open Voting' button during day phase when not paused", () => {
    render(<HostControls phase="day" />);
    expect(screen.getByRole("button", { name: /open voting/i })).toBeInTheDocument();
  });

  it("does not render 'Open Voting' button during night phase", () => {
    render(<HostControls phase="night" />);
    expect(screen.queryByRole("button", { name: /open voting/i })).not.toBeInTheDocument();
  });

  it("does not render 'Open Voting' button when no phase is provided", () => {
    render(<HostControls />);
    expect(screen.queryByRole("button", { name: /open voting/i })).not.toBeInTheDocument();
  });

  it("does not render 'Open Voting' button during day phase when game is paused", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({ roomState: mockRoomState({ paused: true }) }) as ReturnType<typeof useGame>
    );
    render(<HostControls phase="day" />);
    expect(screen.queryByRole("button", { name: /open voting/i })).not.toBeInTheDocument();
  });

  it("calls pauseGame when 'Pause Game' is clicked", async () => {
    const pauseGame = vi.fn();
    mockUseGame.mockReturnValue(
      makeGameContextValue({ pauseGame }) as ReturnType<typeof useGame>
    );
    const user = userEvent.setup();
    render(<HostControls />);
    await user.click(screen.getByRole("button", { name: /pause game/i }));
    expect(pauseGame).toHaveBeenCalledOnce();
  });

  it("calls resumeGame when 'Resume Game' is clicked", async () => {
    const resumeGame = vi.fn();
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        resumeGame,
        roomState: mockRoomState({ paused: true }),
      }) as ReturnType<typeof useGame>
    );
    const user = userEvent.setup();
    render(<HostControls />);
    await user.click(screen.getByRole("button", { name: /resume game/i }));
    expect(resumeGame).toHaveBeenCalledOnce();
  });

  it("calls endGame when 'End Game' is clicked", async () => {
    const endGame = vi.fn();
    mockUseGame.mockReturnValue(
      makeGameContextValue({ endGame }) as ReturnType<typeof useGame>
    );
    const user = userEvent.setup();
    render(<HostControls />);
    await user.click(screen.getByRole("button", { name: /end game/i }));
    expect(endGame).toHaveBeenCalledOnce();
  });

  it("calls startDayVote when 'Open Voting' is clicked", async () => {
    const startDayVote = vi.fn();
    mockUseGame.mockReturnValue(
      makeGameContextValue({ startDayVote }) as ReturnType<typeof useGame>
    );
    const user = userEvent.setup();
    render(<HostControls phase="day" />);
    await user.click(screen.getByRole("button", { name: /open voting/i }));
    expect(startDayVote).toHaveBeenCalledOnce();
  });
});
