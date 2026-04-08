import { useState, useEffect } from "react";
import { useLocation } from "wouter";

const KICKED_MESSAGE_KEY = "mafia_kicked_message";

export function Home() {
  const [, navigate] = useLocation();
  const [showRules, setShowRules] = useState(false);
  const [kickedMessage, setKickedMessage] = useState<string | null>(null);

  useEffect(() => {
    const msg = sessionStorage.getItem(KICKED_MESSAGE_KEY);
    if (msg) {
      sessionStorage.removeItem(KICKED_MESSAGE_KEY);
      setKickedMessage(msg);
    }
  }, []);

  if (showRules) {
    return <HowToPlay onBack={() => setShowRules(false)} />;
  }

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
          onClick={() => setShowRules(true)}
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
    </div>
  );
}

function HowToPlay({ onBack }: { onBack: () => void }) {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="max-w-2xl mx-auto w-full px-6 py-10 flex-1">
        <button
          className="btn-ghost text-sm mb-8"
          onClick={onBack}
        >
          &larr; Back
        </button>

        <div className="space-y-8">
          <div className="text-center space-y-2">
            <div className="noir-type text-xs tracking-widest text-[hsl(43_74%_49%/0.6)] uppercase">
              The Rules
            </div>
            <h1 className="noir-headline text-4xl gold-text">How to Play</h1>
          </div>

          <div className="space-y-6 text-[hsl(40_30%_75%)]" style={{ lineHeight: 1.7 }}>
            <section className="space-y-2">
              <h2 className="noir-headline text-xl gold-text">The Setup</h2>
              <p>
                6 to 12 players gather. Each receives a secret role. The town harbors
                criminals — it's up to the civilians to root them out before the Mafia
                takes control.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="noir-headline text-xl gold-text">The Roles</h2>
              <div className="space-y-3">
                <div className="noir-card p-3 space-y-1">
                  <div className="font-bold text-[hsl(200_50%_60%)]">Bystander</div>
                  <p className="text-sm text-[hsl(35_15%_55%)]">
                    Civilian. Each night, cast a suspicion vote — it counts as a social
                    signal only, with no gameplay effect. Use it to broadcast your reads
                    before the day vote.
                  </p>
                </div>
                <div className="noir-card p-3 space-y-1">
                  <div className="font-bold text-[hsl(200_50%_60%)]">Detective</div>
                  <p className="text-sm text-[hsl(35_15%_55%)]">
                    Civilian. Each night, investigate one player. You learn whether they
                    are Mafia or not — but your identity stays secret.
                  </p>
                </div>
                <div className="noir-card p-3 space-y-1">
                  <div className="font-bold text-[hsl(200_50%_60%)]">Nurse</div>
                  <p className="text-sm text-[hsl(35_15%_55%)]">
                    Civilian. Each night, choose one player to protect. If the Mafia
                    targets that player, the kill is blocked.
                  </p>
                </div>
                <div className="noir-card p-3 space-y-1">
                  <div className="font-bold text-[hsl(0_65%_60%)]">Thug</div>
                  <p className="text-sm text-[hsl(35_15%_55%)]">
                    Mafia. Each night, vote with your fellow Mafia on who to eliminate.
                    The majority rules.
                  </p>
                </div>
                <div className="noir-card p-3 space-y-1">
                  <div className="font-bold text-[hsl(0_65%_60%)]">Godfather</div>
                  <p className="text-sm text-[hsl(35_15%_55%)]">
                    Mafia leader. Votes on the kill like the Thug, and can silence one
                    player per night — preventing them from voting the next day. The
                    Detective sees you as "not Mafia."
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="noir-headline text-xl gold-text">The Night</h2>
              <p>
                Everyone stays alert. Each player privately inputs their night action
                through the app at the same time — no eye-closing, no waiting your turn.
                Once every player has submitted, the server resolves all actions in order
                and the night result is revealed to the group.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="noir-headline text-xl gold-text">The Day</h2>
              <p>
                The town discusses who among them is Mafia. The suspicion board shows
                last night's social reads. When ready, the host opens the vote. Players
                vote to eliminate one suspect — or abstain. A tie triggers a re-vote
                among only the tied players. A second tie means no elimination.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="noir-headline text-xl gold-text">Winning</h2>
              <p>
                <span className="text-[hsl(200_50%_60%)]">Civilians win</span> when all
                Mafia are eliminated.
              </p>
              <p>
                <span className="text-[hsl(0_65%_60%)]">Mafia wins</span> when the
                number of living Mafia equals or exceeds the number of living civilians.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
