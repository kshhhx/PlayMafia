import { useEffect } from "react";
import { RoleCard } from "@/components/RoleCard";
import type { RoleRevealInfo } from "@/types";

interface RoleCardOverlayProps {
  role: RoleRevealInfo;
  onClose: () => void;
}

export function RoleCardOverlay({ role, onClose }: RoleCardOverlayProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.82)" }}
      onClick={onClose}
    >
      <div
        className="max-w-sm w-full relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 z-10 w-7 h-7 flex items-center justify-center noir-card text-[hsl(35_15%_50%)] hover:text-[hsl(40_30%_80%)] transition-colors"
          aria-label="Close"
        >
          <span className="noir-type text-xs">X</span>
        </button>
        <div className="noir-type text-xs text-[hsl(35_15%_40%)] uppercase tracking-widest text-center mb-3">
          Your Identity
        </div>
        <RoleCard role={role} />
      </div>
    </div>
  );
}
