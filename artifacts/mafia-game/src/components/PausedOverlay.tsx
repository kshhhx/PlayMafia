import { useGame } from "@/contexts/GameContext";

export function PausedOverlay() {
  const { roomState, playerId, resumeGame } = useGame();

  if (!roomState?.paused) return null;

  const isHost = roomState.hostId === playerId;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="noir-card max-w-sm w-full mx-4 p-8 text-center space-y-6">
        <div className="space-y-1">
          <div className="noir-type text-xs text-[hsl(43_74%_49%/0.6)] uppercase tracking-widest mb-3">
            — Game Paused —
          </div>
          <h2 className="noir-headline text-2xl gold-text">Hold Your Cards</h2>
          <p className="text-[hsl(35_15%_55%)] mt-2">
            A player has stepped away. The game awaits.
          </p>
        </div>

        {isHost && (
          <button className="btn-gold w-full" onClick={resumeGame}>
            Resume Game
          </button>
        )}

        {!isHost && (
          <p className="noir-type text-sm text-[hsl(35_15%_45%)]">
            Waiting for the host to resume...
          </p>
        )}
      </div>
    </div>
  );
}
