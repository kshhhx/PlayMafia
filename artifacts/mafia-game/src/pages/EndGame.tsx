import { useGame } from "@/contexts/GameContext";
import type { RoleId, ChronicleEntry } from "@/types";

const ROLE_LABELS: Record<RoleId, string> = {
  bystander: "Bystander",
  detective: "Detective",
  nurse: "Nurse",
  thug: "Thug",
  godfather: "Godfather",
  priest: "Priest",
  judge: "Judge",
  sheriff: "Sheriff",
  bodyguard: "Bodyguard",
  vixen: "Vixen",
  hypnotist: "Hypnotist",
  journalist: "Journalist",
  thief: "Thief",
  lawyer: "Lawyer",
  snitch: "Snitch",
};

const ROLE_EMOJI: Record<RoleId, string> = {
  bystander: "👤",
  detective: "🔍",
  nurse: "💉",
  thug: "🔫",
  godfather: "👑",
  priest: "✝️",
  judge: "⚖️",
  sheriff: "⭐",
  bodyguard: "🛡️",
  vixen: "🦊",
  hypnotist: "🌀",
  journalist: "📰",
  thief: "🗡️",
  lawyer: "📜",
  snitch: "🐀",
};

const ROLE_FACTION: Record<RoleId, "civilian" | "mafia"> = {
  bystander: "civilian",
  detective: "civilian",
  nurse: "civilian",
  thug: "mafia",
  godfather: "mafia",
  priest: "civilian",
  judge: "civilian",
  sheriff: "civilian",
  bodyguard: "civilian",
  vixen: "civilian",
  hypnotist: "civilian",
  journalist: "civilian",
  thief: "mafia",
  lawyer: "mafia",
  snitch: "mafia",
};

