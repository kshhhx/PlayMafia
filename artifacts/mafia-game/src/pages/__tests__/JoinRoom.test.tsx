import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { JoinRoom } from "../JoinRoom";
import { makeGameContextValue } from "@/test/mockGameContext";

vi.mock("wouter", () => ({
  useLocation: () => ["/join", vi.fn()],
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

describe("JoinRoom", () => {
  it("renders room code and name inputs", () => {
    render(<JoinRoom />);
    expect(screen.getByPlaceholderText("XXXXXX")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("e.g. Lucky")).toBeInTheDocument();
  });

  it("shows a server error from context when joinRoom fails", async () => {
    const joinRoom = vi.fn().mockResolvedValue({ ok: false, error: "Room is full" });
    const clearError = vi.fn();
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        joinRoom,
        clearError,
        error: "Room is full",
      }) as ReturnType<typeof useGame>
    );

    render(<JoinRoom />);
    expect(screen.getByText("Room is full")).toBeInTheDocument();
  });

  it("clears the error when the user edits the room code input", async () => {
    const clearError = vi.fn();
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        error: "Room not found",
        clearError,
      }) as ReturnType<typeof useGame>
    );

    render(<JoinRoom />);
    expect(screen.getByText("Room not found")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("XXXXXX"), {
      target: { value: "A" },
    });

    expect(clearError).toHaveBeenCalled();
  });

  it("clears the error when the user edits the name input", async () => {
    const clearError = vi.fn();
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        error: "Name already taken",
        clearError,
      }) as ReturnType<typeof useGame>
    );

    render(<JoinRoom />);
    expect(screen.getByText("Name already taken")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("e.g. Lucky"), {
      target: { value: "J" },
    });

    expect(clearError).toHaveBeenCalled();
  });

  it("clears the error when the user retries submission", async () => {
    const clearError = vi.fn();
    const joinRoom = vi.fn().mockResolvedValue({ ok: true });
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        error: "Room is full",
        clearError,
        joinRoom,
      }) as ReturnType<typeof useGame>
    );

    render(<JoinRoom />);
    expect(screen.getByText("Room is full")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("XXXXXX"), {
      target: { value: "ABC123" },
    });
    fireEvent.change(screen.getByPlaceholderText("e.g. Lucky"), {
      target: { value: "Alice" },
    });

    fireEvent.submit(screen.getByRole("button", { name: /join game/i }).closest("form")!);

    await waitFor(() => {
      expect(clearError).toHaveBeenCalled();
    });
  });

  it("shows a local validation error for empty name", async () => {
    render(<JoinRoom />);

    fireEvent.change(screen.getByPlaceholderText("XXXXXX"), {
      target: { value: "ABC123" },
    });

    fireEvent.submit(screen.getByRole("button", { name: /join game/i }).closest("form")!);

    await waitFor(() => {
      expect(screen.getByText(/enter your name/i)).toBeInTheDocument();
    });
  });

  it("shows a local validation error for short room code", async () => {
    render(<JoinRoom />);

    fireEvent.change(screen.getByPlaceholderText("XXXXXX"), {
      target: { value: "AB" },
    });
    fireEvent.change(screen.getByPlaceholderText("e.g. Lucky"), {
      target: { value: "Alice" },
    });

    fireEvent.submit(screen.getByPlaceholderText("XXXXXX").closest("form")!);

    await waitFor(() => {
      expect(screen.getByText(/6-digit room code/i)).toBeInTheDocument();
    });
  });
});
