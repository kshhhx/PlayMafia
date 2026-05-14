import React, { useState, useEffect } from "react";
import { useGame } from "@/contexts/GameContext";
import { HostControls } from "@/components/HostControls";
import { GameTabs, type TabId } from "@/components/GameTabs";
import { RoleCard } from "@/components/RoleCard";
import { RolesInPlay } from "@/components/RolesInPlay";
import { PlayerList } from "@/components/PlayerList";
import type { PlayerView } from "@/types";

interface NightPhaseProps {
  activeTab?: TabId;
  onTabChange?: (tab: TabId) => void;
}

export function NightPhase({ activeTab, onTabChange }: NightPhaseProps) {
  const { roomState, myRole, playerId, submitNightAction, detectiveResults, judgeResults, lawyerResults, journalistResults, priestInvestigateResults, privateNotifications } = useGame();

  const [suspicionVote, setSuspicionVote] = useState<string | null>(null);
  const [roleAction, setRoleAction] = useState<string | null>(null);
  const [mafiaKillVote, setMafiaKillVote] = useState<string | null>(null);
  const [priestMode, setPriestMode] = useState<"kill" | "investigate" | null>(null);
  const [journalistTarget2, setJournalistTarget2] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [openPopup, setOpenPopup] = useState<string | null>(null);

  useEffect(() => {
    setSubmitted(false);
    setSuspicionVote(null);
    setRoleAction(null);
    setMafiaKillVote(null);
    setPriestMode(null);
    setJournalistTarget2(null);
    setOpenPopup(null);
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

  const alivePlayers = roomState.players.filter((p) => p.isAlive);
  const aliveOthers = alivePlayers.filter((p) => p.id !== playerId);
  const mafiaTeammateIds = new Set((myRole.mafiaTeammates ?? []).map((m) => m.id));
  const mafiaKillTargets = alivePlayers;

  const progress = roomState.nightProgress;
  const mafiaVotes = roomState.mafiaKillVotes ?? {};

  const currentRound = roomState.round ?? 1;
  const thisRoundNotifications = privateNotifications.filter((n) => n.round === currentRound - 1);

  function getKillVoteBorderStyle(targetId: string): React.CSSProperties {
    const isTeammate = mafiaTeammateIds.has(targetId);
    const count = Object.values(mafiaVotes).filter((v) => v === targetId).length;

    if (isTeammate && count === 0) {
      return {
        outline: "1px solid hsl(43 74% 49% / 0.5)",
        boxShadow: "0 0 6px hsl(43 74% 49% / 0.25)",
      };
    }
    if (count === 0) return {};
    const thickness = count === 1 ? "1px" : count === 2 ? "3px" : "5px";
    return {
      outline: `${thickness} solid hsl(0 65% 50% / 0.75)`,
      boxShadow: `0 0 ${count * 4}px hsl(0 65% 50% / 0.4)`,
    };
  }

  function handleSubmit() {
    const payload: {
      suspicionVote?: string;
      roleAction?: string;
      mafiaKillVote?: string;
      priestMode?: "kill" | "investigate";
      journalistTarget2?: string;
    } = {};

    payload.suspicionVote = suspicionVote ?? "abstain";

    const hasNightAction = ["detective", "nurse", "godfather", "priest", "judge", "sheriff", "bodyguard", "vixen", "hypnotist", "journalist", "thief", "lawyer", "snitch"].includes(roleId);
    if (hasNightAction) {
      payload.roleAction = roleAction ?? "abstain";
      if (roleId === "priest" && priestMode) {
        payload.priestMode = priestMode;
      }
      if (roleId === "journalist" && journalistTarget2) {
        payload.journalistTarget2 = journalistTarget2;
      }
    }

    if (roleId === "thug" || roleId === "godfather" || roleId === "thief" || roleId === "lawyer" || roleId === "snitch") {
      payload.mafiaKillVote = mafiaKillVote ?? "abstain";
    }

    submitNightAction(payload);
    setSubmitted(true);
  }

  function handleOpenPopup(key: string) {
    setOpenPopup(key === openPopup ? null : key);
  }

  function handleClosePopup() {
    setOpenPopup(null);
  }

  const isHost = roomState.hostId === playerId;

  if (!isAlive) {
    return (
      <DeadPlayerNightView
        progress={progress}
        round={currentRound}
        isMafia={isMafia}
        mafiaVotes={mafiaVotes}
        players={roomState.players}
        isHost={isHost}
        playerId={playerId}
        myRole={myRole}
        activeRoles={roomState.activeRoles}
        mysteryMode={roomState.mysteryMode}
        activeTab={activeTab}
        onTabChange={onTabChange}
      />
    );
  }

  const header = (
    <>
      <div className="night-pulse text-[hsl(240_30%_65%/0.7)] text-xs noir-type uppercase tracking-widest">
        Night Falls
      </div>
      <h1 className="noir-headline text-3xl text-[hsl(240_30%_75%)]">
        Round {currentRound}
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
      {/* Last night private notifications */}
      {thisRoundNotifications.length > 0 && (
        <div className="noir-card p-4 space-y-2">
          <div className="noir-type text-xs text-[hsl(270_40%_60%/0.7)] uppercase tracking-widest">
            Last Night — Private
          </div>
          {thisRoundNotifications.map((n, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <div className="w-2 h-2 rounded-full bg-[hsl(270_40%_50%)]" />
              <span className="text-[hsl(40_30%_65%)]">
                {n.type === "blocked" && "You were blocked last night. Your ability was discarded."}
                {n.type === "seduced" && "You were seduced last night. Your ability was discarded."}
                {n.type === "hypnotized" && "You were hypnotized last night. Your day vote was mirrored."}
                {n.type === "priest-investigated-you" && "The Priest investigated you last night."}
              </span>
            </div>
          ))}
        </div>
      )}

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

      {/* Judge investigation history */}
      {roleId === "judge" && judgeResults.length > 0 && (
        <div className="noir-card p-4 space-y-2">
          <div className="noir-type text-xs text-[hsl(200_50%_55%/0.7)] uppercase tracking-widest">
            Court Files
          </div>
          <div className="space-y-1">
            {judgeResults.map((r, i) => (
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

      {/* Lawyer investigation history */}
      {roleId === "lawyer" && lawyerResults.length > 0 && (
        <div className="noir-card p-4 space-y-2">
          <div className="noir-type text-xs text-[hsl(0_65%_50%/0.7)] uppercase tracking-widest">
            Case Files
          </div>
          <div className="space-y-1">
            {lawyerResults.map((r, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="text-[hsl(40_30%_70%)]">{r.targetName}</span>
                <span className="gold-text font-semibold">{r.roleName}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Journalist results */}
      {roleId === "journalist" && journalistResults.length > 0 && (
        <div className="noir-card p-4 space-y-2">
          <div className="noir-type text-xs text-[hsl(200_50%_55%/0.7)] uppercase tracking-widest">
            Research Files
          </div>
          <div className="space-y-2">
            {journalistResults.map((r, i) => (
              <div key={i} className="text-sm">
                <span className="text-[hsl(40_30%_70%)]">{r.target1Name}</span>
                <span className="text-[hsl(35_15%_45%)]"> & </span>
                <span className="text-[hsl(40_30%_70%)]">{r.target2Name}</span>
                <span className="text-[hsl(35_15%_45%)]"> — </span>
                <span className={r.sameTeam ? "text-[hsl(120_40%_50%)] font-semibold" : "blood-text font-semibold"}>
                  {r.sameTeam ? "Same team" : "Different teams"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Priest investigate results */}
      {roleId === "priest" && priestInvestigateResults.length > 0 && (
        <div className="noir-card p-4 space-y-2">
          <div className="noir-type text-xs text-[hsl(200_50%_55%/0.7)] uppercase tracking-widest">
            Holy Records
          </div>
          <div className="space-y-1">
            {priestInvestigateResults.map((r, i) => (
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

  const suspicionPlayerName = suspicionVote
    ? alivePlayers.find((p) => p.id === suspicionVote)?.name ?? null
    : null;
  const roleActionPlayerName = roleAction
    ? alivePlayers.find((p) => p.id === roleAction)?.name ?? null
    : null;
  const killVotePlayerName = mafiaKillVote === "abstain"
    ? "Abstain"
    : mafiaKillVote
    ? mafiaKillTargets.find((p) => p.id === mafiaKillVote)?.name ?? null
    : null;
  const journalist2PlayerName = journalistTarget2
    ? alivePlayers.find((p) => p.id === journalistTarget2)?.name ?? null
    : null;

  const actionsContent = (
    <div className="space-y-4">
      <p className="text-[hsl(35_15%_45%)] text-xs italic">
        Perform all actions in secrecy — do not reveal your choices.
      </p>

      {/* Suspicion vote — includes self, no abstain in night phase */}
      <ActionButton
        emoji="🤔"
        label="Suspicion Vote"
        color="gold"
        selectedName={suspicionPlayerName}
        isOpen={openPopup === "suspicion"}
        onToggle={() => handleOpenPopup("suspicion")}
        onClose={handleClosePopup}
        disabled={false}
      >
        <PlayerPickerList
          players={alivePlayers}
          selected={suspicionVote}
          onSelect={(id) => {
            setSuspicionVote(id);
            handleClosePopup();
          }}
          disabled={false}
        />
      </ActionButton>

      {/* Detective: investigate — excludes self */}
      {roleId === "detective" && (
        <ActionButton
          emoji="🔍"
          label="Investigate"
          color="blue"
          selectedName={roleActionPlayerName}
          isOpen={openPopup === "investigate"}
          onToggle={() => handleOpenPopup("investigate")}
          onClose={handleClosePopup}
          disabled={false}
        >
          <PlayerPickerList
            players={aliveOthers}
            selected={roleAction}
            onSelect={(id) => {
              setRoleAction(id);
              handleClosePopup();
            }}
            disabled={false}
          />
        </ActionButton>
      )}

      {/* Judge: investigate — excludes self */}
      {roleId === "judge" && (
        <ActionButton
          emoji="⚖️"
          label="Investigate"
          color="blue"
          selectedName={roleActionPlayerName}
          isOpen={openPopup === "judge-investigate"}
          onToggle={() => handleOpenPopup("judge-investigate")}
          onClose={handleClosePopup}
          disabled={false}
        >
          <PlayerPickerList
            players={aliveOthers}
            selected={roleAction}
            onSelect={(id) => {
              setRoleAction(id);
              handleClosePopup();
            }}
            disabled={false}
          />
        </ActionButton>
      )}

      {/* Nurse: protect — excludes self */}
      {roleId === "nurse" && (
        <ActionButton
          emoji="🩺"
          label="Protect / Save"
          color="green"
          selectedName={roleActionPlayerName}
          isOpen={openPopup === "protect"}
          onToggle={() => handleOpenPopup("protect")}
          onClose={handleClosePopup}
          disabled={false}
        >
          <PlayerPickerList
            players={aliveOthers}
            selected={roleAction}
            onSelect={(id) => {
              setRoleAction(id);
              handleClosePopup();
            }}
            disabled={false}
          />
        </ActionButton>
      )}

      {/* Sheriff: kill — excludes self */}
      {roleId === "sheriff" && (
        <ActionButton
          emoji="🔫"
          label="Kill Target"
          color="red"
          selectedName={roleActionPlayerName}
          isOpen={openPopup === "sheriff-kill"}
          onToggle={() => handleOpenPopup("sheriff-kill")}
          onClose={handleClosePopup}
          disabled={false}
        >
          <PlayerPickerList
            players={aliveOthers}
            selected={roleAction}
            onSelect={(id) => {
              setRoleAction(id);
              handleClosePopup();
            }}
            disabled={false}
          />
        </ActionButton>
      )}

      {/* Bodyguard: protect — excludes self */}
      {roleId === "bodyguard" && (
        <ActionButton
          emoji="🛡️"
          label="Protect"
          color="green"
          selectedName={roleActionPlayerName}
          isOpen={openPopup === "bodyguard"}
          onToggle={() => handleOpenPopup("bodyguard")}
          onClose={handleClosePopup}
          disabled={false}
        >
          <PlayerPickerList
            players={aliveOthers}
            selected={roleAction}
            onSelect={(id) => {
              setRoleAction(id);
              handleClosePopup();
            }}
            disabled={false}
          />
        </ActionButton>
      )}

      {/* Vixen: seduce — excludes self */}
      {roleId === "vixen" && (
        <ActionButton
          emoji="💋"
          label="Seduce"
          color="purple"
          selectedName={roleActionPlayerName}
          isOpen={openPopup === "vixen"}
          onToggle={() => handleOpenPopup("vixen")}
          onClose={handleClosePopup}
          disabled={false}
        >
          <PlayerPickerList
            players={aliveOthers}
            selected={roleAction}
            onSelect={(id) => {
              setRoleAction(id);
              handleClosePopup();
            }}
            disabled={false}
          />
        </ActionButton>
      )}

      {/* Hypnotist: hypnotize — excludes self */}
      {roleId === "hypnotist" && (
        <ActionButton
          emoji="🌀"
          label="Hypnotize"
          color="purple"
          selectedName={roleActionPlayerName}
          isOpen={openPopup === "hypnotist"}
          onToggle={() => handleOpenPopup("hypnotist")}
          onClose={handleClosePopup}
          disabled={false}
        >
          <PlayerPickerList
            players={aliveOthers}
            selected={roleAction}
            onSelect={(id) => {
              setRoleAction(id);
              handleClosePopup();
            }}
            disabled={false}
          />
        </ActionButton>
      )}

      {/* Priest: mode toggle + target */}
      {roleId === "priest" && (
        <div className="space-y-2">
          <div className="noir-type text-xs text-[hsl(35_15%_45%)] uppercase tracking-widest">
            Choose Ability
          </div>
          <div className="flex gap-2">
            <button
              className={`vote-btn flex-1 ${priestMode === "kill" ? "vote-selected" : ""}`}
              onClick={() => setPriestMode("kill")}
            >
              ⚔️ Kill
            </button>
            <button
              className={`vote-btn flex-1 ${priestMode === "investigate" ? "vote-selected" : ""}`}
              onClick={() => setPriestMode("investigate")}
            >
              🔍 Investigate
            </button>
          </div>
          <ActionButton
            emoji="✝️"
            label={priestMode === "kill" ? "Kill Target" : priestMode === "investigate" ? "Investigate Target" : "Choose Target"}
            color={priestMode === "kill" ? "red" : "blue"}
            selectedName={roleActionPlayerName}
            isOpen={openPopup === "priest"}
            onToggle={() => handleOpenPopup("priest")}
            onClose={handleClosePopup}
            disabled={false}
          >
            <PlayerPickerList
              players={aliveOthers}
              selected={roleAction}
              onSelect={(id) => {
                setRoleAction(id);
                handleClosePopup();
              }}
              disabled={false}
            />
          </ActionButton>
        </div>
      )}

      {/* Journalist: two-player picker */}
      {roleId === "journalist" && (
        <div className="space-y-2">
          <ActionButton
            emoji="📰"
            label="Research Player 1"
            color="blue"
            selectedName={roleActionPlayerName}
            isOpen={openPopup === "journalist1"}
            onToggle={() => handleOpenPopup("journalist1")}
            onClose={handleClosePopup}
            disabled={false}
          >
            <PlayerPickerList
              players={alivePlayers}
              selected={roleAction}
              onSelect={(id) => {
                setRoleAction(id);
                handleClosePopup();
              }}
              disabled={false}
            />
          </ActionButton>
          <ActionButton
            emoji="📰"
            label="Research Player 2"
            color="blue"
            selectedName={journalist2PlayerName}
            isOpen={openPopup === "journalist2"}
            onToggle={() => handleOpenPopup("journalist2")}
            onClose={handleClosePopup}
            disabled={false}
          >
            <PlayerPickerList
              players={alivePlayers}
              selected={journalistTarget2}
              onSelect={(id) => {
                setJournalistTarget2(id);
                handleClosePopup();
              }}
              disabled={false}
            />
          </ActionButton>
        </div>
      )}

      {/* Thief: block — excludes self */}
      {roleId === "thief" && (
        <ActionButton
          emoji="🚫"
          label="Block"
          color="red"
          selectedName={roleActionPlayerName}
          isOpen={openPopup === "thief"}
          onToggle={() => handleOpenPopup("thief")}
          onClose={handleClosePopup}
          disabled={false}
        >
          <PlayerPickerList
            players={aliveOthers}
            selected={roleAction}
            onSelect={(id) => {
              setRoleAction(id);
              handleClosePopup();
            }}
            disabled={false}
          />
        </ActionButton>
      )}

      {/* Lawyer: investigate exact role — excludes self */}
      {roleId === "lawyer" && (
        <ActionButton
          emoji="⚖️"
          label="Investigate Role"
          color="red"
          selectedName={roleActionPlayerName}
          isOpen={openPopup === "lawyer"}
          onToggle={() => handleOpenPopup("lawyer")}
          onClose={handleClosePopup}
          disabled={false}
        >
          <PlayerPickerList
            players={aliveOthers}
            selected={roleAction}
            onSelect={(id) => {
              setRoleAction(id);
              handleClosePopup();
            }}
            disabled={false}
          />
        </ActionButton>
      )}

      {/* Snitch: badmouth — excludes self */}
      {roleId === "snitch" && (
        <ActionButton
          emoji="🤫"
          label="Badmouth"
          color="red"
          selectedName={roleActionPlayerName}
          isOpen={openPopup === "snitch"}
          onToggle={() => handleOpenPopup("snitch")}
          onClose={handleClosePopup}
          disabled={false}
        >
          <PlayerPickerList
            players={aliveOthers}
            selected={roleAction}
            onSelect={(id) => {
              setRoleAction(id);
              handleClosePopup();
            }}
            disabled={false}
          />
        </ActionButton>
      )}

      {/* Mafia kill vote — includes self + teammates (friendly fire); abstain stays available */}
      {(roleId === "thug" || roleId === "godfather" || roleId === "thief" || roleId === "lawyer" || roleId === "snitch") && (
        <ActionButton
          emoji="🔫"
          label="Kill Vote"
          color="red"
          selectedName={killVotePlayerName}
          isOpen={openPopup === "kill"}
          onToggle={() => handleOpenPopup("kill")}
          onClose={handleClosePopup}
          disabled={false}
        >
          <PlayerPickerList
            players={mafiaKillTargets}
            selected={mafiaKillVote}
            onSelect={(id) => {
              setMafiaKillVote(id);
              handleClosePopup();
            }}
            disabled={false}
            getBorderStyle={getKillVoteBorderStyle}
            getLabel={(p) => mafiaTeammateIds.has(p.id) ? "(crew)" : null}
          />
          <div className="mt-1.5">
            <button
              className={`vote-btn w-full ${mafiaKillVote === "abstain" ? "vote-selected" : ""}`}
              onClick={() => { setMafiaKillVote("abstain"); handleClosePopup(); }}
            >
              Abstain
            </button>
          </div>
        </ActionButton>
      )}

      {/* Godfather: silence — excludes self, no abstain in night phase */}
      {roleId === "godfather" && (
        <ActionButton
          emoji="🤐"
          label="Silence"
          color="purple"
          selectedName={roleActionPlayerName}
          isOpen={openPopup === "silence"}
          onToggle={() => handleOpenPopup("silence")}
          onClose={handleClosePopup}
          disabled={false}
        >
          <PlayerPickerList
            players={aliveOthers}
            selected={roleAction}
            onSelect={(id) => {
              setRoleAction(id);
              handleClosePopup();
            }}
            disabled={false}
          />
        </ActionButton>
      )}

      <button
        className="btn-gold w-full py-3 mt-2"
        onClick={handleSubmit}
      >
        {submitted ? "Update Night Actions" : "Submit Night Actions"}
      </button>

      {submitted && (
        <p className="text-center text-[hsl(35_15%_45%)] text-sm">
          Actions submitted — you may still change your selections.
        </p>
      )}
    </div>
  );

  const identityContent = (
    <div className="space-y-4">
      <RoleCard role={myRole} />
      {!roomState.mysteryMode && roomState.activeRoles && roomState.activeRoles.length > 0 && (
        <RolesInPlay activeRoles={roomState.activeRoles} />
      )}
    </div>
  );

  return (
    <GameTabs
      defaultTab="actions"
      header={header}
      announcements={announcementsContent}
      actions={actionsContent}
      identity={identityContent}
      hostControls={isHost ? <HostControls phase="night" /> : null}
      activeTab={activeTab}
      onTabChange={onTabChange}
    />
  );
}

type ActionColor = "gold" | "blue" | "green" | "red" | "purple";

const colorMap: Record<ActionColor, { bg: string; border: string; text: string; glow: string; subtitleColor: string }> = {
  gold:   { bg: "hsl(43 74% 49% / 0.08)",  border: "hsl(43 74% 49% / 0.5)",  text: "hsl(43 74% 60%)",    glow: "hsl(43 74% 49% / 0.25)",  subtitleColor: "hsl(43 74% 49%)" },
  blue:   { bg: "hsl(200 50% 45% / 0.08)", border: "hsl(200 50% 50% / 0.5)", text: "hsl(200 50% 65%)",   glow: "hsl(200 50% 45% / 0.25)", subtitleColor: "hsl(200 50% 60%)" },
  green:  { bg: "hsl(120 40% 35% / 0.08)", border: "hsl(120 40% 40% / 0.5)", text: "hsl(120 40% 55%)",   glow: "hsl(120 40% 35% / 0.25)", subtitleColor: "hsl(120 40% 50%)" },
  red:    { bg: "hsl(0 65% 35% / 0.08)",   border: "hsl(0 65% 45% / 0.5)",   text: "hsl(0 65% 60%)",    glow: "hsl(0 65% 35% / 0.25)",   subtitleColor: "hsl(0 65% 55%)" },
  purple: { bg: "hsl(270 40% 45% / 0.08)", border: "hsl(270 40% 50% / 0.5)", text: "hsl(270 40% 65%)",   glow: "hsl(270 40% 45% / 0.25)", subtitleColor: "hsl(270 40% 60%)" },
};

function ActionButton({
  emoji,
  label,
  color,
  selectedName,
  isOpen,
  onToggle,
  onClose,
  disabled,
  children,
}: {
  emoji: string;
  label: string;
  color: ActionColor;
  selectedName: string | null;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const c = colorMap[color];

  return (
    <>
      <button
        className="action-btn w-full"
        style={{
          background: isOpen ? c.bg : "hsl(22 18% 8%)",
          border: `1px solid ${isOpen ? c.border : "hsl(35 25% 18%)"}`,
          boxShadow: isOpen ? `0 0 12px ${c.glow}` : "none",
          opacity: disabled ? 0.55 : 1,
          cursor: disabled ? "not-allowed" : "pointer",
        }}
        onClick={disabled ? undefined : onToggle}
        disabled={disabled}
        aria-expanded={isOpen}
      >
        <span className="action-btn-emoji">{emoji}</span>
        <span className="action-btn-content">
          <span className="action-btn-label" style={{ color: isOpen ? c.text : "hsl(40 30% 75%)" }}>
            {label}
          </span>
          {selectedName && (
            <span className="action-btn-selected" style={{ color: c.subtitleColor }}>
              {selectedName}
            </span>
          )}
          {!selectedName && (
            <span className="action-btn-hint">Tap to pick a player</span>
          )}
        </span>
        <span className="action-btn-chevron" style={{ color: isOpen ? c.text : "hsl(35 15% 35%)" }}>
          ▼
        </span>
      </button>

      {isOpen && (
        <div className="action-modal-overlay" onClick={onClose}>
          <div
            className="action-modal"
            style={{ borderColor: c.border, boxShadow: `0 8px 24px rgba(0,0,0,0.75), 0 0 16px ${c.glow}` }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="action-modal-header">
              <span className="action-modal-title" style={{ color: c.text }}>
                {emoji} {label}
              </span>
              <button className="action-modal-close" onClick={onClose} aria-label="Close">
                ✕
              </button>
            </div>
            {children}
          </div>
        </div>
      )}
    </>
  );
}

function PlayerPickerList({
  players,
  selected,
  onSelect,
  disabled,
  getBorderStyle,
  getLabel,
}: {
  players: PlayerView[];
  selected: string | null;
  onSelect: (id: string) => void;
  disabled?: boolean;
  getBorderStyle?: (id: string) => React.CSSProperties;
  getLabel?: (p: PlayerView) => string | null;
}) {
  return (
    <div className="space-y-1.5 max-h-60 overflow-y-auto">
      {players.map((p) => {
        const extraLabel = getLabel ? getLabel(p) : null;
        return (
          <button
            key={p.id}
            className={`vote-btn ${selected === p.id ? "vote-selected" : ""}`}
            style={getBorderStyle ? getBorderStyle(p.id) : undefined}
            onClick={() => onSelect(p.id)}
            disabled={disabled}
          >
            <span className="flex items-center justify-between w-full">
              <span>
                {p.name}
                {extraLabel && <span className="ml-2 text-xs gold-text">{extraLabel}</span>}
              </span>
              {selected === p.id && <span className="text-xs gold-text">Selected</span>}
            </span>
          </button>
        );
      })}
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
  activeRoles,
  mysteryMode,
  activeTab,
  onTabChange,
}: {
  progress?: { submitted: number; total: number };
  round: number;
  isMafia: boolean;
  mafiaVotes: Record<string, string>;
  players: PlayerView[];
  isHost: boolean;
  playerId: string | null;
  myRole: import("@/types").RoleRevealInfo;
  activeRoles?: Array<{ roleId: import("@/types").RoleId; count: number }>;
  mysteryMode?: boolean;
  activeTab?: TabId;
  onTabChange?: (tab: TabId) => void;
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

  const identityContent = (
    <div className="space-y-4">
      <RoleCard role={myRole} />
      {!mysteryMode && activeRoles && activeRoles.length > 0 && (
        <RolesInPlay activeRoles={activeRoles} />
      )}
    </div>
  );

  return (
    <GameTabs
      defaultTab="announcements"
      header={header}
      announcements={announcementsContent}
      actions={actionsContent}
      identity={identityContent}
      hostControls={isHost ? <HostControls phase="night" /> : null}
      activeTab={activeTab}
      onTabChange={onTabChange}
    />
  );
}

