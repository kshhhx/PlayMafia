import { useState } from "react";
import { HOW_TO_PLAY_TABS, type TabContent, type RoleInfo } from "@/data/howToPlayContent";

interface HowToPlayProps {
  onClose: () => void;
}

export function HowToPlay({ onClose }: HowToPlayProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const total = HOW_TO_PLAY_TABS.length;
  const tab = HOW_TO_PLAY_TABS[activeIndex];
  const isLast = activeIndex === total - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "hsl(20 18% 4% / 0.92)", backdropFilter: "blur(4px)" }}
    >
      <div
        className="noir-card w-full max-w-lg flex flex-col"
        style={{ maxHeight: "90vh", border: "1px solid hsl(43 74% 49% / 0.18)" }}
      >
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-[hsl(20_18%_15%)]">
          <div className="flex items-center justify-between mb-4">
            <div className="noir-type text-xs tracking-[0.35em] text-[hsl(43_74%_49%/0.55)] uppercase">
              How to Play
            </div>
            <button
              onClick={onClose}
              className="text-[hsl(35_15%_40%)] hover:text-[hsl(35_15%_65%)] transition-colors text-lg leading-none"
              aria-label="Close"
            >
              ✕
            </button>
          </div>

          {/* Tab pills */}
          <div className="flex gap-1.5 flex-wrap">
            {HOW_TO_PLAY_TABS.map((t, i) => (
              <button
                key={t.id}
                onClick={() => setActiveIndex(i)}
                className={`noir-type text-xs px-3 py-1.5 rounded-sm tracking-wide transition-colors ${
                  i === activeIndex
                    ? "bg-[hsl(43_74%_49%/0.18)] text-[hsl(43_74%_65%)] border border-[hsl(43_74%_49%/0.35)]"
                    : "text-[hsl(35_15%_45%)] hover:text-[hsl(35_15%_65%)] border border-transparent"
                }`}
              >
                {t.title}
              </button>
            ))}
          </div>

          {/* Progress bar */}
          <div className="mt-4 h-px bg-[hsl(20_18%_15%)] relative overflow-hidden rounded">
            <div
              className="absolute inset-y-0 left-0 bg-[hsl(43_74%_49%/0.5)] transition-all duration-300"
              style={{ width: `${((activeIndex + 1) / total) * 100}%` }}
            />
          </div>
          <div className="flex justify-between mt-1">
            <span className="noir-type text-[10px] text-[hsl(35_15%_35%)]">
              {activeIndex + 1} of {total}
            </span>
            <span className="noir-type text-[10px] text-[hsl(35_15%_35%)]">
              {tab.subtitle}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div>
            <h2 className="noir-headline text-2xl gold-text mb-2">{tab.title}</h2>
            <p className="text-[hsl(40_30%_68%)] font-serif leading-relaxed text-sm">
              {tab.description}
            </p>
          </div>

          {tab.winConditions && <WinConditions conditions={tab.winConditions} />}
          {tab.roles && <RolesPanel roles={tab.roles} />}
          {tab.steps && <StepsList steps={tab.steps} />}
          {tab.specialRules && <SpecialRulesList rules={tab.specialRules} />}
        </div>

        {/* Footer navigation */}
        <div className="px-6 pb-6 pt-4 border-t border-[hsl(20_18%_15%)] flex gap-3">
          {activeIndex > 0 ? (
            <button
              className="btn-ghost flex-1 py-2.5 text-sm"
              onClick={() => setActiveIndex((i) => i - 1)}
            >
              ← Back
            </button>
          ) : (
            <div className="flex-1" />
          )}

          {isLast ? (
            <button
              className="btn-gold flex-1 py-2.5 text-sm"
              onClick={onClose}
            >
              Got It
            </button>
          ) : (
            <button
              className="btn-gold flex-1 py-2.5 text-sm"
              onClick={() => setActiveIndex((i) => i + 1)}
            >
              Next →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function WinConditions({
  conditions,
}: {
  conditions: NonNullable<TabContent["winConditions"]>;
}) {
  return (
    <div className="space-y-3">
      {conditions.map((c) => (
        <div
          key={c.faction}
          className="noir-card p-4 space-y-1"
          style={{
            borderLeft: `3px solid ${
              c.faction === "civilian"
                ? "hsl(200 50% 50%)"
                : "hsl(0 65% 50%)"
            }`,
          }}
        >
          <div
            className="noir-type text-xs tracking-widest uppercase"
            style={{
              color:
                c.faction === "civilian"
                  ? "hsl(200 50% 60%)"
                  : "hsl(0 65% 60%)",
            }}
          >
            {c.faction === "civilian" ? "Civilians" : "Mafia"}
          </div>
          <p className="text-[hsl(40_30%_68%)] text-sm font-serif leading-relaxed">
            {c.condition}
          </p>
        </div>
      ))}
    </div>
  );
}

function RolesPanel({ roles }: { roles: RoleInfo[] }) {
  const [faction, setFaction] = useState<"civilian" | "mafia">("civilian");

  const filtered = roles.filter((r) => r.faction === faction);

  const grouped = filtered.reduce<Record<number, RoleInfo[]>>((acc, role) => {
    const key = role.minPlayers;
    if (!acc[key]) acc[key] = [];
    acc[key].push(role);
    return acc;
  }, {});

  const sortedKeys = Object.keys(grouped)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <div className="space-y-4">
      {/* Faction toggle */}
      <div className="flex gap-2">
        <button
          onClick={() => setFaction("civilian")}
          className={`flex-1 py-2 rounded-sm noir-type text-xs tracking-widest uppercase transition-all ${
            faction === "civilian"
              ? "border border-[hsl(200_50%_45%)] bg-[hsl(200_50%_20%/0.4)] text-[hsl(200_50%_65%)]"
              : "border border-[hsl(20_18%_18%)] text-[hsl(35_15%_40%)] hover:text-[hsl(35_15%_60%)]"
          }`}
        >
          Civilians
        </button>
        <button
          onClick={() => setFaction("mafia")}
          className={`flex-1 py-2 rounded-sm noir-type text-xs tracking-widest uppercase transition-all ${
            faction === "mafia"
              ? "border border-[hsl(0_65%_45%)] bg-[hsl(0_65%_20%/0.4)] text-[hsl(0_65%_65%)]"
              : "border border-[hsl(20_18%_18%)] text-[hsl(35_15%_40%)] hover:text-[hsl(35_15%_60%)]"
          }`}
        >
          Mafia
        </button>
      </div>

      {/* Grouped role cards */}
      <div className="space-y-4">
        {sortedKeys.map((minPlayers) => (
          <div key={minPlayers}>
            <div className="noir-type text-[10px] tracking-[0.25em] uppercase text-[hsl(35_15%_35%)] mb-2">
              {minPlayers}+ players
            </div>
            <div className="space-y-2">
              {grouped[minPlayers].map((role) => (
                <RoleCard key={role.name} role={role} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RoleCard({ role }: { role: RoleInfo }) {
  const isCivilian = role.faction === "civilian";
  return (
    <div
      className="noir-card p-3.5 space-y-1.5"
      style={{
        borderLeft: `3px solid ${isCivilian ? "hsl(200 50% 45%)" : "hsl(0 65% 45%)"}`,
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="font-semibold text-sm"
          style={{ color: isCivilian ? "hsl(200 50% 65%)" : "hsl(0 65% 65%)" }}
        >
          {role.name}
        </span>
        <span
          className="noir-type text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-sm"
          style={{
            background: isCivilian ? "hsl(200 50% 20% / 0.5)" : "hsl(0 65% 20% / 0.5)",
            color: isCivilian ? "hsl(200 50% 55%)" : "hsl(0 65% 55%)",
          }}
        >
          {role.ability}
        </span>
      </div>
      <p className="text-[hsl(35_15%_55%)] text-xs leading-relaxed font-serif">
        {role.description}
      </p>
    </div>
  );
}

function StepsList({ steps }: { steps: NonNullable<TabContent["steps"]> }) {
  return (
    <div className="space-y-3">
      {steps.map((step, i) => (
        <div key={i} className="flex gap-3 items-start">
          <div
            className="w-8 h-8 rounded-sm flex items-center justify-center text-base flex-shrink-0"
            style={{ background: "hsl(20 18% 12%)", border: "1px solid hsl(43 74% 49% / 0.15)" }}
          >
            {step.icon}
          </div>
          <div className="space-y-0.5 min-w-0">
            <div className="noir-type text-xs tracking-wide text-[hsl(43_74%_55%)] uppercase">
              {step.label}
            </div>
            <p className="text-[hsl(35_15%_55%)] text-xs leading-relaxed font-serif">
              {step.detail}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function SpecialRulesList({
  rules,
}: {
  rules: NonNullable<TabContent["specialRules"]>;
}) {
  return (
    <div className="space-y-3">
      {rules.map((rule) => (
        <div key={rule.title} className="noir-card p-3.5 space-y-1">
          <div className="noir-type text-xs tracking-widest uppercase text-[hsl(43_74%_55%)]">
            {rule.title}
          </div>
          <p className="text-[hsl(35_15%_55%)] text-xs leading-relaxed font-serif">
            {rule.description}
          </p>
        </div>
      ))}
    </div>
  );
}
