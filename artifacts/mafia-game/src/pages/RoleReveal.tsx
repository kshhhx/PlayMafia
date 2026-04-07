import { useEffect, useState } from "react";
import { useGame } from "@/contexts/GameContext";

const ROLE_ICONS: Record<string, string> = {
  bystander: "~",
  detective: "?",
  nurse: "+",
  thug: "x",
  godfather: "*",
};

const ROLE_FLAVOR: Record<string, string> = {
  bystander: "Keep your head down and your eyes open.",
  detective: "The truth hides in plain sight.",
  nurse: "You patch wounds they don't know you see.",
  thug: "Business, not personal.",
  godfather: "They'll never see you coming.",
};

export function RoleReveal() {
  const { myRole, roomState } = useGame();
  const [secondsLeft, setSecondsLeft] = useState(8);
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

  const isMafia = myRole.faction === "mafia";
  const factionColor = isMafia ? "hsl(0 65% 55%)" : "hsl(200 50% 55%)";
  const factionLabel = isMafia ? "Mafia" : "Civilian";

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-6 ${isMafia ? "phase-night" : "phase-day"}`}>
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
          className={`noir-card p-8 space-y-5 mx-auto transition-all duration-500 ${revealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
          style={{
            borderColor: `${factionColor}40`,
            boxShadow: `0 0 30px ${factionColor}20`,
            transitionProperty: "opacity, transform",
          }}
        >
          {/* Icon */}
          <div
            className="w-16 h-16 mx-auto flex items-center justify-center rounded-none noir-inset"
            style={{ borderColor: `${factionColor}40` }}
          >
            <span
              className="noir-headline text-3xl"
              style={{ color: factionColor }}
            >
              {ROLE_ICONS[myRole.roleId] ?? "?"}
            </span>
          </div>

          {/* Faction badge */}
          <div>
            <span
              className="noir-type text-xs tracking-widest uppercase px-3 py-1"
              style={{
                color: factionColor,
                border: `1px solid ${factionColor}40`,
                background: `${factionColor}10`,
              }}
            >
              {factionLabel}
            </span>
          </div>

          {/* Role name */}
          <div>
            <h2 className="noir-headline text-4xl" style={{ color: factionColor }}>
              {myRole.roleName}
            </h2>
          </div>

          {/* Description */}
          <p className="text-[hsl(40_30%_65%)] text-base leading-relaxed">
            {myRole.roleDescription}
          </p>

          {/* Flavor */}
          <p className="text-[hsl(35_15%_40%)] text-sm italic font-serif">
            "{ROLE_FLAVOR[myRole.roleId] ?? ""}"
          </p>

          {/* Mafia team */}
          {myRole.mafiaTeammates && myRole.mafiaTeammates.length > 0 && (
            <div className="pt-2 border-t border-[hsl(0_65%_35%/0.2)] space-y-2">
              <div className="noir-type text-xs text-[hsl(0_65%_50%/0.7)] uppercase tracking-widest">
                Your crew
              </div>
              <div className="space-y-1">
                {myRole.mafiaTeammates.map((m) => (
                  <div key={m.id} className="blood-text text-base font-semibold">
                    {m.name}
                  </div>
                ))}
              </div>
              <p className="text-[hsl(35_15%_40%)] text-xs italic">
                You know who your allies are — but not their exact roles.
              </p>
            </div>
          )}
        </div>

        {/* Progress bar */}
        <div className="space-y-1">
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${((8 - secondsLeft) / 8) * 100}%` }}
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
