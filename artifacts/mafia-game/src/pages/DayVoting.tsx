import { useState, useEffect } from "react";
import { useGame } from "@/contexts/GameContext";
import { HostControls } from "@/components/HostControls";

export function DayVoting() {
  const { roomState, playerId, submitDayVote, revoteNotice } = useGame();
  const [localVote, setLocalVote] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setLocalVote(null);
    setSubmitted(false);
  }, [roomState?.dayVoteLabel]);

  if (!roomState) return null;

  const me = roomState.players.find((p) => p.id === playerId);
  const isHost = roomState.hostId === playerId;
  const isAlive = me?.isAlive ?? false;
  const isSilenced = me?.isSilenced ?? false;
  const canVote = isAlive && !isSilenced;

  const serverVote = roomState.dayVoteMyVote;
  const eligibleTargets = roomState.dayVoteEligibleTargets ?? [];
  const progress = roomState.dayVoteProgress;
  const results = roomState.dayVoteResults;
  const label = roomState.dayVoteLabel ?? "Day Vote";

  const hasVoted = submitted || serverVote !== null;
  const currentVote = localVote ?? serverVote ?? null;

  const targetPlayers = eligibleTargets
    .map((id) => roomState.players.find((p) => p.id === id))
    .filter(Boolean) as typeof roomState.players;

  function handleVote() {
    if (!currentVote) return;
    submitDayVote(currentVote);
    setSubmitted(true);
  }

  const totalVotes = results ? Object.values(results).reduce((a, b) => a + b, 0) : 0;
  const maxCount = results ? Math.max(...Object.values(results), 1) : 1;

  return (
    <div className="min-h-screen phase-day flex flex-col p-4 pt-8">
      <div className="max-w-md mx-auto w-full space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="text-[hsl(43_74%_49%/0.6)] text-xs noir-type uppercase tracking-widest">
            Elimination Vote
          </div>
          <h1 className="noir-headline text-3xl gold-text">{label}</h1>

          {revoteNotice && (
            <div className="inline-block px-3 py-1 bg-[hsl(0_65%_35%/0.15)] border border-[hsl(0_65%_35%/0.4)] text-sm blood-text">
              Re-vote among tied players
            </div>
          )}
        </div>

        {/* Progress */}
        {progress && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-[hsl(35_15%_40%)] noir-type">
              <span>Votes cast</span>
              <span>{progress.submitted} / {progress.total}</span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${(progress.submitted / progress.total) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Results — revealed when all voted */}
        {results && (
          <div className="noir-card p-4 space-y-3">
            <div className="noir-type text-xs text-[hsl(43_74%_49%/0.6)] uppercase tracking-widest">
              Vote Results
            </div>
            <div className="space-y-2">
              {Object.entries(results)
                .sort(([, a], [, b]) => b - a)
                .map(([targetId, count]) => {
                  const target = roomState.players.find((p) => p.id === targetId);
                  const pct = Math.round((count / totalVotes) * 100);
                  return (
                    <div key={targetId} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-[hsl(40_30%_70%)]">{target?.name ?? (targetId === "abstain" ? "Abstain" : targetId)}</span>
                        <span className="text-[hsl(35_15%_50%)] text-xs">{count} ({pct}%)</span>
                      </div>
                      <div className="h-1.5 bg-[hsl(20_18%_12%)] overflow-hidden rounded-full">
                        <div
                          className="h-full bg-[hsl(43_74%_45%)] rounded-full transition-all"
                          style={{ width: `${(count / maxCount) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* Voting UI */}
        {!results && canVote && (
          <div className="space-y-3">
            <div className="noir-type text-xs text-[hsl(35_15%_45%)] uppercase tracking-widest">
              Cast Your Vote
            </div>
            <div className="space-y-1.5">
              {targetPlayers.map((p) => (
                <button
                  key={p.id}
                  className={`vote-btn ${currentVote === p.id ? "vote-selected" : ""}`}
                  onClick={() => !hasVoted && setLocalVote(p.id)}
                  disabled={hasVoted}
                >
                  <span className="flex items-center justify-between w-full">
                    <span>{p.name}</span>
                    {currentVote === p.id && <span className="text-xs gold-text">Selected</span>}
                  </span>
                </button>
              ))}
              <button
                className={`vote-btn ${currentVote === "abstain" ? "vote-selected" : ""}`}
                onClick={() => !hasVoted && setLocalVote("abstain")}
                disabled={hasVoted}
              >
                Abstain
              </button>
            </div>

            {!hasVoted && (
              <button
                className="btn-gold w-full py-3"
                onClick={handleVote}
                disabled={!currentVote}
              >
                Submit Vote
              </button>
            )}

            {hasVoted && (
              <div className="text-center text-sm text-[hsl(35_15%_45%)]">
                Vote cast — awaiting others...
              </div>
            )}
          </div>
        )}

        {/* Silenced */}
        {!results && isSilenced && isAlive && (
          <div className="noir-card p-4 text-center space-y-2">
            <p className="gold-text font-semibold">You are silenced.</p>
            <p className="text-[hsl(35_15%_45%)] text-sm">You may not vote in this round.</p>
          </div>
        )}

        {/* Dead observer */}
        {!isAlive && (
          <div className="text-center text-[hsl(35_15%_40%)] text-sm italic">
            You observe as a spirit. The living cast their votes.
          </div>
        )}

        {/* Player list */}
        <div className="noir-card p-4 space-y-2">
          <div className="noir-type text-xs text-[hsl(35_15%_45%)] uppercase tracking-widest mb-1">
            Players
          </div>
          {roomState.players.map((p) => (
            <div key={p.id} className="flex items-center justify-between py-0.5">
              <span className={`text-base ${!p.isAlive ? "line-through text-[hsl(35_15%_30%)]" : p.id === playerId ? "gold-text font-semibold" : "text-[hsl(40_30%_72%)]"}`}>
                {p.name}{p.id === playerId && " (you)"}
              </span>
              <div className="flex gap-2 text-xs">
                {p.isSilenced && p.isAlive && (
                  <span className="gold-text noir-type">silenced</span>
                )}
                {!p.isAlive && (
                  <span className="text-[hsl(35_15%_30%)] noir-type">dead</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Host controls */}
        {isHost && <HostControls phase="day-voting" />}

        <div className="h-8" />
      </div>
    </div>
  );
}
