import { useGame } from "@/contexts/GameContext";
import { HostControls } from "@/components/HostControls";

export function DayPhase() {
  const { roomState, playerId } = useGame();

  if (!roomState) return null;

  const nightElim = roomState.nightEliminated;
  const nightSil = roomState.nightSilenced;
  const board = roomState.suspicionBoard ?? [];
  const me = roomState.players.find((p) => p.id === playerId);
  const isHost = roomState.hostId === playerId;
  const maxVotes = board.length > 0 ? Math.max(...board.map((e) => e.count), 1) : 1;

  return (
    <div className="min-h-screen phase-day flex flex-col p-4 pt-8">
      <div className="max-w-md mx-auto w-full space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="text-[hsl(43_74%_49%/0.6)] text-xs noir-type uppercase tracking-widest">
            Day Breaks
          </div>
          <h1 className="noir-headline text-3xl gold-text">Round {roomState.round ?? 1}</h1>
        </div>

        {/* Night results */}
        {(nightElim || nightSil) && (
          <div className="noir-card p-4 space-y-3">
            <div className="noir-type text-xs text-[hsl(43_74%_49%/0.6)] uppercase tracking-widest">
              Last Night
            </div>

            {nightElim ? (
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[hsl(0_65%_40%)]" />
                  <span className="text-[hsl(40_30%_70%)]">
                    <span className="font-bold blood-text">{nightElim.playerName}</span> was found dead.
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[hsl(120_40%_40%)]" />
                <span className="text-[hsl(40_30%_70%)]">
                  No one was killed last night.
                </span>
              </div>
            )}

            {nightSil && (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[hsl(43_74%_45%)]" />
                <span className="text-[hsl(40_30%_70%)]">
                  <span className="font-bold gold-text">{nightSil.playerName}</span> was silenced and cannot vote today.
                </span>
              </div>
            )}
          </div>
        )}

        {/* Silenced warning */}
        {me?.isSilenced && (
          <div className="noir-card p-3 border-[hsl(43_74%_49%/0.4)] text-center">
            <p className="gold-text text-sm font-semibold">You have been silenced.</p>
            <p className="text-[hsl(35_15%_45%)] text-sm">You may not vote in today's elimination.</p>
          </div>
        )}

        {/* Suspicion board */}
        {board.length > 0 && (
          <div className="noir-card p-4 space-y-3">
            <div className="noir-type text-xs text-[hsl(35_15%_45%)] uppercase tracking-widest">
              Last Night's Suspicion Board
            </div>
            <p className="text-[hsl(35_15%_40%)] text-xs italic">
              Social signal only — no gameplay effect
            </p>
            <div className="space-y-2.5">
              {board
                .slice()
                .sort((a, b) => b.count - a.count)
                .map((entry) => (
                  <div key={entry.playerId} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[hsl(40_30%_70%)]">{entry.playerName}</span>
                      <span className="text-[hsl(35_15%_45%)] text-xs">
                        {entry.count} {entry.count === 1 ? "vote" : "votes"}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[hsl(20_18%_12%)] overflow-hidden">
                      <div
                        className="suspicion-bar h-full"
                        style={{ width: `${(entry.count / maxVotes) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Player list */}
        <div className="noir-card p-4 space-y-2">
          <div className="noir-type text-xs text-[hsl(35_15%_45%)] uppercase tracking-widest mb-1">
            Players
          </div>
          {roomState.players.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between py-1"
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-1.5 h-1.5 rounded-full"
                  style={{
                    background: p.isAlive
                      ? "hsl(120 40% 45%)"
                      : "hsl(0 0% 25%)",
                  }}
                />
                <span className={`text-base ${!p.isAlive ? "line-through text-[hsl(35_15%_30%)]" : p.id === playerId ? "gold-text font-semibold" : "text-[hsl(40_30%_72%)]"}`}>
                  {p.name}
                  {p.id === playerId && " (you)"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                {p.isSilenced && p.isAlive && (
                  <span className="gold-text noir-type">silenced</span>
                )}
                {!p.isAlive && (
                  <span className="text-[hsl(35_15%_30%)] noir-type">eliminated</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Host controls */}
        {isHost && <HostControls phase="day" />}

        {!isHost && (
          <p className="text-[hsl(35_15%_45%)] text-sm text-center">
            Discuss. When ready, the host will open voting.
          </p>
        )}

        <div className="h-8" />
      </div>
    </div>
  );
}
