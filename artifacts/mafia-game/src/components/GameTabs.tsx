import { useState, type ReactNode } from "react";

type TabId = "announcements" | "actions" | "identity";

const TAB_LABELS: Record<TabId, string> = {
  announcements: "📢 Announcements",
  actions: "Actions 🤫",
  identity: "Identity 🫣",
};

interface GameTabsProps {
  defaultTab?: TabId;
  announcements: ReactNode;
  actions: ReactNode;
  identity: ReactNode;
  hostControls?: ReactNode;
  header?: ReactNode;
  forceTab?: TabId;
}

export function GameTabs({
  defaultTab = "announcements",
  announcements,
  actions,
  identity,
  hostControls,
  header,
  forceTab,
}: GameTabsProps) {
  const [activeTab, setActiveTab] = useState<TabId>(defaultTab);

  const displayTab = forceTab ?? activeTab;

  return (
    <div className="min-h-screen game-phase flex flex-col">
      {/* Page header */}
      {header && (
        <div className="pt-6 pb-2 px-4 text-center">
          {header}
        </div>
      )}

      {/* Tab strip */}
      <div className="sticky top-0 z-20 game-tabs-strip px-4 pt-2">
        <div className="max-w-md mx-auto flex gap-1">
          {(["announcements", "actions", "identity"] as TabId[]).map((tab) => (
            <button
              key={tab}
              className={`game-tab ${displayTab === tab ? "game-tab-active" : ""}`}
              onClick={() => { if (!forceTab) setActiveTab(tab); }}
            >
              {TAB_LABELS[tab]}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div className="flex-1 px-4 pb-8 pt-4">
        <div className="max-w-md mx-auto space-y-5">
          {displayTab === "announcements" && announcements}
          {displayTab === "actions" && actions}
          {displayTab === "identity" && identity}

          {/* Host controls always visible at bottom */}
          {hostControls && (
            <div className="pt-2 border-t border-[hsl(35_25%_14%)]">
              {hostControls}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
