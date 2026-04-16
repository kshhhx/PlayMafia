import { useEffect, useState } from "react";
import { useGame } from "@/contexts/GameContext";
import { RoleCard } from "@/components/RoleCard";
import { RolesInPlay } from "@/components/RolesInPlay";

export function RoleReveal() {
  const { myRole, roomState } = useGame();
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setRevealed(true), 300);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!revealed) return;
    if (secondsLeft <= 0) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearInterval(id);
  }, [revealed, secondsLeft]);

  if (!myRole) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-[hsl(35_15%_45%)] noir-type">Receiving your role...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen game-phase flex flex-col items-center justify-center p-6">
      <div className="max-w-sm w-full space-y-8 text-center">
        {/* Countdown */}
        <div className="space-y-1">
          <div className="noir-type text-xs tracking-widest text-[hsl(35_15%_40%)] uppercase">
            Memorise your role
          </div>
          <div className="text-[hsl(35_15%_35%)] text-sm">
            Night begins in {secondsLeft}s
          </div>
        </div>

        {/* Role card */}
        <div
          className={`transition-all duration-500 ${revealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
          style={{ transitionProperty: "opacity, transform" }}
        >
          <RoleCard role={myRole} />
        </div>

        {/* Roles in play */}
        {!roomState?.mysteryMode && roomState?.activeRoles && roomState.activeRoles.length > 0 && (
          <div
            className={`transition-all duration-700 delay-300 ${revealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
            style={{ transitionProperty: "opacity, transform" }}
          >
            <RolesInPlay activeRoles={roomState.activeRoles} />
          </div>
        )}

        {/* Progress bar */}
        <div className="space-y-1">
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${((5 - secondsLeft) / 5) * 100}%` }}
            />
          </div>
          <p className="text-[hsl(35_15%_35%)] text-xs">
            Advancing to night phase automatically
          </p>
        </div>
      </div>
    </div>
  );
}
