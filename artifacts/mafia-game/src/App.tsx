import { useCallback, useEffect, useRef, useState } from "react";
import type { TabId } from "@/components/GameTabs";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { GameProvider, useGame } from "@/contexts/GameContext";
import { PausedOverlay } from "@/components/PausedOverlay";
import { MuteButton } from "@/components/MuteButton";
import { Home } from "@/pages/Home";
import { CreateRoom } from "@/pages/CreateRoom";
import { JoinRoom } from "@/pages/JoinRoom";
import { LobbyRoom } from "@/pages/LobbyRoom";
import { RoleReveal } from "@/pages/RoleReveal";
import { NightPhase } from "@/pages/NightPhase";
import { DayPhase } from "@/pages/DayPhase";
import { DayVoting } from "@/pages/DayVoting";
import { EliminationPhase } from "@/pages/EliminationPhase";
import { PhaseTransitionScreen } from "@/pages/PhaseTransitionScreen";
import { EndGame } from "@/pages/EndGame";
import { SpectatorView } from "@/pages/SpectatorView";
import { markInteracted } from "@/lib/audio";
import type { NightEliminatedInfo, NightSilencedInfo, SuspicionEntry } from "@/types";

interface TransitionSnapshot {
  nightEliminated?: NightEliminatedInfo | null;
  nightSilenced?: NightSilencedInfo | null;
  suspicionBoard?: SuspicionEntry[];
  round?: number | null;
}

function GameRouter() {
  const { roomState, isSpectator } = useGame();
  useLocation();

  const phase = roomState?.phase;
  const prevPhaseRef = useRef<string | undefined>(undefined);
  const [transitionSnapshot, setTransitionSnapshot] = useState<TransitionSnapshot | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("announcements");

  useEffect(() => {
    const prevPhase = prevPhaseRef.current;

    if (prevPhase === "night" && phase === "day" && roomState) {
      setTransitionSnapshot({
        nightEliminated: roomState.nightEliminated,
        nightSilenced: roomState.nightSilenced,
        suspicionBoard: roomState.suspicionBoard,
        round: roomState.round,
      });
    } else if (phase !== "day") {
      setTransitionSnapshot(null);
    }

    if (phase === "lobby" || phase === "role-reveal") {
      setActiveTab("announcements");
    }

    prevPhaseRef.current = phase;
  }, [phase, roomState]);

  const handleTransitionDone = useCallback(() => {
    setTransitionSnapshot(null);
  }, []);

  if (roomState && phase) {
    if (isSpectator) {
      return <SpectatorView />;
    }
    if (phase === "role-reveal") {
      return <RoleReveal />;
    }
    if (phase === "night") {
      return <NightPhase activeTab={activeTab} onTabChange={setActiveTab} />;
    }
    if (phase === "day") {
      if (transitionSnapshot) {
        return (
          <PhaseTransitionScreen
            nightEliminated={transitionSnapshot.nightEliminated}
            nightSilenced={transitionSnapshot.nightSilenced}
            suspicionBoard={transitionSnapshot.suspicionBoard}
            round={transitionSnapshot.round}
            onDone={handleTransitionDone}
          />
        );
      }
      return <DayPhase activeTab={activeTab} onTabChange={setActiveTab} />;
    }
    if (phase === "day-voting") {
      return <DayVoting />;
    }
    if (phase === "elimination") {
      return <EliminationPhase />;
    }
    if (phase === "end") {
      return <EndGame />;
    }
    if (phase === "lobby") {
      return <LobbyRoom />;
    }
  }

  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/create" component={CreateRoom} />
      <Route path="/join" component={JoinRoom} />
      <Route path="/lobby" component={LobbyRoom} />
      <Route path="/spectate" component={SpectatorView} />
      <Route>
        <Home />
      </Route>
    </Switch>
  );
}

function AudioInteractionGate() {
  useEffect(() => {
    const handler = () => markInteracted();
    window.addEventListener("pointerdown", handler, { once: true });
    window.addEventListener("keydown", handler, { once: true });
    return () => {
      window.removeEventListener("pointerdown", handler);
      window.removeEventListener("keydown", handler);
    };
  }, []);
  return null;
}

function App() {
  return (
    <GameProvider>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <AudioInteractionGate />
        <GameRouter />
        <PausedOverlay />
        <MuteButton />
      </WouterRouter>
    </GameProvider>
  );
}

export default App;