export function EndGame() {
  const { roomState, playerId, leaveRoom, restartGame } = useGame();

  if (!roomState) return null;

  const winner = roomState.winner;
  const endRoles = roomState.endRoles ?? {};
  const isMafiaWin = winner === "mafia";
  const isHost = roomState.hostId === playerId;

  const winnerColor = isMafiaWin ? "hsl(0 65% 50%)" : "hsl(200 50% 55%)";
  const winnerLabel = isMafiaWin ? "Mafia Wins" : "Civilians Win";
  const winnerFlavor = isMafiaWin
    ? "The city belongs to the underworld."
    : "Justice prevails — the streets are safe again.";

  function handlePlayAgain() {
    restartGame();
  }

  function handleLeave() {
    leaveRoom();
  }

  const playerResults = Object.entries(endRoles).map(([pid, role]) => {
    const player = roomState.players.find((p) => p.id === pid);
    const faction = ROLE_FACTION[role as RoleId];
    const won =
      (isMafiaWin && faction === "mafia") ||
      (!isMafiaWin && faction === "civilian");
    return {
      id: pid,
      name: player?.name ?? "Unknown Player",
      isAlive: player?.isAlive ?? false,
      role: role as RoleId,
      faction,
      won,
      isMe: pid === playerId,
    };
  });

  const winners = playerResults.filter((p) => p.won);
  const losers = playerResults.filter((p) => !p.won);

  const mafiaPlayers = playerResults.filter((p) => p.faction === "mafia");
  const civilianPlayers = playerResults.filter((p) => p.faction === "civilian");

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full space-y-8 text-center">
        {/* Winner announcement */}
        <div className="space-y-3">
          <div
            className="noir-type text-xs tracking-widest uppercase"
            style={{ color: winnerColor + "99" }}
          >
            Game Over
          </div>
          <h1
            className="noir-headline text-5xl"
            style={{ color: winnerColor, textShadow: `0 0 40px ${winnerColor}40` }}
          >
            {winnerLabel}
          </h1>
          <p className="text-[hsl(35_15%_50%)] italic font-serif text-base">
            {winnerFlavor}
          </p>
        </div>

        {/* Role Reveal grid */}
        {playerResults.length > 0 && (
          <div className="noir-card p-5 space-y-5 text-left">
            <div className="noir-type text-xs text-[hsl(43_74%_49%/0.6)] uppercase tracking-widest">
              The Reveal
            </div>

            {/* Mafia section — shown first for dramatic effect */}
            {mafiaPlayers.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-px flex-1 bg-[hsl(0_65%_35%/0.3)]" />
                  <span
                    className="noir-type text-xs uppercase tracking-widest px-2"
                    style={{ color: "hsl(0 65% 55%)" }}
                  >
                    The Mafia
                  </span>
                  <div className="h-px flex-1 bg-[hsl(0_65%_35%/0.3)]" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {mafiaPlayers.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-col items-center gap-1 rounded-sm px-3 py-3 relative"
                      style={{
                        background: "hsl(0 65% 25% / 0.15)",
                        border: `1px solid ${p.isMe ? "hsl(0 65% 50%)" : "hsl(0 65% 35% / 0.4)"}`,
                        boxShadow: p.isMe ? "0 0 12px hsl(0 65% 40% / 0.3)" : undefined,
                      }}
                    >
                      {p.isMe && (
                        <span
                          className="absolute top-1 right-1.5 text-[9px] noir-type uppercase tracking-widest"
                          style={{ color: "hsl(0 65% 55%)" }}
                        >
                          you
                        </span>
                      )}
                      <span className="text-2xl">{ROLE_EMOJI[p.role]}</span>
                      <span
                        className="noir-type text-[10px] uppercase tracking-widest"
                        style={{ color: "hsl(0 65% 55%)" }}
                      >
                        {ROLE_LABELS[p.role] ?? p.role}
                      </span>
                      <span className="text-xs text-[hsl(35_15%_65%)] truncate max-w-full">
                        {p.name}
                      </span>
                      {!p.isAlive && (
                        <span className="text-[9px] text-[hsl(35_15%_35%)] noir-type uppercase tracking-widest">
                          eliminated
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Civilian section */}
            {civilianPlayers.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-px flex-1 bg-[hsl(200_50%_45%/0.3)]" />
                  <span
                    className="noir-type text-xs uppercase tracking-widest px-2"
                    style={{ color: "hsl(200 50% 60%)" }}
                  >
                    Civilians
                  </span>
                  <div className="h-px flex-1 bg-[hsl(200_50%_45%/0.3)]" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {civilianPlayers.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-col items-center gap-1 rounded-sm px-3 py-3 relative"
                      style={{
                        background: "hsl(200 50% 30% / 0.1)",
                        border: `1px solid ${p.isMe ? "hsl(200 50% 55%)" : "hsl(200 50% 40% / 0.3)"}`,
                        boxShadow: p.isMe ? "0 0 12px hsl(200 50% 45% / 0.3)" : undefined,
                      }}
                    >
                      {p.isMe && (
                        <span
                          className="absolute top-1 right-1.5 text-[9px] noir-type uppercase tracking-widest"
                          style={{ color: "hsl(200 50% 60%)" }}
                        >
                          you
                        </span>
                      )}
                      <span className="text-2xl">{ROLE_EMOJI[p.role]}</span>
                      <span
                        className="noir-type text-[10px] uppercase tracking-widest"
                        style={{ color: "hsl(200 50% 60%)" }}
                      >
                        {ROLE_LABELS[p.role] ?? p.role}
                      </span>
                      <span className="text-xs text-[hsl(35_15%_65%)] truncate max-w-full">
                        {p.name}
                      </span>
                      {!p.isAlive && (
                        <span className="text-[9px] text-[hsl(35_15%_35%)] noir-type uppercase tracking-widest">
                          eliminated
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Per-player outcome summary */}
        {playerResults.length > 0 && (
          <div className="noir-card p-5 space-y-4 text-left">
            <div className="noir-type text-xs text-[hsl(43_74%_49%/0.6)] uppercase tracking-widest">
              Player Outcomes
            </div>

            {/* Winners */}
            {winners.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ background: winnerColor }}
                  />
                  <span
                    className="noir-type uppercase tracking-widest"
                    style={{ color: winnerColor }}
                  >
                    Victory
                  </span>
                </div>
                <div className="space-y-1">
                  {winners.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between px-3 py-2 rounded-sm"
                      style={{
                        background: isMafiaWin
                          ? "hsl(0 65% 35% / 0.08)"
                          : "hsl(200 50% 45% / 0.08)",
                        border: `1px solid ${isMafiaWin ? "hsl(0 65% 35% / 0.2)" : "hsl(200 50% 45% / 0.2)"}`,
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-base ${p.isMe ? "font-bold" : "text-[hsl(40_30%_70%)]"}`}
                          style={p.isMe ? { color: winnerColor } : {}}
                        >
                          {p.name}{p.isMe && " (you)"}
                        </span>
                        {!p.isAlive && (
                          <span className="text-xs text-[hsl(35_15%_35%)]">eliminated</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span
                          className="noir-type uppercase"
                          style={{ color: winnerColor + "99" }}
                        >
                          {ROLE_LABELS[p.role] ?? p.role}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Losers */}
            {losers.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-2 h-2 rounded-full bg-[hsl(35_15%_35%)]" />
                  <span className="text-[hsl(35_15%_45%)] noir-type uppercase tracking-widest">
                    Defeat
                  </span>
                </div>
                <div className="space-y-1">
                  {losers.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between px-3 py-2 rounded-sm bg-[hsl(20_18%_10%)] border border-[hsl(35_15%_18%)]"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-base ${p.isMe ? "font-bold text-[hsl(40_30%_55%)]" : "text-[hsl(35_15%_45%)]"}`}
                        >
                          {p.name}{p.isMe && " (you)"}
                        </span>
                        {!p.isAlive && (
                          <span className="text-xs text-[hsl(35_15%_30%)]">eliminated</span>
                        )}
                      </div>
                      <span className="noir-type text-xs text-[hsl(35_15%_40%)] uppercase">
                        {ROLE_LABELS[p.role] ?? p.role}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Chronicle */}
        {roomState.gameHistory && roomState.gameHistory.length > 0 && (
          <div className="noir-card p-5 space-y-4 text-left">
            <div className="noir-type text-xs text-[hsl(43_74%_49%/0.6)] uppercase tracking-widest">
              The Chronicle
            </div>
            <div className="space-y-4">
              {[...roomState.gameHistory].reverse().map((entry: ChronicleEntry) => {
                const events: string[] = [];
                if (entry.nightKill) {
                  events.push(`${entry.nightKill} was killed by the Mafia.`);
                }
                if (entry.nightSilence) {
                  events.push(`${entry.nightSilence} was silenced.`);
                }
                if (entry.dayElimination) {
                  events.push(`${entry.dayElimination} was voted out.`);
                }
                if (events.length === 0) {
                  events.push("No one was killed.");
                }
                return (
                  <div key={entry.round} className="space-y-1">
                    <div className="noir-type text-xs text-[hsl(43_74%_49%)] uppercase tracking-widest">
                      Round {entry.round}
                    </div>
                    <ul className="space-y-0.5">
                      {events.map((ev, i) => (
                        <li key={i} className="text-sm text-[hsl(35_15%_55%)] pl-3 border-l border-[hsl(35_15%_20%)]">
                          {ev}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3">
          {isHost ? (
            <button className="btn-gold w-full py-3" onClick={handlePlayAgain}>
              Play Again
            </button>
          ) : (
            <>
              <p className="text-[hsl(35_15%_45%)] text-sm italic">
                Waiting for the host to start a new round...
              </p>
              <button
                className="w-full py-3 rounded-sm border border-[hsl(35_15%_25%)] text-[hsl(35_15%_55%)] noir-type text-xs uppercase tracking-widest hover:border-[hsl(35_15%_40%)] hover:text-[hsl(35_15%_70%)] transition-colors"
                onClick={handleLeave}
              >
                Leave Game
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
