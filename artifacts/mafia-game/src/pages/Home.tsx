import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { HowToPlay } from "@/components/HowToPlay";

const KICKED_MESSAGE_KEY = "mafia_kicked_message";

export function Home() {
  const [, navigate] = useLocation();
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [kickedMessage, setKickedMessage] = useState<string | null>(null);

  useEffect(() => {
    const msg = sessionStorage.getItem(KICKED_MESSAGE_KEY);
    if (msg) {
      sessionStorage.removeItem(KICKED_MESSAGE_KEY);
      setKickedMessage(msg);
    }
  }, []);

  return (
    <div className="min-h-screen phase-night flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="noir-grain" />

      {/* Decorative background lines */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-full bg-gradient-to-b from-transparent via-[hsl(43_74%_49%/0.06)] to-transparent" />
        <div className="absolute top-1/2 left-0 -translate-y-1/2 h-px w-full bg-gradient-to-r from-transparent via-[hsl(43_74%_49%/0.06)] to-transparent" />
      </div>

      <div className="relative z-10 max-w-sm w-full text-center space-y-10">
        {/* Kicked notification */}
        {kickedMessage && (
          <div
            className="noir-card p-3 border border-[hsl(0_65%_35%/0.4)] text-center"
            style={{ borderRadius: "2px" }}
          >
            <p className="text-[hsl(0_55%_65%)] text-sm font-serif italic">{kickedMessage}</p>
            <button
              className="text-xs text-[hsl(35_15%_45%)] mt-1 hover:text-[hsl(35_15%_65%)] transition-colors"
              onClick={() => setKickedMessage(null)}
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Logo */}
        <div className="space-y-3">
          <div className="noir-type text-xs tracking-[0.4em] text-[hsl(43_74%_49%/0.5)] uppercase mb-4">
            Est. 1932
          </div>
          <h1 className="noir-headline text-6xl gold-text" style={{ textShadow: "0 0 40px hsl(43 74% 49% / 0.3)" }}>
            MAFIA
          </h1>
          <div className="noir-rule text-xs">
            <span className="text-[hsl(35_15%_45%)] italic font-serif">The Game of Shadows</span>
          </div>
          <p className="text-[hsl(35_15%_45%)] text-sm font-serif italic">
            6 to 12 players &bull; No moderator required
          </p>
        </div>

        {/* Buttons */}
        <div className="space-y-3">
          <button
            className="btn-gold w-full py-3 text-base"
            onClick={() => navigate("/create")}
          >
            Host a Game
          </button>
          <button
            className="btn-ghost w-full py-3 text-base"
            onClick={() => navigate("/join")}
          >
            Join a Game
          </button>
        </div>

        {/* How to play */}
        <button
          className="text-[hsl(35_15%_45%)] hover:text-[hsl(43_74%_49%)] transition-colors text-sm noir-type tracking-wide"
          onClick={() => setShowHowToPlay(true)}
        >
          How to Play
        </button>
      </div>

      {/* Bottom ornament */}
      <div className="absolute bottom-6 left-0 right-0 text-center">
        <div className="text-[hsl(35_15%_25%)] text-xs noir-type tracking-widest">
          &bull; &bull; &bull;
        </div>
      </div>

      {/* How to Play modal */}
      {showHowToPlay && (
        <HowToPlay onClose={() => setShowHowToPlay(false)} />
      )}
    </div>
  );
}
