import { useEffect, useRef, useState } from "react";
import { useGame } from "@/contexts/GameContext";
import { GameTabs, type TabId } from "@/components/GameTabs";
import { RoleCard } from "@/components/RoleCard";
import { RolesInPlay } from "@/components/RolesInPlay";
import { PlayerList } from "@/components/PlayerList";
import { getRoleDisplayName } from "@/lib/utils";

interface DayPhaseProps {
  activeTab?: TabId;
  onTabChange?: (tab: TabId) => void;
}

function useCountdown(deadline: number | null | undefined): number | null {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!deadline) {
      setSecondsLeft(null);
      return;
    }

    function tick() {
      const remaining = Math.max(0, Math.ceil((deadline! - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining > 0) {
        rafRef.current = requestAnimationFrame(tick);
      }
    }

    tick();
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [deadline]);

  return secondsLeft;
}

export function DayPhase({ activeTab, onTabChange }: DayPhaseProps) {
  const { roomState, playerId, myRole, detectiveResults, judgeResults, lawyerResults, journalistResults, priestInvestigateResults, privateNotifications, justBecameHost } = useGame();
  const secondsLeft = useCountdown(roomState?.dayVoteDeadline);

  if (!roomState) return null;

  const nightElim = roomState.nightEliminated;
  const nightSil = roomState.nightSilenced;
  const board = roomState.suspicionBoard ?? [];
  const me = roomState.players.find((p) => p.id === playerId);
  const maxVotes = board.length > 0 ? Math.max(...board.map((e) => e.count), 1) : 1;

  const additionalElim = roomState.additionalNightEliminated ?? [];
  const allEliminatedNames = new Set<string>([
    ...(nightElim ? [nightElim.playerName] : []),
    ...additionalElim.map((e) => e.playerName),
  ]);

  const lastDetectiveResult = detectiveResults.length > 0
    ? detectiveResults[detectiveResults.length - 1]
    : null;
  const lastJudgeResult = judgeResults.length > 0
    ? judgeResults[judgeResults.length - 1]
    : null;
  const lastLawyerResult = lawyerResults.length > 0
    ? lawyerResults[lawyerResults.length - 1]
    : null;
  const lastJournalistResult = journalistResults.length > 0
    ? journalistResults[journalistResults.length - 1]
    : null;
  const lastPriestResult = priestInvestigateResults.length > 0
    ? priestInvestigateResults[priestInvestigateResults.length - 1]
    : null;

  const currentRound = roomState.round ?? 1;
  const lastRoundNotifications = privateNotifications.filter((n) => n.round === currentRound);

  const showNightSil = nightSil && !allEliminatedNames.has(nightSil.playerName);

  const header = (
    <>
      <div className="text-[hsl(43_74%_49%/0.6)] text-xs noir-type uppercase tracking-widest">
        Day Breaks
      </div>
      <h1 className="noir-headline text-3xl gold-text">Round {roomState.round ?? 1}</h1>
    </>
  );

  const announcementsContent = (
    <div className="space-y-4">
      {/* Night results */}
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
            {!roomState.mysteryMode && nightElim.roleId && (
              <div className="ml-4 text-xs text-[hsl(35_15%_45%)]">
                Role revealed: <span className="gold-text font-semibold">{getRoleDisplayName(nightElim.roleId)}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[hsl(120_40%_40%)]" />
            <span className="text-[hsl(40_30%_70%)]">
              No one was killed last night.
            </span>
          </div>
        )}

        {/* Additional eliminations (Sheriff / Priest kills) */}
        {additionalElim.map((e, i) => (
          <div key={i} className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[hsl(0_65%_40%)]" />
              <span className="text-[hsl(40_30%_70%)]">
                <span className="font-bold blood-text">{e.playerName}</span> was found dead.
              </span>
            </div>
            {!roomState.mysteryMode && e.roleId && (
              <div className="ml-4 text-xs text-[hsl(35_15%_45%)]">
                Role revealed: <span className="gold-text font-semibold">{getRoleDisplayName(e.roleId)}</span>
              </div>
            )}
          </div>
        ))}

        {showNightSil && (
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[hsl(43_74%_45%)]" />
            <span className="text-[hsl(40_30%_70%)]">
              <span className="font-bold gold-text">{nightSil!.playerName}</span> was silenced and cannot vote today.
            </span>
          </div>
        )}

        {/* Private notifications from last night */}
        {lastRoundNotifications.length > 0 && (
          <div className="pt-2 mt-1 border-t border-[hsl(270_40%_45%/0.2)] space-y-1">
            <div className="noir-type text-xs text-[hsl(270_40%_55%/0.7)] uppercase tracking-widest mb-1">
              Private
            </div>
            {lastRoundNotifications.map((n, i) => (
              <div key={i} className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 rounded-full bg-[hsl(270_40%_50%)]" />
                <span className="text-[hsl(40_30%_65%)]">
                  {n.type === "blocked" && "You were blocked last night — your ability was discarded."}
                  {n.type === "seduced" && "You were seduced last night — your ability was discarded."}
                  {n.type === "hypnotized" && "You were hypnotized last night — your vote was mirrored."}
                  {n.type === "priest-investigated-you" && "The Priest investigated you last night."}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Detective's private result for last night */}
        {lastDetectiveResult && (
          <div className="pt-2 mt-1 border-t border-[hsl(200_50%_40%/0.2)] flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[hsl(200_50%_45%)]" />
            <span className="text-[hsl(40_30%_65%)] text-sm">
              Your investigation:{" "}
              <span className="font-semibold text-[hsl(200_50%_65%)]">{lastDetectiveResult.targetName}</span>
              {" "}is{" "}
              <span className={lastDetectiveResult.verdict === "mafia" ? "blood-text font-bold" : "text-[hsl(120_40%_50%)] font-semibold"}>
                {lastDetectiveResult.verdict === "mafia" ? "Mafia" : "Innocent"}
              </span>
              .
            </span>
          </div>
        )}

        {/* Judge's private result for last night */}
        {lastJudgeResult && (
          <div className="pt-2 mt-1 border-t border-[hsl(200_50%_40%/0.2)] flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[hsl(200_50%_45%)]" />
            <span className="text-[hsl(40_30%_65%)] text-sm">
              Your court ruling:{" "}
              <span className="font-semibold text-[hsl(200_50%_65%)]">{lastJudgeResult.targetName}</span>
              {" "}is{" "}
              <span className={lastJudgeResult.verdict === "mafia" ? "blood-text font-bold" : "text-[hsl(120_40%_50%)] font-semibold"}>
                {lastJudgeResult.verdict === "mafia" ? "Mafia" : "Innocent"}
              </span>
              .
            </span>
          </div>
        )}

        {/* Lawyer's private result for last night */}
        {lastLawyerResult && (
          <div className="pt-2 mt-1 border-t border-[hsl(0_65%_45%/0.2)] flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[hsl(0_65%_45%)]" />
            <span className="text-[hsl(40_30%_65%)] text-sm">
              Your case file:{" "}
              <span className="font-semibold text-[hsl(40_30%_75%)]">{lastLawyerResult.targetName}</span>
              {" "}is a{" "}
              <span className="gold-text font-bold">{lastLawyerResult.roleName}</span>
              .
            </span>
          </div>
        )}

        {/* Journalist's private result for last night */}
        {lastJournalistResult && (
          <div className="pt-2 mt-1 border-t border-[hsl(200_50%_40%/0.2)]">
            <div className="w-2 h-2 rounded-full bg-[hsl(200_50%_45%)] inline-block mr-2" />
            <span className="text-[hsl(40_30%_65%)] text-sm">
              Your story:{" "}
              <span className="font-semibold text-[hsl(40_30%_75%)]">{lastJournalistResult.target1Name}</span>
              {" "}&{" "}
              <span className="font-semibold text-[hsl(40_30%_75%)]">{lastJournalistResult.target2Name}</span>
              {" "}are{" "}
              <span className={lastJournalistResult.sameTeam ? "text-[hsl(120_40%_50%)] font-semibold" : "blood-text font-semibold"}>
                {lastJournalistResult.sameTeam ? "on the same team" : "on different teams"}
              </span>
              .
            </span>
          </div>
        )}

        {/* Priest's investigate result for last night */}
        {lastPriestResult && (
          <div className="pt-2 mt-1 border-t border-[hsl(200_50%_40%/0.2)] flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[hsl(200_50%_45%)]" />
            <span className="text-[hsl(40_30%_65%)] text-sm">
              Your blessing:{" "}
              <span className="font-semibold text-[hsl(200_50%_65%)]">{lastPriestResult.targetName}</span>
              {" "}is{" "}
              <span className={lastPriestResult.verdict === "mafia" ? "blood-text font-bold" : "text-[hsl(120_40%_50%)] font-semibold"}>
                {lastPriestResult.verdict === "mafia" ? "Mafia" : "Innocent"}
              </span>
              .
            </span>
          </div>
        )}
      </div>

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
            Suspicion Board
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

      {/* Previous vote breakdowns (mystery mode off only) */}
      {!roomState.mysteryMode && roomState.prevSuspicionVoteBreakdown && roomState.prevSuspicionVoteBreakdown.length > 0 && (
        <div className="noir-card p-4 space-y-3">
          <div className="noir-type text-xs text-[hsl(35_15%_45%)] uppercase tracking-widest">
            Last Night Suspicion Votes
          </div>
          <div className="space-y-1">
            {roomState.prevSuspicionVoteBreakdown.map((entry, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-[hsl(40_30%_65%)]">
                <span className="font-medium text-[hsl(40_30%_75%)]">{entry.voterName}</span>
                <span className="text-[hsl(35_15%_40%)]">→</span>
                <span>{entry.targetName}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {!roomState.mysteryMode && roomState.prevDayVoteBreakdown && roomState.prevDayVoteBreakdown.length > 0 && (
        <div className="noir-card p-4 space-y-3">
          <div className="noir-type text-xs text-[hsl(35_15%_45%)] uppercase tracking-widest">
            Previous Elimination Votes
          </div>
          <div className="space-y-1">
            {roomState.prevDayVoteBreakdown.map((entry, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-[hsl(40_30%_65%)]">
                <span className="font-medium text-[hsl(40_30%_75%)]">{entry.voterName}</span>
                <span className="text-[hsl(35_15%_40%)]">→</span>
                <span>{entry.targetName}</span>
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
        <PlayerList players={roomState.players} playerId={playerId} />
      </div>

      {/* Full detective history */}
      {detectiveResults.length > 1 && (
        <div className="noir-card p-4 space-y-2">
          <div className="noir-type text-xs text-[hsl(200_50%_55%/0.7)] uppercase tracking-widest">
            All Investigation Files
          </div>
          <div className="space-y-1">
            {detectiveResults.map((r, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="text-[hsl(40_30%_70%)]">{r.targetName}</span>
                <span className={r.verdict === "mafia" ? "blood-text font-bold" : "text-[hsl(120_40%_50%)]"}>
                  {r.verdict === "mafia" ? "Mafia" : "Innocent"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const actionsContent = (
    <div className="space-y-4">
      {justBecameHost && (
        <div className="noir-card p-3 border-[hsl(43_74%_49%/0.5)] text-center">
          <p className="gold-text text-sm font-semibold">You are now the Host.</p>
          <p className="text-[hsl(35_15%_45%)] text-sm">Game controls have been passed to you.</p>
        </div>
      )}
      <div className="noir-card p-4 text-center space-y-3">
        <p className="text-[hsl(35_15%_45%)] text-sm">
          Discuss and debate — voting opens automatically.
        </p>
        {secondsLeft !== null && secondsLeft > 0 && (
          <div className="space-y-1">
            <div className="noir-type text-xs text-[hsl(35_15%_40%)] uppercase tracking-widest">
              Voting opens in
            </div>
            <div className="noir-headline text-4xl gold-text tabular-nums">
              {secondsLeft}s
            </div>
          </div>
        )}
        {secondsLeft === 0 && (
          <div className="noir-type text-xs text-[hsl(43_74%_49%/0.7)] uppercase tracking-widest animate-pulse">
            Opening voting...
          </div>
        )}
      </div>
    </div>
  );

  const identityContent = myRole ? (
    <div className="space-y-4">
      <RoleCard role={myRole} />
      {!roomState.mysteryMode && roomState.activeRoles && roomState.activeRoles.length > 0 && (
        <RolesInPlay activeRoles={roomState.activeRoles} />
      )}
    </div>
  ) : (
    <div className="noir-card p-4 text-center">
      <p className="text-[hsl(35_15%_45%)] text-sm">Role data unavailable — try rejoining.</p>
    </div>
  );

  return (
    <GameTabs
      defaultTab="announcements"
      header={header}
      announcements={announcementsContent}
      actions={actionsContent}
      identity={identityContent}
      activeTab={activeTab}
      onTabChange={onTabChange}
    />
  );
}
