import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useGame } from "@/contexts/GameContext";
import { QrModal } from "@/components/QrModal";
import { HowToPlay } from "@/components/HowToPlay";

export function LobbyRoom() {
  const [, navigate] = useLocation();
  const { roomState, playerId, startGame, leaveRoom, kickPlayer, error, clearError, isSpectator, setMysteryMode, setDiscussionDuration } = useGame();
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const hasAutoShownHowToPlay = useRef(false);

  useEffect(() => {
    if (!roomState) {
      navigate("/");
    }
  }, [roomState, navigate]);

  useEffect(() => {
    if (!roomState || hasAutoShownHowToPlay.current) return;
    const isHostNow = roomState.hostId === playerId;
    if (!isHostNow) {
      hasAutoShownHowToPlay.current = true;
      setShowHowToPlay(true);
    }
  }, [roomState, playerId]);

  if (!roomState) return null;

  const isHost = roomState.hostId === playerId;
  const playerCount = roomState.players.length;
  const canStart = playerCount >= 6 && playerCount <= 20;
  const spectators = roomState.spectators ?? [];

  const joinUrl = `${window.location.origin}${import.meta.env.BASE_URL}join?code=${roomState.code}`.replace(/\/\//g, "/").replace(":/", "://");

  function handleCopy() {
    navigator.clipboard.writeText(roomState!.code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleLeave() {
    leaveRoom();
    navigate("/");
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="max-w-sm w-full space-y-6">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="noir-type text-xs tracking-widest text-[hsl(43_74%_49%/0.6)] uppercase">
            Waiting Room
          </div>
          <h1 className="noir-headline text-2xl gold-text">The Parlour</h1>
          <div className="space-y-2">
            <div className="noir-type text-xs text-[hsl(35_15%_45%)] uppercase tracking-widest">
              Room Code
            </div>
            <div className="room-code">{roomState.code}</div>
            <p className="text-[hsl(35_15%_40%)] text-xs">
              Share this code with your players
            </p>
            {/* Copy + QR buttons */}
            <div className="flex gap-2 justify-center mt-1">
              <button
                className="btn-gold px-4 py-1.5 text-sm"
                onClick={handleCopy}
              >
                {copied ? "Copied!" : "Copy Code"}
              </button>
              <button
                className="btn-ghost px-4 py-1.5 text-sm"
                onClick={() => setShowQr(true)}
              >
                Show QR
              </button>
            </div>
          </div>
        </div>

        {/* Player list */}
        <div className="noir-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="noir-type text-xs tracking-widest text-[hsl(35_15%_45%)] uppercase">
              Players
            </span>
            <span className="noir-type text-xs text-[hsl(43_74%_49%/0.7)]">
              {playerCount} / 20
            </span>
          </div>

          <div className="space-y-1.5">
            {roomState.players.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between py-1.5 px-2 rounded-sm"
                style={{ background: "hsl(20 18% 10%)" }}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-1.5 h-1.5 rounded-full"
                    style={{
                      background: p.isConnected
                        ? "hsl(120 50% 45%)"
                        : "hsl(35 15% 35%)",
                    }}
                  />
                  <span className={`text-base ${p.id === playerId ? "gold-text font-semibold" : "text-[hsl(40_30%_72%)]"}`}>
                    {p.name}
                    {p.id === playerId && " (you)"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {p.isHost && (
                    <span className="noir-type text-xs text-[hsl(43_74%_49%/0.7)] uppercase tracking-wide">
                      host
                    </span>
                  )}
                  {isHost && p.id !== playerId && !p.isHost && (
                    <button
                      onClick={() => kickPlayer(p.id)}
                      className="text-[hsl(35_15%_40%)] hover:text-[hsl(0_55%_50%)] transition-colors leading-none"
                      title="Remove player"
                      aria-label={`Remove ${p.name}`}
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {playerCount < 6 && !isSpectator && (
            <p className="text-[hsl(35_15%_45%)] text-sm text-center">
              Need at least 6 players to begin. ({6 - playerCount} more)
            </p>
          )}
        </div>

        {/* Spectator list */}
        {spectators.length > 0 && (
          <div className="noir-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="noir-type text-xs tracking-widest text-[hsl(35_15%_45%)] uppercase">
                Watching
              </span>
              <span className="noir-type text-xs text-[hsl(43_74%_49%/0.7)]">
                {spectators.length}
              </span>
            </div>
            <div className="space-y-1.5">
              {spectators.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-2 py-1.5 px-2 rounded-sm"
                  style={{ background: "hsl(20 18% 10%)" }}
                >
                  <div
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ background: "hsl(220 40% 50%)" }}
                  />
                  <span className="text-sm text-[hsl(220_40%_72%)] italic">
                    {s.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Mystery Mode toggle */}
        <div className="noir-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="noir-type text-xs tracking-widest text-[hsl(35_15%_45%)] uppercase">
                Mystery Mode
              </div>
              <p className="text-[hsl(35_15%_40%)] text-xs mt-0.5">
                {roomState.mysteryMode
                  ? "Roles and vote details are hidden"
                  : "Roles and vote details are revealed"}
              </p>
            </div>
            {isHost ? (
              <button
                role="switch"
                aria-checked={roomState.mysteryMode}
                onClick={() => setMysteryMode(!roomState.mysteryMode)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                  roomState.mysteryMode
                    ? "bg-[hsl(43_74%_45%)]"
                    : "bg-[hsl(20_18%_20%)]"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    roomState.mysteryMode ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            ) : (
              <div
                className={`relative inline-flex h-6 w-11 items-center rounded-full ${
                  roomState.mysteryMode
                    ? "bg-[hsl(43_74%_45%/0.5)]"
                    : "bg-[hsl(20_18%_20%)]"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white/60 ${
                    roomState.mysteryMode ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </div>
            )}
          </div>
        </div>

        {/* Discussion Time */}
        <div className="noir-card p-4 space-y-2">
          <div>
            <div className="noir-type text-xs tracking-widest text-[hsl(35_15%_45%)] uppercase">
              Discussion Time
            </div>
            <p className="text-[hsl(35_15%_40%)] text-xs mt-0.5">
              How long players discuss before voting opens
            </p>
          </div>
          {isHost ? (
            <div className="flex gap-2 mt-2">
              {[30, 60, 90, 120].map((s) => (
                <button
                  key={s}
                  onClick={() => setDiscussionDuration(s)}
                  className={`flex-1 py-1.5 rounded-sm noir-type text-xs transition-colors ${
                    roomState.discussionDuration === s
                      ? "bg-[hsl(43_74%_45%)] text-[hsl(20_18%_8%)] font-semibold"
                      : "bg-[hsl(20_18%_12%)] text-[hsl(35_15%_50%)] hover:text-[hsl(43_74%_60%)]"
                  }`}
                >
                  {s}s
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-1">
              <span className="text-[hsl(40_30%_70%)] text-sm font-semibold">{roomState.discussionDuration}s</span>
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="noir-card p-3 border-[hsl(0_65%_35%/0.4)]">
            <p className="blood-text text-sm">{error}</p>
            <button className="text-xs text-[hsl(35_15%_45%)] mt-1" onClick={clearError}>
              Dismiss
            </button>
          </div>
        )}

        {/* Actions */}
        {isHost ? (
          <div className="space-y-3">
            <button
              className="btn-gold w-full py-3"
              onClick={startGame}
              disabled={!canStart}
            >
              {playerCount < 6
                ? `Need ${6 - playerCount} more player${6 - playerCount !== 1 ? "s" : ""}`
                : "Start Game"}
            </button>
            <p className="text-[hsl(35_15%_40%)] text-xs text-center">
              Roles will be assigned automatically (6–20 players)
            </p>
          </div>
        ) : (
          <p className="text-[hsl(35_15%_50%)] text-center text-sm">
            Waiting for the host to start the game...
          </p>
        )}

        <button
          className="text-[hsl(35_15%_40%)] hover:text-[hsl(43_74%_49%)] transition-colors text-sm noir-type tracking-wide w-full text-center py-1"
          onClick={() => setShowHowToPlay(true)}
        >
          How to Play
        </button>

        <button className="btn-ghost w-full text-sm" onClick={handleLeave}>
          Leave Room
        </button>
      </div>

      {/* QR Modal */}
      {showQr && (
        <QrModal
          code={roomState.code}
          url={joinUrl}
          onClose={() => setShowQr(false)}
        />
      )}

      {/* How to Play modal */}
      {showHowToPlay && (
        <HowToPlay onClose={() => setShowHowToPlay(false)} />
      )}
    </div>
  );
}
