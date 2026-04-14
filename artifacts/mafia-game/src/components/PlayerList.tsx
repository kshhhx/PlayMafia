import { useState } from "react";
import { RoleCardOverlay } from "@/components/RoleCardOverlay";
import { useGame } from "@/contexts/GameContext";
import type { PlayerView } from "@/types";

interface PlayerListProps {
  players: PlayerView[];
  playerId: string | null;
}

function getActionEmoji(p: PlayerView): string | null {
  if (!p.isAlive) return "☠️";
  if (p.hasCompletedAction === true) return "✔️";
  if (p.hasCompletedAction === false) return "⏳";
  return null;
}

export function PlayerList({ players, playerId }: PlayerListProps) {
  const { myRole } = useGame();
  const [showRoleOverlay, setShowRoleOverlay] = useState(false);

  return (
    <>
      <div className="space-y-2">
        {players.map((p) => {
          const isMe = p.id === playerId;
          const actionEmoji = getActionEmoji(p);
          return (
            <div
              key={p.id}
              className={`flex items-center justify-between py-1 ${isMe && myRole ? "cursor-pointer group" : ""}`}
              onClick={isMe && myRole ? () => setShowRoleOverlay(true) : undefined}
              title={isMe && myRole ? "Tap to view your role" : undefined}
            >
              <div className="flex items-center gap-2 min-w-0">
                {actionEmoji !== null ? (
                  <span className="text-sm flex-shrink-0 w-4 text-center leading-none">
                    {actionEmoji}
                  </span>
                ) : (
                  <span className="flex-shrink-0 w-4" />
                )}
                <div
                  className="w-1.5 h-1.5 flex-shrink-0 rounded-full"
                  style={{ background: p.isConnected ? "hsl(120 60% 45%)" : "hsl(0 65% 45%)" }}
                  title={p.isConnected ? "Connected" : "Disconnected"}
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
                {isMe && myRole && (
                  <span className="noir-type text-[hsl(35_15%_38%)] group-hover:text-[hsl(40_30%_60%)] transition-colors text-xs">
                    view role
                  </span>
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
