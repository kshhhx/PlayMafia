import { useState } from "react";
import { RoleCardOverlay } from "@/components/RoleCardOverlay";
import { useGame } from "@/contexts/GameContext";
import type { PlayerView } from "@/types";

interface PlayerListProps {
  players: PlayerView[];
  playerId: string | null;
  showViewRole?: boolean;
}

export function PlayerList({ players, playerId, showViewRole = true }: PlayerListProps) {
  const { myRole } = useGame();
  const [showRoleOverlay, setShowRoleOverlay] = useState(false);

  return (
    <>
      <div className="space-y-2">
        {players.map((p) => {
          const isMe = p.id === playerId;
          return (
            <div
              key={p.id}
              className="flex items-center justify-between py-1"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="w-1.5 h-1.5 flex-shrink-0 rounded-full"
                  style={{ background: p.isAlive ? "hsl(120 40% 45%)" : "hsl(0 0% 25%)" }}
                />
                <span
                  className={`text-base truncate ${
                    !p.isAlive
                      ? "line-through text-[hsl(35_15%_30%)]"
                      : isMe
                      ? "gold-text font-semibold"
                      : "text-[hsl(40_30%_72%)]"
                  }`}
                >
                  {p.name}
                  {isMe && " (you)"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs flex-shrink-0">
                {p.isSilenced && p.isAlive && (
                  <span className="gold-text noir-type">silenced</span>
                )}
                {!p.isAlive && (
                  <span className="text-[hsl(35_15%_30%)] noir-type">eliminated</span>
                )}
                {isMe && showViewRole && myRole && p.isAlive && (
                  <button
                    className="noir-type text-[hsl(35_15%_42%)] hover:text-[hsl(40_30%_65%)] transition-colors text-xs underline underline-offset-2"
                    onClick={() => setShowRoleOverlay(true)}
                  >
                    my role
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {showRoleOverlay && myRole && (
        <RoleCardOverlay role={myRole} onClose={() => setShowRoleOverlay(false)} />
      )}
    </>
  );
}
