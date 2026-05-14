import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CreateRoom } from "../CreateRoom";
import { makeGameContextValue } from "@/test/mockGameContext";

vi.mock("wouter", () => ({
  useLocation: () => ["/create", vi.fn()],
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

describe("CreateRoom", () => {
  it("renders the name input and host button", () => {
    render(<CreateRoom />);
    expect(screen.getByPlaceholderText("e.g. Scarface")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /host game/i })).toBeInTheDocument();
  });

  it("shows a server error from context when createRoom fails", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        error: "Server unavailable",
        clearError: vi.fn(),
      }) as ReturnType<typeof useGame>
    );

    render(<CreateRoom />);
    expect(screen.getByText("Server unavailable")).toBeInTheDocument();
  });

  it("clears the error when the user edits the name input", () => {
    const clearError = vi.fn();
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        error: "Server unavailable",
        clearError,
      }) as ReturnType<typeof useGame>
    );

    render(<CreateRoom />);
    expect(screen.getByText("Server unavailable")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("e.g. Scarface"), {
      target: { value: "A" },
    });

    expect(clearError).toHaveBeenCalled();
  });

  it("clears the error when the user retries submission", async () => {
    const clearError = vi.fn();
    const createRoom = vi.fn().mockResolvedValue({ ok: true });
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        error: "Server unavailable",
        clearError,
        createRoom,
      }) as ReturnType<typeof useGame>
    );

    render(<CreateRoom />);
    expect(screen.getByText("Server unavailable")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("e.g. Scarface"), {
      target: { value: "Alice" },
    });

    fireEvent.submit(screen.getByRole("button", { name: /host game/i }).closest("form")!);

    await waitFor(() => {
      expect(clearError).toHaveBeenCalled();
    });
  });

  it("shows a local validation error for empty name", async () => {
    render(<CreateRoom />);

    fireEvent.submit(screen.getByRole("button", { name: /host game/i }).closest("form")!);

    await waitFor(() => {
      expect(screen.getByText(/enter your name/i)).toBeInTheDocument();
    });
  });

  it("shows a local validation error for name over 20 characters", async () => {
    render(<CreateRoom />);

    fireEvent.change(screen.getByPlaceholderText("e.g. Scarface"), {
      target: { value: "A very long name exceeding limit" },
    });

    fireEvent.submit(screen.getByPlaceholderText("e.g. Scarface").closest("form")!);

    await waitFor(() => {
      expect(screen.getByText(/20 characters or fewer/i)).toBeInTheDocument();
    });
  });
});
