import { useGame } from "@/contexts/GameContext";
import { HostControls } from "@/components/HostControls";
import { getRoleDisplayName } from "@/lib/utils";

export function EliminationPhase() {
  const { roomState, playerId, justBecameHost } = useGame();

  if (!roomState) return null;

  const isHost = roomState.hostId === playerId;
  const event = roomState.eliminationEvent;
  const eliminationRoleId = roomState.eliminationRoleId;
  const mysteryMode = roomState.mysteryMode;

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 space-y-8">
      <div className="max-w-sm w-full text-center space-y-8">
        {event ? (
          <>
            <div className="space-y-2">
              <div className="noir-type text-xs tracking-widest text-[hsl(0_65%_50%/0.6)] uppercase">
                {event.type === "night-kill" ? "Found at Dawn" : "The Vote is Cast"}
              </div>
              <h1 className="noir-headline text-5xl blood-text" style={{ textShadow: "0 0 30px hsl(0 65% 35% / 0.4)" }}>
                Eliminated
              </h1>
            </div>

            <div className="noir-card p-8 space-y-4 border-[hsl(0_65%_35%/0.4)]" style={{ boxShadow: "0 0 30px hsl(0 65% 35% / 0.15)" }}>
              <h2 className="noir-headline text-3xl text-[hsl(40_30%_85%)]">
                {event.playerName}
              </h2>
              <div className="noir-rule">
                <span className="text-[hsl(35_15%_40%)] text-sm italic">
                  {event.type === "night-kill" ? "Killed in the night" : "Voted out by the town"}
                </span>
              </div>
              {!mysteryMode && eliminationRoleId && (
                <div className="mt-2">
                  <span className="noir-type text-xs text-[hsl(35_15%_45%)] uppercase tracking-widest">
                    Role revealed:
                  </span>
                  <span className="ml-2 gold-text text-sm font-semibold">
                    {getRoleDisplayName(eliminationRoleId)}
                  </span>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="space-y-2">
              <div className="noir-type text-xs tracking-widest text-[hsl(43_74%_49%/0.6)] uppercase">
                The Vote
              </div>
              <h1 className="noir-headline text-4xl gold-text">
                No Elimination
              </h1>
            </div>
            <div className="noir-card p-6 text-center">
              <p className="text-[hsl(40_30%_65%)]">
                The vote was tied. No one was eliminated today.
              </p>
              <p className="text-[hsl(35_15%_45%)] text-sm italic mt-2">
                The town continues its search.
              </p>
            </div>
          </>
        )}

        <p className="text-[hsl(35_15%_40%)] text-sm">
          Night falls again shortly...
        </p>

        {/* Host transfer notice */}
        {justBecameHost && (
          <div className="noir-card p-3 border-[hsl(43_74%_49%/0.5)] text-center">
            <p className="gold-text text-sm font-semibold">You are now the Host.</p>
            <p className="text-[hsl(35_15%_45%)] text-sm">Game controls have been passed to you.</p>
          </div>
        )}

        {/* Host controls */}
        {isHost && (
          <div className="w-full">
            <HostControls phase="elimination" />
          </div>
        )}
      </div>
    </div>
  );
}
