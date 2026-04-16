import { useEffect } from "react";
import { useLocation } from "wouter";
import { useGame } from "@/contexts/GameContext";

export function SpectatorView() {
  const [, navigate] = useLocation();
  const { roomState, spectatorName, leaveRoom } = useGame();

  useEffect(() => {
    if (!roomState) {
      navigate("/");
    }
  }, [roomState, navigate]);

  if (!roomState) return null;

  const phase = roomState.phase;
  const round = roomState.round;

  function handleLeave() {
    leaveRoom();
    navigate("/");
  }

  function getPhaseLabel() {
    switch (phase) {
      case "lobby": return "Waiting Room";
      case "role-reveal": return "Role Reveal";
      case "night": return `Night ${round ?? ""}`;
      case "day": return `Day ${round ?? ""}`;
      case "day-voting": return `Voting — Day ${round ?? ""}`;
      case "elimination": return "Elimination";
      case "end": return "Game Over";
      default: return phase;
    }
  }

  const alivePlayers = roomState.players.filter((p) => p.isAlive);
  const eliminatedPlayers = roomState.players.filter((p) => !p.isAlive);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-start p-6">
      <div className="max-w-sm w-full space-y-5">
        {/* Spectator badge */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className="w-2 h-2 rounded-full"
              style={{ background: "hsl(220 40% 55%)" }}
            />
            <span className="noir-type text-xs tracking-widest text-[hsl(220_40%_60%)] uppercase">
              Watching as {spectatorName}
            </span>
          </div>
          <button
            className="noir-type text-xs text-[hsl(35_15%_40%)] hover:text-[hsl(35_15%_60%)] transition-colors"
            onClick={handleLeave}
          >
            Leave
          </button>
        </div>

        {/* Phase header */}
        <div className="text-center space-y-1">
          <div className="noir-type text-xs tracking-widest text-[hsl(43_74%_49%/0.6)] uppercase">
            {roomState.code}
          </div>
          <h1 className="noir-headline text-2xl gold-text">{getPhaseLabel()}</h1>
          {roomState.paused && (
            <p className="text-[hsl(35_15%_45%)] text-sm">Game is paused</p>
          )}
        </div>

        {/* Night progress */}
        {phase === "night" && roomState.nightProgress && (
          <div className="noir-card p-4 text-center">
            <p className="noir-type text-xs tracking-widest text-[hsl(35_15%_45%)] uppercase mb-1">
              Night Actions
            </p>
            <p className="text-[hsl(40_30%_72%)] text-base">
              {roomState.nightProgress.submitted} / {roomState.nightProgress.total} submitted
            </p>
            <p className="text-[hsl(35_15%_40%)] text-xs mt-1">
              Waiting for players to act...
            </p>
          </div>
        )}

        {/* Day results */}
        {phase === "day" && (
          <div className="noir-card p-4 space-y-3">
            {roomState.nightEliminated ? (
              <div className="text-center">
                <p className="noir-type text-xs tracking-widest text-[hsl(35_15%_45%)] uppercase mb-1">
                  Found Dead
                </p>
                <p className="blood-text text-base font-semibold">
                  {roomState.nightEliminated.playerName}
                </p>
              </div>
            ) : (
              <p className="text-[hsl(35_15%_50%)] text-sm text-center">
                No one was killed last night.
              </p>
            )}
            {(roomState.additionalNightEliminated ?? []).map((e, i) => (
              <div key={i} className="text-center">
                <p className="blood-text text-base font-semibold">
                  {e.playerName}
                </p>
              </div>
            ))}
            {roomState.nightSilenced && (
              <div className="text-center border-t border-[hsl(35_15%_20%)] pt-3">
                <p className="noir-type text-xs tracking-widest text-[hsl(35_15%_45%)] uppercase mb-1">
                  Silenced
                </p>
                <p className="text-[hsl(40_30%_65%)] text-sm">
                  {roomState.nightSilenced.playerName}
                </p>
              </div>
            )}
            {roomState.suspicionBoard && roomState.suspicionBoard.length > 0 && (
              <div className="border-t border-[hsl(35_15%_20%)] pt-3 space-y-2">
                <p className="noir-type text-xs tracking-widest text-[hsl(35_15%_45%)] uppercase">
                  Suspicion Board
                </p>
                {roomState.suspicionBoard.map((entry) => (
                  <div key={entry.playerId} className="flex items-center justify-between">
                    <span className="text-sm text-[hsl(40_30%_72%)]">{entry.playerName}</span>
                    <span className="noir-type text-xs gold-text">{entry.count} votes</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Day voting progress */}
        {phase === "day-voting" && roomState.dayVoteProgress && (
          <div className="noir-card p-4 text-center space-y-2">
            <p className="noir-type text-xs tracking-widest text-[hsl(35_15%_45%)] uppercase">
              {roomState.dayVoteLabel ?? "Voting in progress"}
            </p>
            <p className="text-[hsl(40_30%_72%)] text-base">
              {roomState.dayVoteProgress.submitted} / {roomState.dayVoteProgress.total} voted
            </p>
          </div>
        )}

        {/* Elimination event */}
        {phase === "elimination" && roomState.eliminationEvent && (
          <div className="noir-card p-4 text-center">
            <p className="noir-type text-xs tracking-widest text-[hsl(35_15%_45%)] uppercase mb-1">
              {roomState.eliminationEvent.type === "day-vote" ? "Voted Out" : "Eliminated"}
            </p>
            <p className="blood-text text-lg font-semibold">
              {roomState.eliminationEvent.playerName}
            </p>
          </div>
        )}

        {/* End game */}
        {phase === "end" && (
          <div className="noir-card p-4 text-center space-y-2">
            <p className="noir-type text-xs tracking-widest text-[hsl(35_15%_45%)] uppercase">
              Game Over
            </p>
            <p className="noir-headline text-2xl gold-text capitalize">
              {roomState.winner} wins
            </p>
          </div>
        )}

        {/* Player list */}
        <div className="noir-card p-4 space-y-3">
          <p className="noir-type text-xs tracking-widest text-[hsl(35_15%_45%)] uppercase">
            Players
          </p>
          <div className="space-y-1.5">
            {alivePlayers.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between py-1.5 px-2 rounded-sm"
                style={{ background: "hsl(20 18% 10%)" }}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-1.5 h-1.5 rounded-full"
                    style={{
                      background: p.isConnected
                        ? "hsl(120 50% 45%)"
                        : "hsl(35 15% 35%)",
                    }}
                  />
                  <span className="text-sm text-[hsl(40_30%_72%)]">{p.name}</span>
                  {p.isSilenced && (
                    <span className="noir-type text-xs text-[hsl(35_15%_40%)]">silenced</span>
                  )}
                </div>
                {p.isHost && (
                  <span className="noir-type text-xs text-[hsl(43_74%_49%/0.7)] uppercase tracking-wide">
                    host
                  </span>
                )}
              </div>
            ))}
            {eliminatedPlayers.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between py-1.5 px-2 rounded-sm opacity-40"
                style={{ background: "hsl(20 18% 8%)" }}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ background: "hsl(0 50% 30%)" }}
                  />
                  <span className="text-sm text-[hsl(35_15%_40%)] line-through">{p.name}</span>
                </div>
                <span className="noir-type text-xs text-[hsl(0_50%_35%)] uppercase tracking-wide">
                  eliminated
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Spectator count */}
        {roomState.spectators && roomState.spectators.length > 1 && (
          <p className="text-[hsl(35_15%_40%)] text-xs text-center noir-type">
            {roomState.spectators.length} watching
          </p>
        )}
      </div>
    </div>
  );
}
