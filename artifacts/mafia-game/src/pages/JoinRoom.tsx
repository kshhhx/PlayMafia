import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useGame } from "@/contexts/GameContext";

export function JoinRoom() {
  const [, navigate] = useLocation();
  const { joinRoom, spectateRoom, error, clearError, connected } = useGame();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get("code");
    if (codeParam) {
      const normalized = codeParam.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
      setCode(normalized);
      if (normalized.length === 6) {
        setTimeout(() => nameRef.current?.focus(), 100);
      }
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await handleJoin(false);
  }

  async function handleJoin(asSpectator: boolean) {
    const trimmedCode = code.trim().toUpperCase();
    const trimmedName = name.trim();

    if (trimmedCode.length !== 6) {
      setLocalError("Enter the 6-digit room code.");
      return;
    }
    if (!trimmedName) {
      setLocalError("Enter your name to continue.");
      return;
    }
    if (trimmedName.length > 20) {
      setLocalError("Name must be 20 characters or fewer.");
      return;
    }

    setLocalError("");
    clearError();
    setLoading(true);
    const res = asSpectator
      ? await spectateRoom(trimmedCode, trimmedName)
      : await joinRoom(trimmedCode, trimmedName);
    setLoading(false);
    if (res.ok) {
      navigate(asSpectator ? "/spectate" : "/lobby");
    }
  }

  const displayError = localError || error;

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="max-w-sm w-full space-y-8">
        <div className="text-center space-y-2">
          <div className="noir-type text-xs tracking-widest text-[hsl(43_74%_49%/0.6)] uppercase mb-2">
            Join a Game
          </div>
          <h1 className="noir-headline text-3xl gold-text">Enter the Room</h1>
          <p className="text-[hsl(35_15%_50%)] text-sm">
            Get the 6-digit code from your host.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="noir-type text-xs tracking-widest text-[hsl(35_15%_50%)] uppercase">
              Room Code
            </label>
            <input
              className="noir-input text-center noir-type text-2xl tracking-[0.3em] uppercase"
              type="text"
              placeholder="XXXXXX"
              value={code}
              onChange={(e) => { setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6)); setLocalError(""); clearError(); }}
              maxLength={6}
              autoFocus={!code}
              disabled={loading || !connected}
            />
          </div>

          <div className="space-y-1">
            <label className="noir-type text-xs tracking-widest text-[hsl(35_15%_50%)] uppercase">
              Your Name
            </label>
            <input
              ref={nameRef}
              className="noir-input"
              type="text"
              placeholder="e.g. Lucky"
              value={name}
              onChange={(e) => { setName(e.target.value); setLocalError(""); clearError(); }}
              maxLength={20}
              disabled={loading || !connected}
            />
          </div>

          {displayError && (
            <div className="noir-card p-3 border-[hsl(0_65%_35%/0.4)]">
              <p className="blood-text text-sm">{displayError}</p>
            </div>
          )}

          {!connected && (
            <p className="text-[hsl(35_15%_45%)] text-sm text-center noir-type">
              Connecting to server...
            </p>
          )}

          <button
            type="submit"
            className="btn-gold w-full py-3"
            disabled={loading || !connected || code.length !== 6 || !name.trim()}
          >
            {loading ? "Joining..." : "Join Game"}
          </button>

          <button
            type="button"
            className="btn-ghost w-full py-2.5"
            disabled={loading || !connected || code.length !== 6 || !name.trim()}
            onClick={() => handleJoin(true)}
          >
            Watch as Spectator
          </button>
        </form>

        <button
          className="btn-ghost w-full"
          onClick={() => navigate("/")}
        >
          &larr; Back
        </button>
      </div>
    </div>
  );
}
