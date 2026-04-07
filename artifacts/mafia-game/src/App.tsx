import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { GameProvider, useGame } from "@/contexts/GameContext";
import { PausedOverlay } from "@/components/PausedOverlay";
import { Home } from "@/pages/Home";
import { CreateRoom } from "@/pages/CreateRoom";
import { JoinRoom } from "@/pages/JoinRoom";
import { LobbyRoom } from "@/pages/LobbyRoom";
import { RoleReveal } from "@/pages/RoleReveal";
import { NightPhase } from "@/pages/NightPhase";
import { DayPhase } from "@/pages/DayPhase";
import { DayVoting } from "@/pages/DayVoting";
import { EliminationPhase } from "@/pages/EliminationPhase";
import { EndGame } from "@/pages/EndGame";

function GameRouter() {
  const { roomState, playerId } = useGame();
  const [, navigate] = useLocation();

  const phase = roomState?.phase;

  if (roomState && phase) {
    if (phase === "role-reveal") {
      return <RoleReveal />;
    }
    if (phase === "night") {
      return <NightPhase />;
    }
    if (phase === "day") {
      return <DayPhase />;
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
      <Route>
        <Home />
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <GameProvider>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <GameRouter />
        <PausedOverlay />
      </WouterRouter>
    </GameProvider>
  );
}

export default App;
