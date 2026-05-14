import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { useLocation } from "wouter";
import { getSocket } from "@/lib/socket";
import {
  playNightStart,
  playDayStart,
  playElimination,
  playGameEnd,
} from "@/lib/audio";
import type {
  RoomPublicState,
  RoleRevealInfo,
  DetectiveResult,
  JudgeResult,
  LawyerResult,
  JournalistResult,
  PriestInvestigateResult,
  LobbyJoinResponse,
} from "@/types";

const SESSION_KEY = "mafia_session_id";
const KICKED_MESSAGE_KEY = "mafia_kicked_message";

export interface PrivateNightNotification {
  type: "blocked" | "seduced" | "hypnotized" | "priest-investigated-you";
  round: number;
}

interface GameContextValue {
  connected: boolean;
  sessionId: string | null;
  playerId: string | null;
  roomCode: string | null;
  roomState: RoomPublicState | null;
  myRole: RoleRevealInfo | null;
  detectiveResults: DetectiveResult[];
  judgeResults: JudgeResult[];
  lawyerResults: LawyerResult[];
  journalistResults: JournalistResult[];
  priestInvestigateResults: PriestInvestigateResult[];
  privateNotifications: PrivateNightNotification[];
  error: string | null;
  revoteNotice: string | null;
  isSpectator: boolean;
  spectatorName: string | null;
  justBecameHost: boolean;
  clearError: () => void;
  createRoom: (playerName: string) => Promise<LobbyJoinResponse>;
  joinRoom: (roomCode: string, playerName: string) => Promise<LobbyJoinResponse>;
  spectateRoom: (roomCode: string, spectatorName: string) => Promise<LobbyJoinResponse>;
  startGame: () => void;
  submitNightAction: (payload: {
    suspicionVote?: string;
    roleAction?: string;
    mafiaKillVote?: string;
    priestMode?: "kill" | "investigate";
    journalistTarget2?: string;
  }) => void;
  startDayVote: () => void;
  submitDayVote: (vote: string) => void;
  pauseGame: () => void;
  resumeGame: () => void;
  endGame: () => void;
  nextRound: () => void;
  leaveRoom: () => void;
  restartGame: () => void;
  kickPlayer: (targetPlayerId: string) => void;
  setMysteryMode: (enabled: boolean) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [, navigate] = useLocation();
  const [connected, setConnected] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [roomState, setRoomState] = useState<RoomPublicState | null>(null);
  const [myRole, setMyRole] = useState<RoleRevealInfo | null>(null);
  const [detectiveResults, setDetectiveResults] = useState<DetectiveResult[]>([]);
  const [judgeResults, setJudgeResults] = useState<JudgeResult[]>([]);
  const [lawyerResults, setLawyerResults] = useState<LawyerResult[]>([]);
  const [journalistResults, setJournalistResults] = useState<JournalistResult[]>([]);
  const [priestInvestigateResults, setPriestInvestigateResults] = useState<PriestInvestigateResult[]>([]);
  const [privateNotifications, setPrivateNotifications] = useState<PrivateNightNotification[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [revoteNotice, setRevoteNotice] = useState<string | null>(null);
  const [isSpectator, setIsSpectator] = useState(false);
  const [spectatorName, setSpectatorName] = useState<string | null>(null);
  const [justBecameHost, setJustBecameHost] = useState(false);

  const prevPhaseRef = useRef<string | null>(null);
  const prevHostIdRef = useRef<string | null>(null);
  const isRejoinRef = useRef(false);
  const currentRoundRef = useRef<number | null>(null);

  useEffect(() => {
    if (!roomState) return;
    const phase = roomState.phase;
    const prev = prevPhaseRef.current;

    if (isRejoinRef.current) {
      prevPhaseRef.current = phase;
      prevHostIdRef.current = roomState.hostId;
      isRejoinRef.current = false;
      return;
    }

    if (phase !== prev) {
      if (phase === "night") {
        playNightStart();
      } else if (phase === "day" || phase === "day-voting") {
        if (prev !== "day" && prev !== "day-voting") {
          playDayStart();
        }
      } else if (phase === "elimination") {
        playElimination();
      } else if (phase === "end") {
        const winner = roomState.winner;
        if (winner === "mafia" || winner === "civilian") {
          playGameEnd(winner);
        }
      }
      prevPhaseRef.current = phase;
    }

    const prevHostId = prevHostIdRef.current;
    if (
      prevHostId !== null &&
      prevHostId !== roomState.hostId &&
      playerId !== null &&
      roomState.hostId === playerId
    ) {
      setJustBecameHost(true);
      setTimeout(() => setJustBecameHost(false), 8000);
    }
    prevHostIdRef.current = roomState.hostId;

    if (roomState.round !== null) {
      currentRoundRef.current = roomState.round;
    }
  }, [roomState, playerId]);

  useEffect(() => {
    const socket = getSocket();

    const attemptRejoin = () => {
      const savedId = sessionStorage.getItem(SESSION_KEY);
      if (savedId) {
        isRejoinRef.current = true;
        socket.emit("lobby:rejoin", { sessionId: savedId }, (res: LobbyJoinResponse) => {
          if (res.ok && res.sessionId && res.playerId && res.roomCode) {
            sessionStorage.setItem(SESSION_KEY, res.sessionId);
            setSessionId(res.sessionId);
            setPlayerId(res.playerId);
            setRoomCode(res.roomCode);
            if (res.state) setRoomState(res.state);
            else isRejoinRef.current = false;
          } else {
            sessionStorage.removeItem(SESSION_KEY);
            isRejoinRef.current = false;
          }
        });
      }
    };

    const onConnect = () => {
      setConnected(true);
      attemptRejoin();
    };

    const onDisconnect = () => {
      setConnected(false);
    };

    const onRoomState = (state: RoomPublicState) => {
      setRoomState(state);
      if (state.phase === "lobby") {
        setMyRole(null);
        setDetectiveResults([]);
        setJudgeResults([]);
        setLawyerResults([]);
        setJournalistResults([]);
        setPriestInvestigateResults([]);
        setPrivateNotifications([]);
      }
    };

    const onRoleReveal = (info: RoleRevealInfo) => {
      setMyRole(info);
    };

    const onDetectiveResult = (result: DetectiveResult) => {
      setDetectiveResults((prev) => [...prev, result]);
    };

    const onJudgeResult = (result: JudgeResult) => {
      setJudgeResults((prev) => [...prev, result]);
    };

    const onLawyerResult = (result: LawyerResult) => {
      setLawyerResults((prev) => [...prev, result]);
    };

    const onJournalistResult = (result: JournalistResult) => {
      setJournalistResults((prev) => [...prev, result]);
    };

    const onPriestInvestigateResult = (result: PriestInvestigateResult) => {
      setPriestInvestigateResults((prev) => [...prev, result]);
    };

    const onYouWereBlocked = () => {
      const round = currentRoundRef.current ?? 0;
      setPrivateNotifications((prev) => [...prev, { type: "blocked", round }]);
    };

    const onYouWereSeduced = () => {
      const round = currentRoundRef.current ?? 0;
      setPrivateNotifications((prev) => [...prev, { type: "seduced", round }]);
    };

    const onYouWereHypnotized = () => {
      const round = currentRoundRef.current ?? 0;
      setPrivateNotifications((prev) => [...prev, { type: "hypnotized", round }]);
    };

    const onPriestInvestigatedYou = () => {
      const round = currentRoundRef.current ?? 0;
      setPrivateNotifications((prev) => [...prev, { type: "priest-investigated-you", round }]);
    };

    const onRoomError = ({ message }: { message: string }) => {
      setError(message);
    };

    const onDayRevote = ({ label }: { label: string }) => {
      setRevoteNotice(label);
      setTimeout(() => setRevoteNotice(null), 5000);
    };

    const onGamePaused = () => {
      setRoomState((prev) => prev ? { ...prev, paused: true } : prev);
    };

    const onGameResumed = () => {
      setRoomState((prev) => prev ? { ...prev, paused: false } : prev);
    };

    const onNightProgress = ({ submitted, total }: { submitted: number; total: number }) => {
      setRoomState((prev) => prev ? { ...prev, nightProgress: { submitted, total } } : prev);
    };

    const onNightMafiaVotes = ({ votes }: { votes: Record<string, string> }) => {
      setRoomState((prev) => prev ? { ...prev, mafiaKillVotes: votes } : prev);
    };

    const onDayVoteProgress = ({ submitted, total }: { submitted: number; total: number }) => {
      setRoomState((prev) => prev ? { ...prev, dayVoteProgress: { submitted, total } } : prev);
    };

    const onPlayerKicked = ({ message }: { message: string }) => {
      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.setItem(KICKED_MESSAGE_KEY, message);
      setSessionId(null);
      setPlayerId(null);
      setRoomCode(null);
      setRoomState(null);
      setMyRole(null);
      setDetectiveResults([]);
      setJudgeResults([]);
      setLawyerResults([]);
      setJournalistResults([]);
      setPriestInvestigateResults([]);
      setPrivateNotifications([]);
      setError(null);
      setIsSpectator(false);
      setSpectatorName(null);
      navigate("/");
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("room:state", onRoomState);
    socket.on("role:reveal", onRoleReveal);
    socket.on("detective:result", onDetectiveResult);
    socket.on("judge:result", onJudgeResult);
    socket.on("lawyer:result", onLawyerResult);
    socket.on("journalist:result", onJournalistResult);
    socket.on("priest:investigate:result", onPriestInvestigateResult);
    socket.on("night:you:were:blocked", onYouWereBlocked);
    socket.on("night:you:were:seduced", onYouWereSeduced);
    socket.on("night:you:were:hypnotized", onYouWereHypnotized);
    socket.on("night:priest:investigated:you", onPriestInvestigatedYou);
    socket.on("room:error", onRoomError);
    socket.on("day:revote", onDayRevote);
    socket.on("game:paused", onGamePaused);
    socket.on("game:resumed", onGameResumed);
    socket.on("night:progress", onNightProgress);
    socket.on("night:mafia:votes", onNightMafiaVotes);
    socket.on("day:vote:progress", onDayVoteProgress);
    socket.on("player:kicked", onPlayerKicked);

    if (socket.connected) {
      onConnect();
    }

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("room:state", onRoomState);
      socket.off("role:reveal", onRoleReveal);
      socket.off("detective:result", onDetectiveResult);
      socket.off("judge:result", onJudgeResult);
      socket.off("lawyer:result", onLawyerResult);
      socket.off("journalist:result", onJournalistResult);
      socket.off("priest:investigate:result", onPriestInvestigateResult);
      socket.off("night:you:were:blocked", onYouWereBlocked);
      socket.off("night:you:were:seduced", onYouWereSeduced);
      socket.off("night:you:were:hypnotized", onYouWereHypnotized);
      socket.off("night:priest:investigated:you", onPriestInvestigatedYou);
      socket.off("room:error", onRoomError);
      socket.off("day:revote", onDayRevote);
      socket.off("game:paused", onGamePaused);
      socket.off("game:resumed", onGameResumed);
      socket.off("night:progress", onNightProgress);
      socket.off("night:mafia:votes", onNightMafiaVotes);
      socket.off("day:vote:progress", onDayVoteProgress);
      socket.off("player:kicked", onPlayerKicked);
    };
  }, [navigate]);

  const createRoom = useCallback((playerName: string): Promise<LobbyJoinResponse> => {
    return new Promise((resolve) => {
      const socket = getSocket();
      socket.emit("lobby:create", { playerName }, (res: LobbyJoinResponse) => {
        if (res.ok && res.sessionId && res.playerId && res.roomCode) {
          sessionStorage.setItem(SESSION_KEY, res.sessionId);
          setSessionId(res.sessionId);
          setPlayerId(res.playerId);
          setRoomCode(res.roomCode);
          if (res.state) setRoomState(res.state);
        } else if (res.error) {
          setError(res.error);
        }
        resolve(res);
      });
    });
  }, []);

  const joinRoom = useCallback((code: string, playerName: string): Promise<LobbyJoinResponse> => {
    return new Promise((resolve) => {
      const socket = getSocket();
      socket.emit("lobby:join", { roomCode: code, playerName }, (res: LobbyJoinResponse) => {
        if (res.ok && res.sessionId && res.playerId && res.roomCode) {
          sessionStorage.setItem(SESSION_KEY, res.sessionId);
          setSessionId(res.sessionId);
          setPlayerId(res.playerId);
          setRoomCode(res.roomCode);
          setIsSpectator(false);
          setSpectatorName(null);
          if (res.state) setRoomState(res.state);
        } else if (res.error) {
          setError(res.error);
        }
        resolve(res);
      });
    });
  }, []);

  const spectateRoom = useCallback((code: string, name: string): Promise<LobbyJoinResponse> => {
    return new Promise((resolve) => {
      const socket = getSocket();
      socket.emit("lobby:spectate", { roomCode: code, spectatorName: name }, (res: LobbyJoinResponse) => {
        if (res.ok && res.sessionId && res.roomCode) {
          sessionStorage.setItem(SESSION_KEY, res.sessionId);
          setSessionId(res.sessionId);
          setPlayerId(null);
          setRoomCode(res.roomCode);
          setIsSpectator(true);
          setSpectatorName(name);
          if (res.state) setRoomState(res.state);
        } else if (res.error) {
          setError(res.error);
        }
        resolve(res);
      });
    });
  }, []);

  const startGame = useCallback(() => {
    getSocket().emit("game:start");
  }, []);

  const submitNightAction = useCallback((payload: {
    suspicionVote?: string;
    roleAction?: string;
    mafiaKillVote?: string;
    priestMode?: "kill" | "investigate";
    journalistTarget2?: string;
  }) => {
    getSocket().emit("night:action", payload);
  }, []);

  const startDayVote = useCallback(() => {
    getSocket().emit("day:vote:start");
  }, []);

  const submitDayVote = useCallback((vote: string) => {
    getSocket().emit("day:vote", { vote });
  }, []);

  const pauseGame = useCallback(() => {
    getSocket().emit("host:pause");
  }, []);

  const resumeGame = useCallback(() => {
    getSocket().emit("host:resume");
  }, []);

  const endGame = useCallback(() => {
    getSocket().emit("host:end");
  }, []);

  const nextRound = useCallback(() => {
    getSocket().emit("host:next-round");
  }, []);

  const restartGame = useCallback(() => {
    getSocket().emit("lobby:restart");
    setMyRole(null);
    setDetectiveResults([]);
    setJudgeResults([]);
    setLawyerResults([]);
    setJournalistResults([]);
    setPriestInvestigateResults([]);
    setPrivateNotifications([]);
  }, []);

  const kickPlayer = useCallback((targetPlayerId: string) => {
    getSocket().emit("lobby:kick", { targetPlayerId });
  }, []);

  const setMysteryMode = useCallback((enabled: boolean) => {
    getSocket().emit("lobby:set-mystery-mode", { mysteryMode: enabled });
  }, []);

  const leaveRoom = useCallback(() => {
    const socket = getSocket();
    socket.emit("lobby:leave");
    sessionStorage.removeItem(SESSION_KEY);
    setSessionId(null);
    setPlayerId(null);
    setRoomCode(null);
    setRoomState(null);
    setMyRole(null);
    setDetectiveResults([]);
    setJudgeResults([]);
    setLawyerResults([]);
    setJournalistResults([]);
    setPriestInvestigateResults([]);
    setPrivateNotifications([]);
    setError(null);
    setIsSpectator(false);
    setSpectatorName(null);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return (
    <GameContext.Provider
      value={{
        connected,
        sessionId,
        playerId,
        roomCode,
        roomState,
        myRole,
        detectiveResults,
        judgeResults,
        lawyerResults,
        journalistResults,
        priestInvestigateResults,
        privateNotifications,
        error,
        revoteNotice,
        isSpectator,
        spectatorName,
        clearError,
        createRoom,
        joinRoom,
        spectateRoom,
        startGame,
        submitNightAction,
        startDayVote,
        submitDayVote,
        pauseGame,
        resumeGame,
        endGame,
        nextRound,
        leaveRoom,
        restartGame,
        kickPlayer,
        setMysteryMode,
        justBecameHost,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used within GameProvider");
  return ctx;
}
