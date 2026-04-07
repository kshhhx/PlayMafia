import type { RoleRevealInfo } from "@/types";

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

interface RoleCardProps {
  role: RoleRevealInfo;
  compact?: boolean;
}

export function RoleCard({ role, compact = false }: RoleCardProps) {
  const isMafia = role.faction === "mafia";
  const factionColor = isMafia ? "hsl(0 65% 55%)" : "hsl(200 50% 55%)";
  const factionLabel = isMafia ? "Mafia" : "Civilian";

  return (
    <div
      className="noir-card space-y-4 text-center"
      style={{
        padding: compact ? "1.25rem" : "2rem",
        borderColor: `${factionColor}40`,
        boxShadow: `0 0 30px ${factionColor}20`,
      }}
    >
      <div
        className="mx-auto flex items-center justify-center rounded-none noir-inset"
        style={{
          width: compact ? "3rem" : "4rem",
          height: compact ? "3rem" : "4rem",
          borderColor: `${factionColor}40`,
        }}
      >
        <span
          className="noir-headline"
          style={{ color: factionColor, fontSize: compact ? "1.5rem" : "1.875rem" }}
        >
          {ROLE_ICONS[role.roleId] ?? "?"}
        </span>
      </div>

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

      <div>
        <h2 className="noir-headline" style={{ color: factionColor, fontSize: compact ? "2rem" : "2.5rem" }}>
          {role.roleName}
        </h2>
      </div>

      <p className="text-[hsl(40_30%_65%)] leading-relaxed" style={{ fontSize: compact ? "0.95rem" : "1rem" }}>
        {role.roleDescription}
      </p>

      <p className="text-[hsl(35_15%_40%)] text-sm italic font-serif">
        "{ROLE_FLAVOR[role.roleId] ?? ""}"
      </p>

      {role.mafiaTeammates && role.mafiaTeammates.length > 0 && (
        <div className="pt-3 border-t border-[hsl(0_65%_35%/0.2)] space-y-2 text-left">
          <div className="noir-type text-xs text-[hsl(0_65%_50%/0.7)] uppercase tracking-widest text-center">
            Your crew
          </div>
          <div className="space-y-1">
            {role.mafiaTeammates.map((m) => (
              <div key={m.id} className="blood-text text-base font-semibold text-center">
                {m.name}
              </div>
            ))}
          </div>
          <p className="text-[hsl(35_15%_40%)] text-xs italic text-center">
            You know who your allies are — but not their exact roles.
          </p>
        </div>
      )}
    </div>
  );
}
