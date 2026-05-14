import { useGame } from "@/contexts/GameContext";

interface HostControlsProps {
  phase?: string;
}

export function HostControls({ phase }: HostControlsProps) {
  const { roomState, pauseGame, resumeGame, endGame, startDayVote, nextRound } = useGame();

  if (!roomState) return null;

  const isDay = phase === "day";
  const isNight = phase === "night";
  const isElimination = phase === "elimination";
  const isPaused = roomState.paused;
  const showNextRound = (isNight || isElimination) && !isPaused;

  return (
    <div className="noir-card p-4 space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <div className="h-px flex-1 bg-[hsl(43_74%_49%/0.2)]" />
        <span className="noir-type text-xs text-[hsl(43_74%_49%/0.6)] uppercase tracking-widest">Host Controls</span>
        <div className="h-px flex-1 bg-[hsl(43_74%_49%/0.2)]" />
      </div>

      <div className="flex flex-wrap gap-2">
        {isDay && !isPaused && (
          <button className="btn-gold text-sm" onClick={startDayVote}>
            Open Voting
          </button>
        )}
        {showNextRound && (
          <button className="btn-gold text-sm" onClick={nextRound}>
            Next Round
          </button>
        )}
        {!isPaused ? (
          <button className="btn-ghost text-sm" onClick={pauseGame}>
            Pause Game
          </button>
        ) : (
          <button className="btn-gold text-sm" onClick={resumeGame}>
            Resume Game
          </button>
        )}
        <button className="btn-danger text-sm" onClick={endGame}>
          End Game
        </button>
      </div>
    </div>
  );
}
