import { useState } from "react";
import { useLocation } from "wouter";
import { useGame } from "@/contexts/GameContext";

export function CreateRoom() {
  const [, navigate] = useLocation();
  const { createRoom, error, clearError, connected } = useGame();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setLocalError("Enter your name to continue.");
      return;
    }
    if (trimmed.length > 20) {
      setLocalError("Name must be 20 characters or fewer.");
      return;
    }
    setLocalError("");
    clearError();
    setLoading(true);
    const res = await createRoom(trimmed);
    setLoading(false);
    if (res.ok) {
      navigate("/lobby");
    }
  }

  const displayError = localError || error;

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="max-w-sm w-full space-y-8">
        <div className="text-center space-y-2">
          <div className="noir-type text-xs tracking-widest text-[hsl(43_74%_49%/0.6)] uppercase mb-2">
            Host a Game
          </div>
          <h1 className="noir-headline text-3xl gold-text">Open the Room</h1>
          <p className="text-[hsl(35_15%_50%)] text-sm">
            You will receive a 6-digit code to share with your players.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="noir-type text-xs tracking-widest text-[hsl(35_15%_50%)] uppercase">
              Your Name
            </label>
            <input
              className="noir-input"
              type="text"
              placeholder="e.g. Scarface"
              value={name}
              onChange={(e) => { setName(e.target.value); setLocalError(""); clearError(); }}
              maxLength={20}
              autoFocus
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
            disabled={loading || !connected}
          >
            {loading ? "Creating..." : "Host Game"}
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
