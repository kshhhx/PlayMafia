import { useEffect, useState } from "react";
import type { NightEliminatedInfo, NightSilencedInfo, SuspicionEntry } from "@/types";

interface PhaseTransitionScreenProps {
  nightEliminated?: NightEliminatedInfo | null;
  nightSilenced?: NightSilencedInfo | null;
  suspicionBoard?: SuspicionEntry[];
  round?: number | null;
  onDone: () => void;
}

export function PhaseTransitionScreen({
  nightEliminated,
  nightSilenced,
  suspicionBoard,
  round,
  onDone,
}: PhaseTransitionScreenProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const showTimer = setTimeout(() => setVisible(true), 50);
    const doneTimer = setTimeout(() => onDone(), 3000);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(doneTimer);
    };
  }, [onDone]);

  const board = (suspicionBoard ?? []).slice().sort((a, b) => b.count - a.count).slice(0, 5);
  const maxVotes = board.length > 0 ? Math.max(...board.map((e) => e.count), 1) : 1;

  return (
    <div
      className="min-h-screen bg-background flex flex-col items-center justify-center p-6"
      style={{
        opacity: visible ? 1 : 0,
        transition: "opacity 0.4s ease-in",
      }}
    >
      <div className="max-w-sm w-full space-y-6 text-center">
        <div className="space-y-1">
          <div className="noir-type text-xs tracking-widest text-[hsl(43_74%_49%/0.6)] uppercase">
            Dawn Breaks
          </div>
          <h1
            className="noir-headline text-4xl gold-text"
            style={{ textShadow: "0 0 30px hsl(43 74% 49% / 0.3)" }}
          >
            Round {round ?? 1}
          </h1>
        </div>

        <div className="noir-card p-6 space-y-4 text-left border-[hsl(0_65%_35%/0.3)]">
          <div className="noir-type text-xs text-[hsl(43_74%_49%/0.6)] uppercase tracking-widest">
            Last Night
          </div>

          {nightEliminated ? (
            <div className="flex items-start gap-3">
              <div className="mt-1.5 w-2 h-2 rounded-full bg-[hsl(0_65%_40%)] flex-shrink-0" />
              <span className="text-[hsl(40_30%_70%)]">
                <span className="font-bold blood-text">{nightEliminated.playerName}</span>
                {" "}was found dead.
              </span>
            </div>
          ) : (
            <div className="flex items-start gap-3">
              <div className="mt-1.5 w-2 h-2 rounded-full bg-[hsl(120_40%_40%)] flex-shrink-0" />
              <span className="text-[hsl(40_30%_70%)]">No one was killed last night.</span>
            </div>
          )}

          {nightSilenced && (
            <div className="flex items-start gap-3">
              <div className="mt-1.5 w-2 h-2 rounded-full bg-[hsl(43_74%_45%)] flex-shrink-0" />
              <span className="text-[hsl(40_30%_70%)]">
                <span className="font-bold gold-text">{nightSilenced.playerName}</span>
                {" "}was silenced and cannot vote today.
              </span>
            </div>
          )}
        </div>

        {board.length > 0 && (
          <div className="noir-card p-6 space-y-3 text-left">
            <div className="noir-type text-xs text-[hsl(35_15%_45%)] uppercase tracking-widest">
              Suspicion Board
            </div>
            <div className="space-y-2.5">
              {board.map((entry) => (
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

        <p className="text-[hsl(35_15%_35%)] text-xs noir-type uppercase tracking-widest">
          Day begins in a moment...
        </p>
      </div>
    </div>
  );
}
