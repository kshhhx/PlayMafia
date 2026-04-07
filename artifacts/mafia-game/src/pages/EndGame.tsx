import { useGame } from "@/contexts/GameContext";
import { useLocation } from "wouter";
import type { RoleId } from "@/types";

const ROLE_LABELS: Record<RoleId, string> = {
  bystander: "Bystander",
  detective: "Detective",
  nurse: "Nurse",
  thug: "Thug",
  godfather: "Godfather",
};

const ROLE_FACTION: Record<RoleId, "civilian" | "mafia"> = {
  bystander: "civilian",
  detective: "civilian",
  nurse: "civilian",
  thug: "mafia",
  godfather: "mafia",
};

export function EndGame() {
  const { roomState, playerId, leaveRoom } = useGame();
  const [, navigate] = useLocation();

  if (!roomState) return null;

  const winner = roomState.winner;
  const endRoles = roomState.endRoles ?? {};
  const isMafiaWin = winner === "mafia";

  const winnerColor = isMafiaWin ? "hsl(0 65% 50%)" : "hsl(200 50% 55%)";
  const winnerLabel = isMafiaWin ? "Mafia Wins" : "Civilians Win";
  const winnerFlavor = isMafiaWin
    ? "The city belongs to the underworld."
    : "Justice prevails — the streets are safe again.";

  function handlePlayAgain() {
    leaveRoom();
    navigate("/");
  }

  const civilians = Object.entries(endRoles).filter(([, r]) => ROLE_FACTION[r as RoleId] === "civilian");
  const mafioso = Object.entries(endRoles).filter(([, r]) => ROLE_FACTION[r as RoleId] === "mafia");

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

        {/* Role reveal */}
        {Object.keys(endRoles).length > 0 && (
          <div className="noir-card p-5 space-y-4">
            <div className="noir-type text-xs text-[hsl(43_74%_49%/0.6)] uppercase tracking-widest">
              The Truth Revealed
            </div>

            <div className="space-y-4">
              {/* Mafia */}
              {mafioso.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs">
                    <div className="w-2 h-2 rounded-full bg-[hsl(0_65%_40%)]" />
                    <span className="blood-text noir-type uppercase tracking-widest">Mafia</span>
                  </div>
                  <div className="space-y-1">
                    {mafioso.map(([pid, role]) => {
                      const player = roomState.players.find((p) => p.id === pid);
                      const isMe = pid === playerId;
                      return (
                        <div key={pid} className="flex items-center justify-between px-3 py-2 rounded-sm bg-[hsl(0_65%_35%/0.08)] border border-[hsl(0_65%_35%/0.2)]">
                          <span className={`text-base ${isMe ? "blood-text font-bold" : "text-[hsl(40_30%_70%)]"}`}>
                            {player?.name ?? pid}{isMe && " (you)"}
                          </span>
                          <span className="noir-type text-xs text-[hsl(0_65%_50%/0.7)] uppercase">
                            {ROLE_LABELS[role as RoleId] ?? role}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Civilians */}
              {civilians.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs">
                    <div className="w-2 h-2 rounded-full bg-[hsl(200_50%_45%)]" />
                    <span className="text-[hsl(200_50%_55%)] noir-type uppercase tracking-widest">Civilians</span>
                  </div>
                  <div className="space-y-1">
                    {civilians.map(([pid, role]) => {
                      const player = roomState.players.find((p) => p.id === pid);
                      const isMe = pid === playerId;
                      return (
                        <div key={pid} className="flex items-center justify-between px-3 py-2 rounded-sm bg-[hsl(200_50%_45%/0.06)] border border-[hsl(200_50%_45%/0.15)]">
                          <span className={`text-base ${isMe ? "text-[hsl(200_50%_70%)] font-bold" : "text-[hsl(40_30%_70%)]"}`}>
                            {player?.name ?? pid}{isMe && " (you)"}
                          </span>
                          <span className="noir-type text-xs text-[hsl(200_50%_50%/0.7)] uppercase">
                            {ROLE_LABELS[role as RoleId] ?? role}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3">
          <button className="btn-gold w-full py-3" onClick={handlePlayAgain}>
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
}
