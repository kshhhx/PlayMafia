# PlayMafia — Developer Guide

A complete guide for new developers joining the project. Everything you need to understand the codebase, run it locally, and extend it.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Repository Layout](#2-repository-layout)
3. [Getting Started](#3-getting-started)
4. [Architecture Overview](#4-architecture-overview)
5. [Server — API Server](#5-server--api-server)
   - [Entry Point & Express App](#51-entry-point--express-app)
   - [In-Memory Store](#52-in-memory-store)
   - [Game Types](#53-game-types)
   - [Roles](#54-roles)
   - [Role Setup & Room Codes](#55-role-setup--room-codes)
   - [Game Engine](#56-game-engine)
   - [Socket Handlers](#57-socket-handlers)
   - [Room State Broadcast & Views](#58-room-state-broadcast--views)
6. [Client — Mafia Game](#6-client--mafia-game)
   - [Socket Connection](#61-socket-connection)
   - [GameContext — Global State](#62-gamecontext--global-state)
   - [App Router](#63-app-router)
   - [Pages](#64-pages)
   - [Components](#65-components)
   - [Audio](#66-audio)
7. [Game Flow — End to End](#7-game-flow--end-to-end)
8. [All 15 Roles](#8-all-15-roles)
9. [Night Resolution Order](#9-night-resolution-order)
10. [Win Condition](#10-win-condition)
11. [Socket Event Reference](#11-socket-event-reference)
12. [Testing](#12-testing)
13. [Adding a New Role](#13-adding-a-new-role)
14. [Key Design Decisions](#14-key-design-decisions)

---

## 1. Project Overview

PlayMafia is a real-time multiplayer social deduction game built around the classic Mafia/Werewolf format. It runs fully automatically — no human moderator needed. Players join via a 6-character room code from any browser.

**Core facts:**
- 6–20 players per game
- 15 distinct roles (9 civilian, 3 pure-mafia, 3 mafia-with-ability)
- Every night resolves automatically once all alive players submit actions
- Discussion countdown timer replaces manual host advancement
- Spectator mode, reconnection, mystery mode (hidden roles), and QR invite links are all supported
- Film-noir / 1932 Scarface aesthetic throughout the UI

---

## 2. Repository Layout

```
/
├── artifacts/
│   ├── api-server/          # Node.js + Socket.IO backend
│   │   └── src/
│   │       ├── app.ts           # Express app
│   │       ├── index.ts         # HTTP server + Socket.IO mount
│   │       ├── game/
│   │       │   ├── types.ts     # All TypeScript types
│   │       │   ├── roles.ts     # Role registry (definitions)
│   │       │   ├── setup.ts     # Role assignments by player count
│   │       │   ├── engine.ts    # Pure game logic (night/day resolution)
│   │       │   ├── events.ts    # Socket event name constants
│   │       │   └── store.ts     # In-memory room/session store
│   │       ├── socket/
│   │       │   ├── handlers.ts  # All socket event handlers
│   │       │   ├── broadcast.ts # broadcastRoomState + ensureValidHost
│   │       │   └── views.ts     # buildPlayerRoomState (per-player views)
│   │       ├── routes/
│   │       │   └── health.ts    # GET /api/health
│   │       └── lib/
│   │           └── logger.ts    # Pino logger
│   │
│   └── mafia-game/          # React + Vite frontend
│       └── src/
│           ├── App.tsx          # Root router + phase state machine
│           ├── main.tsx         # React entry point
│           ├── types.ts         # Client-side TypeScript types
│           ├── contexts/
│           │   └── GameContext.tsx  # All game state + socket actions
│           ├── pages/
│           │   ├── Home.tsx
│           │   ├── CreateRoom.tsx
│           │   ├── JoinRoom.tsx
│           │   ├── LobbyRoom.tsx
│           │   ├── RoleReveal.tsx
│           │   ├── NightPhase.tsx
│           │   ├── PhaseTransitionScreen.tsx
│           │   ├── DayPhase.tsx
│           │   ├── DayVoting.tsx
│           │   ├── EliminationPhase.tsx
│           │   ├── EndGame.tsx
│           │   └── SpectatorView.tsx
│           ├── components/
│           │   ├── GameTabs.tsx
│           │   ├── PlayerList.tsx
│           │   ├── RoleCard.tsx
│           │   ├── RolesInPlay.tsx
│           │   ├── RoleCardOverlay.tsx
│           │   ├── QrModal.tsx
│           │   ├── HowToPlay.tsx
│           │   ├── PausedOverlay.tsx
│           │   └── MuteButton.tsx
│           └── lib/
│               ├── socket.ts    # Singleton Socket.IO client
│               ├── audio.ts     # Sound effect helpers
│               └── utils.ts     # getRoleDisplayName etc.
│
├── pnpm-workspace.yaml      # Monorepo workspace config
└── package.json             # Root scripts
```

The `lib/` directory at the root contains shared workspace packages (DB schema, API spec, generated clients) used for the monorepo plumbing but not directly by the game logic.

---

## 3. Getting Started

### Prerequisites
- Node.js 20+
- pnpm 9+

### Install dependencies
```bash
pnpm install
```

### Run both server and client
Start each workflow in separate terminals (or via Replit's run panel):

```bash
# API server (port 8080)
pnpm --filter @workspace/api-server run dev

# React frontend (port varies, reads $PORT)
pnpm --filter @workspace/mafia-game run dev
```

The frontend proxies `/api/*` to the backend, so you only visit the frontend URL in your browser.

### Run tests
```bash
pnpm --filter @workspace/api-server test   # Server tests (Vitest)
pnpm --filter @workspace/mafia-game test   # Client tests (Vitest + jsdom)
```

### Lint + Typecheck
```bash
pnpm --filter @workspace/api-server lint && pnpm --filter @workspace/api-server typecheck
pnpm --filter @workspace/mafia-game lint  && pnpm --filter @workspace/mafia-game typecheck
```

---

## 4. Architecture Overview

```
Browser (React)
    │
    │  WebSocket  (Socket.IO at /api/socket.io)
    ▼
API Server (Express + Socket.IO)
    │
    │  In-memory Maps
    ▼
rooms: Map<roomCode, Room>
sessionToRoom: Map<sessionId, roomCode>
```

**No database.** All game state is held in memory on the server. If the server restarts, all rooms are lost. This is intentional for a party game — sessions are short-lived.

**Sessions** (not auth) keep players reconnectable. Each player gets a UUID `sessionId` stored in `sessionStorage`. On reconnect, they send `lobby:rejoin` with their `sessionId` to get back into the game.

---

## 5. Server — API Server

### 5.1 Entry Point & Express App

`src/index.ts` creates the HTTP server, attaches Socket.IO, and calls `registerHandlers(io, socket)` for each new connection.

`src/app.ts` mounts Express middleware (CORS, JSON body parsing, Pino HTTP logger) and the `/api` router.

The only REST endpoint is `GET /api/health` — everything else is Socket.IO events.

### 5.2 In-Memory Store

`src/game/store.ts` holds two Maps:

| Map | Key | Value |
|-----|-----|-------|
| `rooms` | room code (`string`) | `Room` object |
| `sessionToRoom` | sessionId (`string`) | room code (`string`) |

Key functions:
- `getRoom(code)` — look up a room by code
- `getPlayerBySession(sessionId)` — returns `{ room, player }` or `undefined`
- `getSpectatorBySession(sessionId)` — returns `{ room, spectator }` or `undefined`
- `registerSession(sessionId, roomCode)` — called when a player joins or creates a room
- `getAllRooms()` — used for cleanup / diagnostics

### 5.3 Game Types

`src/game/types.ts` is the canonical source of truth for every data shape. Key interfaces:

**`Room`** — the top-level object stored per game
```ts
interface Room {
  code: string;
  hostId: string;              // playerId of current host
  players: Map<string, Player>;
  spectators: Map<string, Spectator>;
  phase: GamePhase;            // discriminated union (see below)
  history: GameRound[];        // chronicle of past rounds
  paused: boolean;
  pausedPhase: GamePhase | null;
  pendingTransition: PendingTransition | null;
  mysteryMode: boolean;        // hides active role list from players
  discussionDuration: number;  // seconds (default 60)
  dayTimer: ReturnType<typeof setTimeout> | null;
}
```

**`GamePhase`** — a discriminated union tracking exactly which phase the game is in:
```ts
type GamePhase =
  | { type: "lobby" }
  | { type: "role-reveal" }
  | { type: "night";      round: number; actions: NightActions }
  | { type: "day";        round: number; nightResult: NightResult; dayVoteDeadline: number }
  | { type: "day-voting"; round: number; voteRound: DayVoteRound }
  | { type: "elimination"; round: number; event: EliminationEvent | null }
  | { type: "end";         winner: Faction; roles: Record<string, RoleId> }
```

**`Player`** — one player in a room:
```ts
interface Player {
  id: string;           // random UUID, stable for the game
  name: string;
  sessionId: string;    // for reconnect
  socketId: string | null;
  roleId: RoleId | null;
  isAlive: boolean;
  isSilenced: boolean;  // Godfather silenced this player
  isConnected: boolean;
  isHost: boolean;      // denormalised flag (also in room.hostId)
  isBlocked: boolean;   // Thief blocked this player's night action
  isSeduced: boolean;   // Vixen seduced this player
  hypnotizedBy: string | null; // hypnotist player ID
}
```

**`NightActions`** — collects every action submitted during one night:
```ts
interface NightActions {
  suspicionVotes: Record<playerId, targetId | "abstain">;
  mafiaKillVotes: Record<playerId, targetId | "abstain">;
  detectiveTarget: string | null;
  nurseTarget: string | null;
  // ... one field per role ability
  submitted: Set<string>;  // playerIds who have submitted
}
```

### 5.4 Roles

`src/game/roles.ts` exports `ROLE_REGISTRY` — a record mapping every `RoleId` to its `RoleDefinition`:

```ts
interface RoleDefinition {
  id: RoleId;
  faction: "civilian" | "mafia";
  displayName: string;
  description: string;
  hasNightAction: boolean;    // has a role-specific night ability
  hasMafiaKillVote: boolean;  // participates in mafia kill vote
  hasSilenceAction: boolean;  // can silence a player (Godfather only)
  // ... fine-grained capability flags used by engine and UI
}
```

`getRole(id)` is the only exported function — it's used throughout the engine and views.

### 5.5 Role Setup & Room Codes

`src/game/setup.ts` defines `FIXED_SETUP`: a lookup table from player count (6–20) to a fixed ordered array of `RoleId`s. When a game starts, this array is shuffled and distributed one-per-player.

Important utilities from this file:
- `getRoleSetup(playerCount)` — returns the role array or `null` if out of range
- `shuffleArray(arr)` — Fisher-Yates in-place shuffle
- `generateRoomCode()` — 6-character alphanumeric code (avoids ambiguous chars)
- `generateSessionId()` — two concatenated UUIDs for reconnect tokens

### 5.6 Game Engine

`src/game/engine.ts` is **pure functional logic** — no I/O, no socket calls. It takes room state, computes the result, and mutates the room's player/phase objects directly.

Key exported functions:

| Function | Purpose |
|----------|---------|
| `getAlivePlayers(room)` | `Player[]` where `isAlive === true` |
| `getMafiaPlayers(room)` | all mafia-faction players regardless of alive status |
| `getAliveMafia(room)` | alive mafia players |
| `getAliveCivilians(room)` | alive civilian players |
| `checkWinCondition(room)` | returns `"mafia"`, `"civilian"`, or `null` |
| `hasRequiredNightAction(player)` | whether this player must submit a night action |
| `buildNightActions(round)` | creates a blank `NightActions` object for a round |
| `resolveNightActions(room, actions)` | runs the full night resolution; mutates player state; returns `NightResult` |
| `buildDayVoteRound(room, n, targets)` | creates a blank `DayVoteRound` |
| `resolveDayVote(room, voteRound)` | tallies day votes, handles Judge double-vote and Hypnotist mirroring |
| `getDetectiveResult(room, targetId, badmouthedId)` | `"mafia"` or `"innocent"` (accounts for Snitch masking) |
| `getLawyerResult(room, targetId, badmouthedId)` | exact role name string |
| `getJournalistResult(room, t1, t2)` | `boolean` — same team? |
| `clearSilences(room)` | resets `isSilenced`, `isBlocked`, `isSeduced`, `hypnotizedBy` on all players at night start |
| `validateNightActionTarget(room, actor, targetId, opts)` | validates a night-action target |

### 5.7 Socket Handlers

`src/socket/handlers.ts` is the main event bus — it registers every Socket.IO event listener via `registerHandlers(io, socket)`.

**Lifecycle helpers inside this file:**

`transferHostIfNeeded(room, eliminatedPlayerId)` — if the eliminated player was the host, randomly picks an alive player as the new host and updates `room.hostId`.

`startNightPhase(io, room, round)` — resets silences, builds blank `NightActions`, sets phase, broadcasts.

`resolveNight(io, room)` — the most complex function: calls `resolveNightActions`, sends private investigation results to each investigator, transfers host if needed, checks win condition, starts day countdown timer, broadcasts new state.

`openDayVoting(io, room, round)` — builds a `DayVoteRound`, moves phase to `"day-voting"`, broadcasts.

`resolveDayVoteRound(io, room)` — tallies the day vote, moves to `"elimination"` or triggers a re-vote, sets `pendingTransition` for the host to advance.

`endGame(io, room, winner)` — sets phase to `"end"`, clears any day timer, broadcasts.

**Client events handled:**

| Event | Who can call | What it does |
|-------|-------------|--------------|
| `lobby:create` | anyone | creates a room, returns session + room code |
| `lobby:join` | anyone | joins existing room in lobby, returns session |
| `lobby:spectate` | anyone | joins as read-only spectator |
| `lobby:rejoin` | anyone with session | reconnects to in-progress game |
| `lobby:leave` | player | leaves (removes from lobby; marks disconnected in-game) |
| `lobby:kick` | host only | removes a player from the lobby |
| `lobby:restart` | host only | resets the game back to lobby, re-using the same room code |
| `lobby:set-mystery-mode` | host only | toggles mystery mode |
| `lobby:set-discussion-duration` | host only | sets 30/60/90/120s timer |
| `game:start` | host only | validates player count, shuffles & assigns roles, begins role-reveal phase |
| `night:action` | alive players | submits suspicion vote + role ability; triggers `resolveNight` when all alive players have submitted |
| `day:vote` | eligible voters | submits a day elimination vote |
| `host:pause` | host only | pauses the game (freezes timers, shows overlay) |
| `host:resume` | host only | resumes (handles `pendingTransition` if timer fired while paused) |
| `host:end` | host only | immediately ends the game |

### 5.8 Room State Broadcast & Views

**`broadcast.ts`** exports two functions:

`ensureValidHost(room)` — defensive check called before every broadcast. If the current `hostId` points to a dead or missing player, it auto-reassigns to a random alive player. This is a safety net on top of `transferHostIfNeeded`.

`broadcastRoomState(io, room)` — calls `ensureValidHost`, then sends a tailored `room:state` event to each connected player (and a separate spectator view to spectators). Each player gets a different view — see below.

**`views.ts`** — `buildPlayerRoomState(room, player)` assembles the `RoomPublicState` object for one specific player. Role information, mafia teammate lists, investigation results, and night action status are all filtered per-player. For example, a detective can see their own investigation results, but nobody else can. Mafia players can see each other's kill votes; civilians cannot.

---

## 6. Client — Mafia Game

### 6.1 Socket Connection

`src/lib/socket.ts` exports a singleton `getSocket()`. The socket connects to `/api/socket.io` (the path is proxied by Vite in dev, and by the Express server in production). Auto-reconnect with exponential backoff is configured.

### 6.2 GameContext — Global State

`src/contexts/GameContext.tsx` is the single source of truth for all client-side game state. Wrap your component tree in `<GameProvider>` and consume with `useGame()`.

**State it holds:**

| State | Type | Description |
|-------|------|-------------|
| `roomState` | `RoomPublicState \| null` | latest room snapshot from server |
| `playerId` | `string \| null` | this player's own ID |
| `sessionId` | `string \| null` | stored in `sessionStorage` as `mafia_session_id` |
| `roomCode` | `string \| null` | 6-char code |
| `myRole` | `RoleRevealInfo \| null` | own role, faction, mafia teammates |
| `detectiveResults` | `DetectiveResult[]` | accumulated investigation results |
| `judgeResults` | `JudgeResult[]` | same, for judge |
| `lawyerResults` | `LawyerResult[]` | same, for lawyer |
| `journalistResults` | `JournalistResult[]` | same, for journalist |
| `priestInvestigateResults` | `PriestInvestigateResult[]` | same, for priest |
| `privateNotifications` | `PrivateNightNotification[]` | blocked/seduced/hypnotized notices |
| `justBecameHost` | `boolean` | true for 8s when host role transfers to you |
| `isSpectator` | `boolean` | true if joined as spectator |
| `error` | `string \| null` | last server error message |
| `revoteNotice` | `string \| null` | message shown on re-vote |

**Actions it exposes:**

| Action | Emits |
|--------|-------|
| `createRoom(name)` | `lobby:create` |
| `joinRoom(name, code)` | `lobby:join` |
| `spectateRoom(name, code)` | `lobby:spectate` |
| `startGame()` | `game:start` |
| `submitNightAction(payload)` | `night:action` |
| `submitDayVote(vote)` | `day:vote` |
| `pauseGame()` | `host:pause` |
| `resumeGame()` | `host:resume` |
| `endGame()` | `host:end` |
| `setDiscussionDuration(secs)` | `lobby:set-discussion-duration` |
| `restartGame()` | `lobby:restart` |
| `kickPlayer(id)` | `lobby:kick` |
| `leaveRoom()` | `lobby:leave` |

### 6.3 App Router

`src/App.tsx` → `GameRouter` is a simple phase-driven renderer. It reads `roomState.phase` and returns the matching page component:

```
"lobby"       → <LobbyRoom>
"role-reveal" → <RoleReveal>
"night"       → <NightPhase>
"day"         → <PhaseTransitionScreen> (3s) then <DayPhase>
"day-voting"  → <DayVoting>
"elimination" → <EliminationPhase>
"end"         → <EndGame>
```

It also manages:
- `transitionSnapshot` — the 3-second dawn announcement between night and day
- `activeTab` — persists the active tab (`announcements` / `actions` / `identity`) across phase transitions (only resets for lobby/role-reveal)

### 6.4 Pages

| Page | What it shows |
|------|--------------|
| `Home` | Logo, Create/Join buttons |
| `CreateRoom` | Name input, creates room |
| `JoinRoom` | Name + 6-digit code input |
| `LobbyRoom` | Player list, QR code, discussion duration picker (host only), Start Game button |
| `RoleReveal` | Animated reveal of your role card; auto-advances to night after 5s |
| `PhaseTransitionScreen` | 3-second "Dawn Breaks" splash with elimination summary |
| `NightPhase` | Night actions UI; dead players see a read-only observer view |
| `DayPhase` | Discussion phase with countdown timer; shows night results, suspicion board |
| `DayVoting` | Player list to vote on who to eliminate; re-vote on tie |
| `EliminationPhase` | Announces who was eliminated by day vote; shows role if not mystery mode |
| `EndGame` | Game over screen with winner, full role reveal, rematch button |
| `SpectatorView` | Read-only view of all public game state |

### 6.5 Components

| Component | Purpose |
|-----------|---------|
| `GameTabs` | Three-tab layout (`announcements` / `actions` / `identity`) used by Night, Day, and other phase pages. Accepts `hostControls` slot rendered below all tab content. |
| `PlayerList` | Renders player names with alive/dead/connected indicators |
| `RoleCard` | Full-size role card with faction colour, ability description |
| `RoleCardOverlay` | Full-screen overlay version of `RoleCard` |
| `RolesInPlay` | Shows which roles are active in the current game (hidden in mystery mode) |
| `QrModal` | QR code of the join URL for easy mobile sharing |
| `HowToPlay` | Modal with faction descriptions and role list |
| `PausedOverlay` | Full-screen paused banner; only host sees Resume button |
| `MuteButton` | Floating button to toggle sound effects |

### 6.6 Audio

`src/lib/audio.ts` exports fire-and-forget helpers like `playNightStart()`, `playDayStart()`, `playElimination()`, `playGameEnd(winner)`. Audio requires a user interaction first (handled by `AudioInteractionGate` in `App.tsx`).

---

## 7. Game Flow — End to End

```
lobby:create / lobby:join
        │
        ▼
    LOBBY phase
    (host sets discussion duration, mystery mode)
        │
    host emits game:start
        │
        ▼
  ROLE-REVEAL phase  ──────────────────────────────────┐
  (each player sees their role privately; 5s then auto-next)│
        │                                               │
        ▼                                               │
    NIGHT phase  (round N)                             │
    - All alive players submit night:action             │
    - When last player submits → resolveNight()         │
    - Night abilities resolve in order (see §9)         │
    - Host transferred if needed                        │
    - Win condition checked                             │
    - Phase → DAY  (day discussion countdown starts)    │
        │                                               │
        ▼                                               │
 TRANSITION SCREEN (3s splash)                         │
        │                                               │
        ▼                                               │
    DAY phase  (countdown timer)                        │
    - Timer fires → openDayVoting()                     │
    - If paused when timer fires → pendingTransition    │
        │                                               │
        ▼                                               │
  DAY-VOTING phase                                      │
  - Each alive non-silenced player votes                │
  - All votes in → resolveDayVote()                     │
  - Consensus → ELIMINATION                             │
  - Tie → re-vote (up to 3 rounds; no elim on last tie) │
        │                                               │
        ▼                                               │
  ELIMINATION phase                                     │
  - Shows who was eliminated                            │
  - Win condition checked                               │
  - If game continues → NIGHT phase (round N+1) ────────┘
        │
    (mafia wins or civilians win)
        │
        ▼
    END phase
    - Full role reveal
    - host emits lobby:restart to play again
```

---

## 8. All 15 Roles

### Civilian faction (9 roles)

| Role | Night Ability |
|------|--------------|
| **Bystander** | None — only submits a suspicion vote |
| **Detective** | Investigate one player → learns Mafia or Innocent (Snitch masking applies) |
| **Nurse** | Protect one player from the mafia kill (cannot self-protect) |
| **Judge** | Investigate one player like a Detective; day vote counts as 2 votes |
| **Bodyguard** | Protect one player; if they're targeted, Bodyguard dies instead |
| **Sheriff** | Kill one player (acts like a mafia kill) |
| **Vixen** | Seduce one player: their night ability is cancelled and mafia cannot kill them that night |
| **Hypnotist** | Hypnotize one player: their next day vote is silently replaced with a copy of yours |
| **Priest** | Choose each night: Kill a target, or Investigate a target (target is told they were investigated) |

### Mafia faction — no special ability (1 role)

| Role | Night Ability |
|------|--------------|
| **Thug** | Votes with the crew on who to kill; no individual ability |

### Mafia faction — with special ability (3 roles)

| Role | Night Ability |
|------|--------------|
| **Godfather** | Silence one player (they cannot vote in the next day elimination) + crew kill vote |
| **Thief** | Block one player (their night ability is discarded) + crew kill vote |
| **Snitch** | Badmouth one player (investigations on them return "Mafia Thug" instead of their real role) + crew kill vote |

### About the **Journalist** (civilian, 15th role)

Investigates two players per night and learns whether they are on the same team — a boolean only. Enters at 18 players.

---

## 9. Night Resolution Order

`resolveNightActions()` in `engine.ts` applies abilities in this strict order:

1. **Thief blocks** — `isBlocked = true` on target
2. **Vixen seduces** — `isSeduced = true` on target (cancelled if Vixen is herself blocked; cancelled if Thief targeted the same player)
3. **Undo block if Thief was seduced/blocked** — Vixen > Thief at equal priority
4. **Discard blocked/seduced players' abilities** — Detective, Nurse, Priest, Judge, Sheriff, Bodyguard, Hypnotist, Journalist, Lawyer, Snitch, Godfather, Thief, Vixen
5. **Snitch badmouth** — registers which player ID should return a fake result to investigators
6. **Bodyguard protection** — stores which player ID is shielded
7. **Nurse protection** — stores which player ID is shielded
8. **Mafia kill vote** — majority wins; tie broken randomly; Vixen-seduced targets are immune
9. **Apply kill**: if bodyguard is protecting the target, bodyguard dies instead; if nurse is protecting, nobody dies
10. **Sheriff kill** — independent from mafia kill; both can kill in the same night
11. **Priest kill** — if mode is "kill", eliminates target
12. **Godfather silence** — `isSilenced = true` on target
13. **Hypnotist** — `hypnotizedBy` set on target (effect applies next day vote)

After resolution, `resolveNight` in `handlers.ts`:
- Sends private results to each investigator
- Calls `transferHostIfNeeded` if the host was eliminated
- Pushes the round to `room.history`
- Checks win condition
- Starts the day countdown timer

---

## 10. Win Condition

Checked after every elimination (night or day):

```ts
function checkWinCondition(room: Room): Faction | null {
  const aliveMafia = getAliveMafia(room).length;
  const aliveCivilians = getAliveCivilians(room).length;
  if (aliveMafia === 0) return "civilian";
  if (aliveMafia >= aliveCivilians) return "mafia";
  return null;
}
```

**Civilians win** when all mafia are eliminated.  
**Mafia wins** when mafia count equals or exceeds civilian count (they effectively control the vote and cannot lose).

---

## 11. Socket Event Reference

### Client → Server

| Event | Payload | Auth |
|-------|---------|------|
| `lobby:create` | `{ playerName }` | none |
| `lobby:join` | `{ playerName, code }` | none |
| `lobby:spectate` | `{ spectatorName, code }` | none |
| `lobby:rejoin` | `{ sessionId }` | session |
| `lobby:leave` | — | session |
| `lobby:restart` | — | host session |
| `lobby:kick` | `{ playerId }` | host session |
| `lobby:set-mystery-mode` | `{ enabled: boolean }` | host session |
| `lobby:set-discussion-duration` | `{ duration: number }` | host session |
| `game:start` | — | host session |
| `night:action` | `{ suspicionVote?, roleAction?, mafiaKillVote?, priestMode?, journalistTarget2? }` | alive player session |
| `day:vote` | `{ vote: string \| "abstain" }` | eligible voter session |
| `host:pause` | — | host session |
| `host:resume` | — | host session |
| `host:end` | — | host session |

All handlers accept an optional acknowledgement callback `(res: { ok: boolean; error?: string }) => void`.

### Server → Client

| Event | Payload | Notes |
|-------|---------|-------|
| `room:state` | `RoomPublicState` | broadcast after every state change; each player gets a personalised view |
| `room:error` | `{ message }` | sent only to the socket that caused the error |
| `game:started` | — | triggers role reveal |
| `role:reveal` | `RoleRevealInfo` | private to each player |
| `night:start` | `{ round }` | triggers night UI |
| `night:progress` | `{ submitted, total }` | how many alive players have submitted |
| `night:mafia:votes` | `{ votes }` | private to mafia players; live kill vote tally |
| `day:start` | `{ round, nightResult }` | triggers transition screen |
| `day:vote:opened` | — | triggers voting UI |
| `day:vote:progress` | `{ votes, submitted, total }` | live voting progress |
| `day:vote:result` | `{ result, eliminated }` | round result |
| `day:revote` | `{ round, reason }` | triggers re-vote |
| `game:paused` | — | triggers pause overlay |
| `game:resumed` | — | dismisses overlay |
| `game:end` | `{ winner }` | game over |
| `player:list` | `{ players }` | lobby-only player list update |
| `player:kicked` | — | sent to the kicked player |
| `detective:result` | `{ targetId, targetName, verdict }` | private |
| `judge:result` | same | private |
| `lawyer:result` | `{ targetId, targetName, roleName }` | private |
| `journalist:result` | `{ target1Id, target1Name, target2Id, target2Name, sameTeam }` | private |
| `priest:investigate:result` | `{ targetId, targetName, verdict }` | private |
| `night:priest:investigated:you` | — | private to investigated player |
| `night:you:were:blocked` | — | private |
| `night:you:were:seduced` | — | private |
| `night:you:were:hypnotized` | — | private |

---

## 12. Testing

Tests live in `__tests__/` subdirectories next to the code they test.

### Server tests (`artifacts/api-server/src/`)

| File | What it covers |
|------|---------------|
| `game/__tests__/engine.test.ts` | Night resolution, day vote tallying, win condition, all role interactions |
| `game/__tests__/setup.test.ts` | Role setup tables, room code generation |
| `socket/__tests__/broadcast.test.ts` | `ensureValidHost` edge cases |
| `socket/__tests__/integration.test.ts` | Full Socket.IO round-trips: create → join → start → night → day → vote → elimination |

### Client tests (`artifacts/mafia-game/src/`)

| File | What it covers |
|------|---------------|
| `pages/__tests__/DayPhase.test.tsx` | Day phase UI rendering, countdown |
| `pages/__tests__/DayVoting.test.tsx` | Voting UI, abstain, progress |
| `pages/__tests__/EliminationPhase.test.tsx` | Elimination announcement |
| `pages/__tests__/NightPhase.test.tsx` | Night action submission per role |
| `pages/__tests__/LobbyRoom.test.tsx` | Lobby controls, discussion duration picker |
| + more component tests | RoleCard, GameTabs, PlayerList, etc. |

Run all tests: `pnpm --filter @workspace/api-server test && pnpm --filter @workspace/mafia-game test`

### Test helpers

`artifacts/mafia-game/src/test/mockGameContext.ts` — a pre-filled mock `GameContext` value used across client tests. Update it when you add new context fields.

`artifacts/api-server/src/game/__tests__/helpers.ts` — factory functions (`makeRoom`, `makePlayer`, etc.) for building test fixtures quickly.

---

## 13. Adding a New Role

Follow these steps to introduce a new role end to end:

### Step 1 — Declare the type

In `artifacts/api-server/src/game/types.ts`, add the new ID to the `RoleId` union:
```ts
type RoleId = "bystander" | ... | "your-new-role";
```

### Step 2 — Register the role definition

In `artifacts/api-server/src/game/roles.ts`, add an entry to `ROLE_REGISTRY`:
```ts
"your-new-role": {
  id: "your-new-role",
  faction: "civilian",          // or "mafia"
  displayName: "Your New Role",
  description: "...",
  hasNightAction: true,
  hasMafiaKillVote: false,
  hasSilenceAction: false,
  // add any new capability flags here
},
```

### Step 3 — Add a night action field

In `NightActions` (types.ts), add a field for the action target:
```ts
yourNewRoleTarget: string | null;
```

Initialize it to `null` in `buildNightActions()` in `engine.ts`.

### Step 4 — Wire up engine logic

In `resolveNightActions()` (engine.ts), add resolution logic in the correct step order (see §9). Respect block/seduction discard if appropriate.

### Step 5 — Add to role setups

In `setup.ts`, add the role to the appropriate player-count arrays.

### Step 6 — Handle night submission on the server

In `handlers.ts`, inside the `night:action` handler, add a branch to capture the new action from `data.roleAction`:
```ts
} else if (role.id === "your-new-role") {
  actions.yourNewRoleTarget = data.roleAction;
}
```

### Step 7 — Add UI in NightPhase

In `artifacts/mafia-game/src/pages/NightPhase.tsx`, add:
- A role-check in `handleSubmit` (include in the `hasNightAction` array)
- A JSX block in `actionsContent` for picking the target

### Step 8 — Update `mockGameContext.ts` and write tests

---

## 14. Key Design Decisions

**No database** — all state is in memory. Party games are short; if the server restarts players rejoin. This keeps the stack simple and latency low.

**Discriminated union for GamePhase** — TypeScript narrows phase-specific fields automatically (e.g. `room.phase.type === "night"` gives you `room.phase.actions`). Never use a string flag + optional fields.

**Per-player views** — `buildPlayerRoomState` generates a different `room:state` payload per player. This is how private information (role, investigation results, mafia kill votes) stays secret while still using the same broadcast mechanism.

**Sessions over auth** — players have no accounts. A UUID `sessionId` is stored in `sessionStorage`. On reconnect, the server matches `sessionId` to the room and reattaches the socket. Spectators have their own separate session flow.

**`ensureValidHost` as a safety net** — host transfer on elimination is done explicitly via `transferHostIfNeeded`. `ensureValidHost` is a defensive fallback that runs before every broadcast, ensuring a dead player can never be broadcast as the host even if a code path missed the explicit transfer.

**Automatic night resolution** — when `actions.submitted.size >= getAlivePlayers(room).length`, `resolveNight` fires immediately. There is no "wait for host to advance" at night — once everyone submits, it resolves.

**Day countdown replaces host gating** — after night resolves, a server-side `setTimeout` of `room.discussionDuration` seconds fires `openDayVoting`. If the game is paused when the timer fires, it stores a `pendingTransition: { type: "to-day-voting" }` and opens voting when the host resumes.

**Mystery mode** — when enabled, `activeRoles` is omitted from every player's `room:state` so players cannot see which roles are in the game.

**Suspicion board** — every night, each player (regardless of role) submits a suspicion vote on any other player. This is aggregated into a ranked board displayed each morning. It adds useful information without giving civilians extra ability.
