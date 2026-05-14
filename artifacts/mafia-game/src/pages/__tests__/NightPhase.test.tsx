import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { NightPhase } from "../NightPhase";
import { makeGameContextValue, mockRoomState, mockRole } from "@/test/mockGameContext";

vi.mock("wouter", () => ({
  useLocation: () => ["/night", vi.fn()],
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

const nightRoomState = mockRoomState({
  phase: "night",
  round: 1,
  nightProgress: { submitted: 2, total: 6 },
});

beforeEach(() => {
  mockUseGame.mockReturnValue(
    makeGameContextValue({
      roomState: nightRoomState,
      myRole: mockRole(),
      playerId: "player-1",
    }) as ReturnType<typeof useGame>
  );
});

describe("NightPhase", () => {
  it("shows reconnecting state when myRole is null", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: nightRoomState,
        myRole: null,
      }) as ReturnType<typeof useGame>
    );
    render(<NightPhase />);
    expect(screen.getByText(/reconnecting/i)).toBeInTheDocument();
  });

  it("renders null when roomState is null", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({ roomState: null }) as ReturnType<typeof useGame>
    );
    const { container } = render(<NightPhase />);
    expect(container.firstChild).toBeNull();
  });

  it("renders night round header when alive with a role", () => {
    render(<NightPhase />);
    expect(screen.getByText(/round 1/i)).toBeInTheDocument();
  });

  it("shows 'Night Falls' label", () => {
    render(<NightPhase />);
    expect(screen.getByText(/night falls/i)).toBeInTheDocument();
  });

  it("shows suspicion vote action button", () => {
    render(<NightPhase />);
    expect(screen.getByText(/suspicion vote/i)).toBeInTheDocument();
  });

  it("shows dead observer view when player is eliminated", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: mockRoomState({
          phase: "night",
          round: 1,
          players: [
            { id: "host-1", name: "Host", isAlive: true, isSilenced: false, isConnected: true, isHost: true },
            { id: "player-1", name: "Alice", isAlive: false, isSilenced: false, isConnected: true, isHost: false },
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
    render(<NightPhase />);
    expect(screen.getAllByText(/eliminated/i).length).toBeGreaterThan(0);
  });

  it("shows detective investigate button for detective role", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: nightRoomState,
        myRole: mockRole({ roleId: "detective", roleName: "Detective", faction: "civilian" }),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<NightPhase />);
    expect(screen.getByText(/investigate/i)).toBeInTheDocument();
  });

  it("shows mafia kill vote button for mafia player", () => {
    mockUseGame.mockReturnValue(
      makeGameContextValue({
        roomState: nightRoomState,
        myRole: mockRole({ roleId: "thug", roleName: "Thug", faction: "mafia", mafiaTeammates: [] }),
        playerId: "player-1",
      }) as ReturnType<typeof useGame>
    );
    render(<NightPhase />);
    expect(screen.getByText(/kill vote/i)).toBeInTheDocument();
  });

  // ─── Nurse ───────────────────────────────────────────────────────────────────

  describe("nurse role", () => {
    beforeEach(() => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "nurse", roleName: "Nurse", faction: "civilian" }),
          playerId: "player-1",
        }) as ReturnType<typeof useGame>
      );
    });

    it("shows the Protect / Save action button", () => {
      render(<NightPhase />);
      expect(screen.getByText(/protect \/ save/i)).toBeInTheDocument();
    });

    it("does not show investigate or kill vote buttons", () => {
      render(<NightPhase />);
      expect(screen.queryByText(/\binvestigate\b/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/kill vote/i)).not.toBeInTheDocument();
    });

    it("shows submit button in initial state", () => {
      render(<NightPhase />);
      expect(screen.getByText(/submit night actions/i)).toBeInTheDocument();
    });

    it("changes submit button text to 'Update Night Actions' after submitting", () => {
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/submit night actions/i));
      expect(screen.getByText(/update night actions/i)).toBeInTheDocument();
    });

    it("shows submitted confirmation message after submitting", () => {
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/submit night actions/i));
      expect(screen.getByText(/action submitted — awaiting others/i)).toBeInTheDocument();
    });

    it("keeps the Protect / Save button enabled after ability is used (no lockout)", () => {
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/submit night actions/i));
      const protectBtn = screen.getByRole("button", { name: /protect \/ save/i });
      expect(protectBtn).not.toBeDisabled();
    });
  });

  // ─── Bodyguard ────────────────────────────────────────────────────────────────

  describe("bodyguard role", () => {
    beforeEach(() => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "bodyguard", roleName: "Bodyguard", faction: "civilian" }),
          playerId: "player-1",
        }) as ReturnType<typeof useGame>
      );
    });

    it("shows the Protect action button", () => {
      render(<NightPhase />);
      expect(screen.getByText(/^protect$/i)).toBeInTheDocument();
    });

    it("does not show the nurse protect/save button", () => {
      render(<NightPhase />);
      expect(screen.queryByText(/protect \/ save/i)).not.toBeInTheDocument();
    });

    it("does not show investigate or kill vote buttons", () => {
      render(<NightPhase />);
      expect(screen.queryByText(/\binvestigate\b/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/kill vote/i)).not.toBeInTheDocument();
    });

    it("shows submit button in initial state", () => {
      render(<NightPhase />);
      expect(screen.getByText(/submit night actions/i)).toBeInTheDocument();
    });

    it("changes submit button text to 'Update Night Actions' after submitting", () => {
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/submit night actions/i));
      expect(screen.getByText(/update night actions/i)).toBeInTheDocument();
    });
  });

  // ─── Vixen ────────────────────────────────────────────────────────────────────

  describe("vixen role", () => {
    beforeEach(() => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "vixen", roleName: "Vixen", faction: "civilian" }),
          playerId: "player-1",
        }) as ReturnType<typeof useGame>
      );
    });

    it("shows the Seduce action button", () => {
      render(<NightPhase />);
      expect(screen.getByText(/seduce/i)).toBeInTheDocument();
    });

    it("does not show kill vote or investigate buttons", () => {
      render(<NightPhase />);
      expect(screen.queryByText(/kill vote/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/\binvestigate\b/i)).not.toBeInTheDocument();
    });

    it("shows submit button in initial state", () => {
      render(<NightPhase />);
      expect(screen.getByText(/submit night actions/i)).toBeInTheDocument();
    });

    it("changes submit button text to 'Update Night Actions' after submitting", () => {
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/submit night actions/i));
      expect(screen.getByText(/update night actions/i)).toBeInTheDocument();
    });
  });

  // ─── Hypnotist ────────────────────────────────────────────────────────────────

  describe("hypnotist role", () => {
    beforeEach(() => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "hypnotist", roleName: "Hypnotist", faction: "civilian" }),
          playerId: "player-1",
        }) as ReturnType<typeof useGame>
      );
    });

    it("shows the Hypnotize action button", () => {
      render(<NightPhase />);
      expect(screen.getByText(/hypnotize/i)).toBeInTheDocument();
    });

    it("does not show kill vote or seduce buttons", () => {
      render(<NightPhase />);
      expect(screen.queryByText(/kill vote/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/seduce/i)).not.toBeInTheDocument();
    });

    it("shows submit button in initial state", () => {
      render(<NightPhase />);
      expect(screen.getByText(/submit night actions/i)).toBeInTheDocument();
    });

    it("changes submit button text to 'Update Night Actions' after submitting", () => {
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/submit night actions/i));
      expect(screen.getByText(/update night actions/i)).toBeInTheDocument();
    });
  });

  // ─── Journalist ───────────────────────────────────────────────────────────────

  describe("journalist role", () => {
    beforeEach(() => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "journalist", roleName: "Journalist", faction: "civilian" }),
          playerId: "player-1",
        }) as ReturnType<typeof useGame>
      );
    });

    it("shows both Research Player 1 and Research Player 2 buttons", () => {
      render(<NightPhase />);
      expect(screen.getByText(/research player 1/i)).toBeInTheDocument();
      expect(screen.getByText(/research player 2/i)).toBeInTheDocument();
    });

    it("does not show kill vote or seduce buttons", () => {
      render(<NightPhase />);
      expect(screen.queryByText(/kill vote/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/seduce/i)).not.toBeInTheDocument();
    });

    it("shows past journalist results when available", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "journalist", roleName: "Journalist", faction: "civilian" }),
          playerId: "player-1",
          journalistResults: [
            { target1Name: "Bob", target2Name: "Carol", sameTeam: true },
          ],
        }) as ReturnType<typeof useGame>
      );
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.getByText(/research files/i)).toBeInTheDocument();
      expect(screen.getByText(/same team/i)).toBeInTheDocument();
    });

    it("shows 'Different teams' label when teams differ", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "journalist", roleName: "Journalist", faction: "civilian" }),
          playerId: "player-1",
          journalistResults: [
            { target1Name: "Bob", target2Name: "Dave", sameTeam: false },
          ],
        }) as ReturnType<typeof useGame>
      );
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.getByText(/different teams/i)).toBeInTheDocument();
    });

    it("shows submit button in initial state", () => {
      render(<NightPhase />);
      expect(screen.getByText(/submit night actions/i)).toBeInTheDocument();
    });

    it("changes submit button text to 'Update Night Actions' after submitting", () => {
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/submit night actions/i));
      expect(screen.getByText(/update night actions/i)).toBeInTheDocument();
    });
  });

  // ─── Priest ───────────────────────────────────────────────────────────────────

  describe("priest role", () => {
    beforeEach(() => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "priest", roleName: "Priest", faction: "civilian" }),
          playerId: "player-1",
        }) as ReturnType<typeof useGame>
      );
    });

    it("shows the Kill and Investigate mode toggle buttons", () => {
      render(<NightPhase />);
      expect(screen.getByRole("button", { name: /⚔️ kill/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /🔍 investigate/i })).toBeInTheDocument();
    });

    it("shows 'Choose Target' by default before a mode is selected", () => {
      render(<NightPhase />);
      expect(screen.getByText(/choose target/i)).toBeInTheDocument();
    });

    it("changes target button label to 'Kill Target' when kill mode is selected", () => {
      render(<NightPhase />);
      fireEvent.click(screen.getByRole("button", { name: /⚔️ kill/i }));
      expect(screen.getByText(/kill target/i)).toBeInTheDocument();
    });

    it("changes target button label to 'Investigate Target' when investigate mode is selected", () => {
      render(<NightPhase />);
      fireEvent.click(screen.getByRole("button", { name: /🔍 investigate/i }));
      expect(screen.getByText(/investigate target/i)).toBeInTheDocument();
    });

    it("shows past priest investigate results when available", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "priest", roleName: "Priest", faction: "civilian" }),
          playerId: "player-1",
          priestInvestigateResults: [
            { targetName: "Bob", verdict: "innocent" },
          ],
        }) as ReturnType<typeof useGame>
      );
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.getByText(/holy records/i)).toBeInTheDocument();
      expect(screen.getByText(/innocent/i)).toBeInTheDocument();
    });

    it("shows mafia verdict in holy records", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "priest", roleName: "Priest", faction: "civilian" }),
          playerId: "player-1",
          priestInvestigateResults: [
            { targetName: "Dave", verdict: "mafia" },
          ],
        }) as ReturnType<typeof useGame>
      );
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.getByText(/mafia/i)).toBeInTheDocument();
    });

    it("does not show kill vote button", () => {
      render(<NightPhase />);
      expect(screen.queryByText(/kill vote/i)).not.toBeInTheDocument();
    });

    it("shows submit button in initial state", () => {
      render(<NightPhase />);
      expect(screen.getByText(/submit night actions/i)).toBeInTheDocument();
    });

    it("changes submit button text to 'Update Night Actions' after submitting", () => {
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/submit night actions/i));
      expect(screen.getByText(/update night actions/i)).toBeInTheDocument();
    });
  });

  // ─── Judge ────────────────────────────────────────────────────────────────────

  describe("judge role", () => {
    beforeEach(() => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "judge", roleName: "Judge", faction: "civilian" }),
          playerId: "player-1",
        }) as ReturnType<typeof useGame>
      );
    });

    it("shows the Investigate action button", () => {
      render(<NightPhase />);
      expect(screen.getByText(/^investigate$/i)).toBeInTheDocument();
    });

    it("does not show kill vote button", () => {
      render(<NightPhase />);
      expect(screen.queryByText(/kill vote/i)).not.toBeInTheDocument();
    });

    it("shows Court Files in Announcements tab when judgeResults is non-empty", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "judge", roleName: "Judge", faction: "civilian" }),
          playerId: "player-1",
          judgeResults: [{ targetName: "Bob", verdict: "mafia" }],
        }) as ReturnType<typeof useGame>
      );
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.getByText(/court files/i)).toBeInTheDocument();
    });

    it("shows 'Mafia' verdict label in Court Files", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "judge", roleName: "Judge", faction: "civilian" }),
          playerId: "player-1",
          judgeResults: [{ targetName: "Bob", verdict: "mafia" }],
        }) as ReturnType<typeof useGame>
      );
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.getByText(/^mafia$/i)).toBeInTheDocument();
    });

    it("shows 'Innocent' verdict label in Court Files", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "judge", roleName: "Judge", faction: "civilian" }),
          playerId: "player-1",
          judgeResults: [{ targetName: "Carol", verdict: "innocent" }],
        }) as ReturnType<typeof useGame>
      );
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.getByText(/^innocent$/i)).toBeInTheDocument();
    });

    it("does not show Court Files section when judgeResults is empty", () => {
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.queryByText(/court files/i)).not.toBeInTheDocument();
    });

    it("shows submit button in initial state", () => {
      render(<NightPhase />);
      expect(screen.getByText(/submit night actions/i)).toBeInTheDocument();
    });

    it("changes submit button text to 'Update Night Actions' after submitting", () => {
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/submit night actions/i));
      expect(screen.getByText(/update night actions/i)).toBeInTheDocument();
    });
  });

  // ─── Lawyer ───────────────────────────────────────────────────────────────────

  describe("lawyer role", () => {
    beforeEach(() => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "lawyer", roleName: "Lawyer", faction: "mafia" }),
          playerId: "player-1",
        }) as ReturnType<typeof useGame>
      );
    });

    it("shows the Investigate Role action button", () => {
      render(<NightPhase />);
      expect(screen.getByText(/investigate role/i)).toBeInTheDocument();
    });

    it("does not show investigate (detective-style) button", () => {
      render(<NightPhase />);
      expect(screen.queryByText(/^investigate$/i)).not.toBeInTheDocument();
    });

    it("shows Case Files in Announcements tab when lawyerResults is non-empty", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "lawyer", roleName: "Lawyer", faction: "mafia" }),
          playerId: "player-1",
          lawyerResults: [{ targetName: "Bob", roleName: "Detective" }],
        }) as ReturnType<typeof useGame>
      );
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.getByText(/case files/i)).toBeInTheDocument();
    });

    it("shows the target's role name in Case Files", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: nightRoomState,
          myRole: mockRole({ roleId: "lawyer", roleName: "Lawyer", faction: "mafia" }),
          playerId: "player-1",
          lawyerResults: [{ targetName: "Carol", roleName: "Nurse" }],
        }) as ReturnType<typeof useGame>
      );
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.getByText(/^nurse$/i)).toBeInTheDocument();
    });

    it("does not show Case Files section when lawyerResults is empty", () => {
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.queryByText(/case files/i)).not.toBeInTheDocument();
    });

    it("shows submit button in initial state", () => {
      render(<NightPhase />);
      expect(screen.getByText(/submit night actions/i)).toBeInTheDocument();
    });

    it("changes submit button text to 'Update Night Actions' after submitting", () => {
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/submit night actions/i));
      expect(screen.getByText(/update night actions/i)).toBeInTheDocument();
    });
  });

  // ─── submitNightAction payload verification ───────────────────────────────────

  describe("submitNightAction payload verification", () => {
    describe("suspicion vote", () => {
      it("sends the selected player id as suspicionVote", () => {
        const submitNightAction = vi.fn();
        mockUseGame.mockReturnValue(
          makeGameContextValue({
            roomState: nightRoomState,
            myRole: mockRole({ roleId: "nurse", roleName: "Nurse", faction: "civilian" }),
            playerId: "player-1",
            submitNightAction,
          }) as ReturnType<typeof useGame>
        );
        render(<NightPhase />);
        fireEvent.click(screen.getByRole("button", { name: /suspicion vote/i }));
        fireEvent.click(screen.getByRole("button", { name: /^bob$/i }));
        fireEvent.click(screen.getByText(/submit night actions/i));
        expect(submitNightAction).toHaveBeenCalledWith(
          expect.objectContaining({ suspicionVote: "player-2" })
        );
      });

      it("defaults suspicionVote to 'abstain' when no player selected", () => {
        const submitNightAction = vi.fn();
        mockUseGame.mockReturnValue(
          makeGameContextValue({
            roomState: nightRoomState,
            myRole: mockRole({ roleId: "nurse", roleName: "Nurse", faction: "civilian" }),
            playerId: "player-1",
            submitNightAction,
          }) as ReturnType<typeof useGame>
        );
        render(<NightPhase />);
        fireEvent.click(screen.getByText(/submit night actions/i));
        expect(submitNightAction).toHaveBeenCalledWith(
          expect.objectContaining({ suspicionVote: "abstain" })
        );
      });
    });

    describe("priest role", () => {
      let submitNightAction: ReturnType<typeof vi.fn>;

      beforeEach(() => {
        submitNightAction = vi.fn();
        mockUseGame.mockReturnValue(
          makeGameContextValue({
            roomState: nightRoomState,
            myRole: mockRole({ roleId: "priest", roleName: "Priest", faction: "civilian" }),
            playerId: "player-1",
            submitNightAction,
          }) as ReturnType<typeof useGame>
        );
      });

      it("sends priestMode 'kill' and roleAction when kill mode and target are selected", () => {
        render(<NightPhase />);
        fireEvent.click(screen.getByRole("button", { name: /⚔️ kill/i }));
        fireEvent.click(screen.getByRole("button", { name: /kill target/i }));
        fireEvent.click(screen.getByRole("button", { name: /^bob$/i }));
        fireEvent.click(screen.getByText(/submit night actions/i));
        expect(submitNightAction).toHaveBeenCalledWith({
          suspicionVote: "abstain",
          roleAction: "player-2",
          priestMode: "kill",
        });
      });

      it("sends priestMode 'investigate' and roleAction when investigate mode and target are selected", () => {
        render(<NightPhase />);
        fireEvent.click(screen.getByRole("button", { name: /🔍 investigate/i }));
        fireEvent.click(screen.getByRole("button", { name: /investigate target/i }));
        fireEvent.click(screen.getByRole("button", { name: /^carol$/i }));
        fireEvent.click(screen.getByText(/submit night actions/i));
        expect(submitNightAction).toHaveBeenCalledWith({
          suspicionVote: "abstain",
          roleAction: "player-3",
          priestMode: "investigate",
        });
      });

      it("omits priestMode from payload when no mode is selected (abstain)", () => {
        render(<NightPhase />);
        fireEvent.click(screen.getByText(/submit night actions/i));
        expect(submitNightAction).toHaveBeenCalledWith({
          suspicionVote: "abstain",
          roleAction: "abstain",
        });
      });
    });

    describe("journalist role", () => {
      let submitNightAction: ReturnType<typeof vi.fn>;

      beforeEach(() => {
        submitNightAction = vi.fn();
        mockUseGame.mockReturnValue(
          makeGameContextValue({
            roomState: nightRoomState,
            myRole: mockRole({ roleId: "journalist", roleName: "Journalist", faction: "civilian" }),
            playerId: "player-1",
            submitNightAction,
          }) as ReturnType<typeof useGame>
        );
      });

      it("sends roleAction and journalistTarget2 when both targets are selected", () => {
        render(<NightPhase />);
        fireEvent.click(screen.getByRole("button", { name: /research player 1/i }));
        fireEvent.click(screen.getByRole("button", { name: /^bob$/i }));
        fireEvent.click(screen.getByRole("button", { name: /research player 2/i }));
        fireEvent.click(screen.getByRole("button", { name: /^carol$/i }));
        fireEvent.click(screen.getByText(/submit night actions/i));
        expect(submitNightAction).toHaveBeenCalledWith({
          suspicionVote: "abstain",
          roleAction: "player-2",
          journalistTarget2: "player-3",
        });
      });

      it("omits journalistTarget2 when only the first target is selected", () => {
        render(<NightPhase />);
        fireEvent.click(screen.getByRole("button", { name: /research player 1/i }));
        fireEvent.click(screen.getByRole("button", { name: /^bob$/i }));
        fireEvent.click(screen.getByText(/submit night actions/i));
        expect(submitNightAction).toHaveBeenCalledWith({
          suspicionVote: "abstain",
          roleAction: "player-2",
        });
      });

      it("sends abstain payload when no targets are selected", () => {
        render(<NightPhase />);
        fireEvent.click(screen.getByText(/submit night actions/i));
        expect(submitNightAction).toHaveBeenCalledWith({
          suspicionVote: "abstain",
          roleAction: "abstain",
        });
      });
    });

    describe("mafia kill vote (thug role)", () => {
      let submitNightAction: ReturnType<typeof vi.fn>;

      beforeEach(() => {
        submitNightAction = vi.fn();
        mockUseGame.mockReturnValue(
          makeGameContextValue({
            roomState: nightRoomState,
            myRole: mockRole({ roleId: "thug", roleName: "Thug", faction: "mafia", mafiaTeammates: [] }),
            playerId: "player-1",
            submitNightAction,
          }) as ReturnType<typeof useGame>
        );
      });

      it("sends mafiaKillVote with the selected player id", () => {
        render(<NightPhase />);
        fireEvent.click(screen.getByRole("button", { name: /kill vote/i }));
        fireEvent.click(screen.getByRole("button", { name: /^bob$/i }));
        fireEvent.click(screen.getByText(/submit night actions/i));
        expect(submitNightAction).toHaveBeenCalledWith({
          suspicionVote: "abstain",
          mafiaKillVote: "player-2",
        });
      });

      it("sends mafiaKillVote as 'abstain' when the abstain option is explicitly selected", () => {
        render(<NightPhase />);
        fireEvent.click(screen.getByRole("button", { name: /kill vote/i }));
        fireEvent.click(screen.getByRole("button", { name: /^abstain$/i }));
        fireEvent.click(screen.getByText(/submit night actions/i));
        expect(submitNightAction).toHaveBeenCalledWith({
          suspicionVote: "abstain",
          mafiaKillVote: "abstain",
        });
      });

      it("defaults mafiaKillVote to 'abstain' when no selection is made", () => {
        render(<NightPhase />);
        fireEvent.click(screen.getByText(/submit night actions/i));
        expect(submitNightAction).toHaveBeenCalledWith({
          suspicionVote: "abstain",
          mafiaKillVote: "abstain",
        });
      });
    });
  });

  // ─── Private Notifications (Blocked / Seduced / Hypnotized) ──────────────────

  describe("private notifications from last night", () => {
    it("shows blocked notification when player was blocked last night", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: mockRoomState({ phase: "night", round: 2 }),
          myRole: mockRole({ roleId: "nurse", roleName: "Nurse", faction: "civilian" }),
          playerId: "player-1",
          privateNotifications: [{ type: "blocked", round: 1 }],
        }) as ReturnType<typeof useGame>
      );
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.getByText(/you were blocked last night/i)).toBeInTheDocument();
    });

    it("shows seduced notification when player was seduced last night", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: mockRoomState({ phase: "night", round: 2 }),
          myRole: mockRole({ roleId: "bodyguard", roleName: "Bodyguard", faction: "civilian" }),
          playerId: "player-1",
          privateNotifications: [{ type: "seduced", round: 1 }],
        }) as ReturnType<typeof useGame>
      );
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.getByText(/you were seduced last night/i)).toBeInTheDocument();
    });

    it("shows hypnotized notification when player was hypnotized last night", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: mockRoomState({ phase: "night", round: 2 }),
          myRole: mockRole({ roleId: "vixen", roleName: "Vixen", faction: "civilian" }),
          playerId: "player-1",
          privateNotifications: [{ type: "hypnotized", round: 1 }],
        }) as ReturnType<typeof useGame>
      );
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.getByText(/you were hypnotized last night/i)).toBeInTheDocument();
    });

    it("shows priest-investigated-you notification when priest investigated last night", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: mockRoomState({ phase: "night", round: 2 }),
          myRole: mockRole({ roleId: "hypnotist", roleName: "Hypnotist", faction: "civilian" }),
          playerId: "player-1",
          privateNotifications: [{ type: "priest-investigated-you", round: 1 }],
        }) as ReturnType<typeof useGame>
      );
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.getByText(/the priest investigated you last night/i)).toBeInTheDocument();
    });

    it("does not show notifications from older rounds", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: mockRoomState({ phase: "night", round: 3 }),
          myRole: mockRole({ roleId: "nurse", roleName: "Nurse", faction: "civilian" }),
          playerId: "player-1",
          privateNotifications: [{ type: "blocked", round: 1 }],
        }) as ReturnType<typeof useGame>
      );
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.queryByText(/you were blocked last night/i)).not.toBeInTheDocument();
    });

    it("shows the 'Last Night — Private' header when there are notifications", () => {
      mockUseGame.mockReturnValue(
        makeGameContextValue({
          roomState: mockRoomState({ phase: "night", round: 2 }),
          myRole: mockRole({ roleId: "nurse", roleName: "Nurse", faction: "civilian" }),
          playerId: "player-1",
          privateNotifications: [{ type: "blocked", round: 1 }],
        }) as ReturnType<typeof useGame>
      );
      render(<NightPhase />);
      fireEvent.click(screen.getByText(/announcements/i));
      expect(screen.getByText(/last night — private/i)).toBeInTheDocument();
    });
  });
});
