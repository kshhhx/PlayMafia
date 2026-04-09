import { useState, useEffect } from "react";
import { useGame } from "@/contexts/GameContext";
import { HostControls } from "@/components/HostControls";
import { GameTabs } from "@/components/GameTabs";
import { RoleCard } from "@/components/RoleCard";
import { PlayerList } from "@/components/PlayerList";
import type { PlayerView } from "@/types";

export function NightPhase() {
  const { roomState, myRole, playerId, submitNightAction, detectiveResults } = useGame();

  const [suspicionVote, setSuspicionVote] = useState<string | null>(null);
  const [roleAction, setRoleAction] = useState<string | null>(null);
  const [mafiaKillVote, setMafiaKillVote] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setSubmitted(false);
    setSuspicionVote(null);
    setRoleAction(null);
    setMafiaKillVote(null);
  }, [roomState?.round]);

  if (!roomState) return null;

  if (!myRole) {
    return (
      <div className="min-h-screen game-phase flex flex-col items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="night-pulse text-[hsl(240_30%_65%/0.7)] text-xs noir-type uppercase tracking-widest">
            Night Falls
          </div>
          <p className="text-[hsl(35_15%_45%)] text-sm">Reconnecting to your session...</p>
        </div>
      </div>
    );
  }

  const me = roomState.players.find((p) => p.id === playerId);
  const isAlive = me?.isAlive ?? false;
  const roleId = myRole.roleId;
  const isMafia = myRole.faction === "mafia";

  const alivePlayers = roomState.players.filter((p) => p.isAlive && p.id !== playerId);
  const allAlivePlayers = roomState.players.filter((p) => p.isAlive);
  const mafiaTeammateIds = new Set((myRole.mafiaTeammates ?? []).map((m) => m.id));
  const mafiaKillTargets = allAlivePlayers.filter((p) => !mafiaTeammateIds.has(p.id) && p.id !== playerId);

  const progress = roomState.nightProgress;
  const mafiaVotes = roomState.mafiaKillVotes ?? {};

  function getKillVoteBorderStyle(targetId: string): React.CSSProperties {
    if (submitted || !mafiaKillVote) return {};
    const count = Object.values(mafiaVotes).filter((v) => v === targetId).length;
    if (count === 0) return {};
    const thickness = count === 1 ? "1px" : count === 2 ? "3px" : "5px";
    return {
      outline: `${thickness} solid hsl(0 65% 50% / 0.75)`,
      boxShadow: `0 0 ${count * 4}px hsl(0 65% 50% / 0.4)`,
    };
  }

  function handleSubmit() {
    const payload: { suspicionVote?: string; roleAction?: string; mafiaKillVote?: string } = {};

    if (suspicionVote) payload.suspicionVote = suspicionVote;
    else payload.suspicionVote = "abstain";

    if (roleId === "detective" || roleId === "nurse" || roleId === "godfather") {
      if (roleAction) payload.roleAction = roleAction;
      else payload.roleAction = "abstain";
    }

    if (roleId === "thug" || roleId === "godfather") {
      if (mafiaKillVote) payload.mafiaKillVote = mafiaKillVote;
      else payload.mafiaKillVote = "abstain";
    }

    submitNightAction(payload);
    setSubmitted(true);
  }

  const isHost = roomState.hostId === playerId;

  if (!isAlive) {
    return (
      <DeadPlayerNightView
        progress={progress}
        round={roomState.round ?? 1}
        isMafia={isMafia}
        mafiaVotes={mafiaVotes}
        players={roomState.players}
        isHost={isHost}
        playerId={playerId}
        myRole={myRole}
      />
    );
  }

  const header = (
    <>
      <div className="night-pulse text-[hsl(240_30%_65%/0.7)] text-xs noir-type uppercase tracking-widest">
        Night Falls
      </div>
      <h1 className="noir-headline text-3xl text-[hsl(240_30%_75%)]">
        Round {roomState.round ?? 1}
      </h1>
      {submitted && (
        <div className="inline-block px-3 py-1 mt-1 bg-[hsl(43_74%_49%/0.1)] border border-[hsl(43_74%_49%/0.3)] text-sm gold-text">
          Action submitted — awaiting others
        </div>
      )}
    </>
  );

  const announcementsContent = (
    <div className="space-y-4">
      {/* Progress */}
      {progress && (
        <div className="noir-card p-4 space-y-2">
          <div className="noir-type text-xs text-[hsl(35_15%_45%)] uppercase tracking-widest">
            Night Progress
          </div>
          <div className="flex justify-between text-xs text-[hsl(35_15%_40%)] noir-type">
            <span>Actions submitted</span>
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

      {/* Mafia kill vote tally (for mafia players) */}
      {isMafia && Object.keys(mafiaVotes).length > 0 && (
        <div className="noir-card p-4 space-y-2">
          <div className="noir-type text-xs text-[hsl(0_65%_50%/0.7)] uppercase tracking-widest">
            Crew Kill Votes
          </div>
          {Object.entries(mafiaVotes).map(([voterId, targetId]) => {
            const voter = roomState.players.find((p) => p.id === voterId);
            const target = roomState.players.find((p) => p.id === targetId);
            return (
              <div key={voterId} className="flex items-center justify-between text-sm">
                <span className="text-[hsl(35_15%_50%)]">{voter?.name ?? voterId}</span>
                <span className="blood-text">{target?.name ?? (targetId === "abstain" ? "Abstain" : targetId)}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Detective investigation history */}
      {roleId === "detective" && detectiveResults.length > 0 && (
        <div className="noir-card p-4 space-y-2">
          <div className="noir-type text-xs text-[hsl(200_50%_55%/0.7)] uppercase tracking-widest">
            Investigation Files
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

      {/* Player list */}
      <div className="noir-card p-4 space-y-2">
        <div className="noir-type text-xs text-[hsl(35_15%_45%)] uppercase tracking-widest mb-1">
          Players
        </div>
        <PlayerList players={roomState.players} playerId={playerId} />
      </div>
    </div>
  );

  const actionsContent = (
    <div className="space-y-5">
      <p className="text-[hsl(35_15%_45%)] text-xs italic">
        Perform all actions in secrecy — do not reveal your choices.
      </p>

      {/* Suspicion vote — no abstain in night phase */}
      <VoteSection
        title="Suspicion Vote"
        subtitle="Social signal only — zero gameplay effect"
        players={alivePlayers}
        selected={suspicionVote}
        onSelect={setSuspicionVote}
        disabled={submitted}
      />

      {/* Detective: investigate */}
      {roleId === "detective" && (
        <VoteSection
          title="Investigate"
          subtitle="You will learn if this player is Mafia or not"
          players={alivePlayers}
          selected={roleAction}
          onSelect={setRoleAction}
          disabled={submitted}
        />
      )}

      {/* Nurse: protect */}
      {roleId === "nurse" && (
        <VoteSection
          title="Protect"
          subtitle="Shield this player from tonight's kill"
          players={alivePlayers}
          selected={roleAction}
          onSelect={setRoleAction}
          disabled={submitted}
        />
      )}

      {/* Godfather: silence — no abstain in night phase */}
      {roleId === "godfather" && (
        <VoteSection
          title="Silence"
          subtitle="Prevent this player from voting tomorrow"
          players={alivePlayers}
          selected={roleAction}
          onSelect={setRoleAction}
          disabled={submitted}
        />
      )}

      {/* Mafia kill vote — no abstain button, border hints for crew votes */}
      {(roleId === "thug" || roleId === "godfather") && (
        <div className="space-y-3">
          <div className="space-y-0.5">
            <div className="noir-type text-xs text-[hsl(0_65%_50%/0.7)] uppercase tracking-widest">
              Kill Vote
            </div>
            <p className="text-[hsl(35_15%_45%)] text-sm">
              Coordinate with your crew. Majority rules.
            </p>
          </div>
          <div className="space-y-1.5">
            {mafiaKillTargets.map((p) => (
              <button
                key={p.id}
                className={`vote-btn ${mafiaKillVote === p.id ? "vote-selected" : ""}`}
                style={getKillVoteBorderStyle(p.id)}
                onClick={() => setMafiaKillVote(p.id)}
                disabled={submitted}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {!submitted && (
        <button
          className="btn-gold w-full py-3 mt-2"
          onClick={handleSubmit}
        >
          Submit Night Actions
        </button>
      )}

      {submitted && (
        <p className="text-center text-[hsl(35_15%_45%)] text-sm">
          Submitted — waiting for others to finish.
        </p>
      )}
    </div>
  );

  const identityContent = <RoleCard role={myRole} />;

  return (
    <GameTabs
      defaultTab="actions"
      forceTab={submitted ? "announcements" : undefined}
      header={header}
      announcements={announcementsContent}
      actions={actionsContent}
      identity={identityContent}
      hostControls={isHost ? <HostControls phase="night" /> : null}
    />
  );
}

function VoteSection({
  title,
  subtitle,
  players,
  selected,
  onSelect,
  showAbstain,
  disabled,
}: {
  title: string;
  subtitle: string;
  players: PlayerView[];
  selected: string | null;
  onSelect: (id: string) => void;
  showAbstain?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-3">
      <div className="space-y-0.5">
        <div className="noir-type text-xs text-[hsl(43_74%_49%/0.6)] uppercase tracking-widest">
          {title}
        </div>
        <p className="text-[hsl(35_15%_45%)] text-sm">{subtitle}</p>
      </div>
      <div className="space-y-1.5">
        {players.map((p) => (
          <button
            key={p.id}
            className={`vote-btn ${selected === p.id ? "vote-selected" : ""}`}
            onClick={() => onSelect(p.id)}
            disabled={disabled}
          >
            <span className="flex items-center justify-between w-full">
              <span>{p.name}</span>
              {selected === p.id && <span className="text-xs gold-text">Selected</span>}
            </span>
          </button>
        ))}
        {showAbstain && (
          <button
            className={`vote-btn ${selected === "abstain" ? "vote-selected" : ""}`}
            onClick={() => onSelect("abstain")}
            disabled={disabled}
          >
            Abstain
          </button>
        )}
      </div>
    </div>
  );
}

function DeadPlayerNightView({
  progress,
  round,
  isMafia,
  mafiaVotes,
  players,
  isHost,
  playerId,
  myRole,
}: {
  progress?: { submitted: number; total: number };
  round: number;
  isMafia: boolean;
  mafiaVotes: Record<string, string>;
  players: PlayerView[];
  isHost: boolean;
  playerId: string | null;
  myRole: import("@/types").RoleRevealInfo;
}) {
  const header = (
    <>
      <div className="night-pulse text-[hsl(240_30%_65%/0.7)] text-xs noir-type uppercase tracking-widest">
        Night Falls
      </div>
      <h1 className="noir-headline text-3xl text-[hsl(240_30%_75%)]">
        Round {round}
      </h1>
    </>
  );

  const announcementsContent = (
    <div className="space-y-4">
      <div className="noir-card p-4 text-center space-y-1">
        <p className="text-[hsl(35_15%_45%)] text-sm italic">
          You have been eliminated. Watch the night unfold.
        </p>
      </div>

      {progress && (
        <div className="noir-card p-4 space-y-2">
          <div className="noir-type text-xs text-[hsl(35_15%_45%)] uppercase tracking-widest">
            Night Progress
          </div>
          <div className="flex justify-between text-xs text-[hsl(35_15%_40%)] noir-type">
            <span>Actions submitted</span>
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

      {isMafia && Object.keys(mafiaVotes).length > 0 && (
        <div className="noir-card p-4 space-y-2">
          <div className="noir-type text-xs text-[hsl(0_65%_50%/0.7)] uppercase tracking-widest">
            Crew Kill Votes
          </div>
          {Object.entries(mafiaVotes).map(([voterId, targetId]) => {
            const voter = players.find((p) => p.id === voterId);
            const target = players.find((p) => p.id === targetId);
            return (
              <div key={voterId} className="flex items-center justify-between text-sm">
                <span className="text-[hsl(35_15%_50%)]">{voter?.name ?? voterId}</span>
                <span className="blood-text">{target?.name ?? (targetId === "abstain" ? "Abstain" : targetId)}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="noir-card p-4 space-y-2">
        <div className="noir-type text-xs text-[hsl(35_15%_45%)] uppercase tracking-widest mb-1">
          Players
        </div>
        <PlayerList players={players} playerId={playerId} />
      </div>
    </div>
  );

  const actionsContent = (
    <div className="noir-card p-4 text-center">
      <p className="text-[hsl(35_15%_45%)] text-sm italic">
        You have been eliminated and may not take actions.
      </p>
    </div>
  );

  return (
    <GameTabs
      defaultTab="announcements"
      header={header}
      announcements={announcementsContent}
      actions={actionsContent}
      identity={<RoleCard role={myRole} />}
      hostControls={isHost ? <HostControls phase="night" /> : null}
    />
  );
}
