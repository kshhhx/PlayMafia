# Mafia Game — Socket.IO Contract

## Connection

- **Path**: `/api/socket.io`
- **Transports**: websocket, polling
- Use `socket.io-client` in the frontend with `{ path: "/api/socket.io" }`

## Session Management

Player identity is stored in `sessionStorage` per tab. On page load, check for a saved `sessionId` and attempt `lobby:rejoin`.

### Rejoin flow
1. Load `sessionId` from sessionStorage
2. Emit `lobby:rejoin` with `{ sessionId }`
3. Server responds with full room state or error

---

## Client → Server Events

All events accept an optional acknowledgment callback `(res: { ok: boolean; error?: string; ... }) => void`.

### `lobby:create`
**Payload**: `{ playerName: string }`
**Callback**: `{ ok, sessionId, playerId, roomCode, state }`

Creates a new room. Caller becomes host.

### `lobby:join`
**Payload**: `{ roomCode: string, playerName: string }`
**Callback**: `{ ok, sessionId, playerId, roomCode, state }`

Joins an existing lobby by 6-char code (auto-uppercased). Blocked if game is in progress.

### `lobby:rejoin`
**Payload**: `{ sessionId: string }`
**Callback**: `{ ok, sessionId, playerId, roomCode, state }`

Reconnects a disconnected player. Works during active game.

### `game:start`
Host only. Assigns roles and begins the game. Player count must be 6–12.

### `night:action`
**Payload**:
```ts
{
  suspicionVote?: string;   // playerId or "abstain"
  roleAction?: string;      // playerId (for Detective, Nurse, Godfather)
  mafiaKillVote?: string;   // playerId or "abstain" (for Thug/Godfather)
}
```
Can be sent incrementally. Server marks player submitted when received.

### `day:vote:start`
Host only. Opens day elimination voting.

### `day:vote`
**Payload**: `{ vote: string }` — playerId or "abstain"

### `host:pause` / `host:resume`
Host only. Pauses/resumes game.

### `host:end`
Host only. Ends game immediately and returns everyone to lobby.

---

## Server → Client Events

### `room:state` — `RoomPublicState`
Sent on every state change, personalized per player. Key fields:

```ts
{
  code: string;
  hostId: string;
  phase: "lobby"|"role-reveal"|"night"|"day"|"day-voting"|"elimination"|"end";
  round: number | null;
  paused: boolean;
  players: PlayerView[];                  // { id, name, isAlive, isSilenced, isConnected, isHost }

  // night phase
  nightProgress?: { submitted: number; total: number };
  mafiaKillVotes?: Record<string, string>; // only for mafia players

  // day phase
  suspicionBoard?: Array<{ playerId, playerName, count }>;
  nightEliminated?: { playerName } | null;
  nightSilenced?: { playerName } | null;

  // day-voting phase
  dayVoteLabel?: string;                  // "Day Vote" | "Re-vote 1" | etc
  dayVoteEligibleTargets?: string[];
  dayVoteMyVote?: string | null;
  dayVoteProgress?: { submitted: number; total: number };
  dayVoteResults?: Record<string, number> | null; // revealed when all submitted

  // end phase
  winner?: "civilian" | "mafia";
  endRoles?: Record<string, RoleId>;
}
```

### `role:reveal` — `RoleRevealInfo`
Sent once at game start, personalized:
```ts
{
  roleId: RoleId;
  roleName: string;
  roleDescription: string;
  faction: "civilian" | "mafia";
  mafiaTeammates: Array<{ id, name }> | null; // populated for mafia only
}
```

### `night:start`
`{ round: number }` — night phase began

### `night:progress`
`{ submitted: number; total: number }` — generic progress (all players)

### `night:mafia:votes`
`{ votes: Record<string, string> }` — live kill vote tally (mafia only)

### `detective:result`
`{ targetId, targetName, verdict: "mafia"|"not-mafia" }` — detective only

### `day:start`
`{ round, nightResult }` — day phase started with night summary

### `day:vote:opened`
Day voting is open.

### `day:vote:progress`
`{ submitted: number; total: number }`

### `day:vote:result`
`{ eliminated: EliminationEvent | null; votes: Record<string, string> }`

### `day:revote`
`{ roundNumber, label, tied: string[] }` — re-vote among tied players

### `game:paused`
`{ reason?: string }` — game auto-paused (disconnect) or host paused

### `game:resumed`
Game resumed.

### `game:end`
`{ winner: "civilian"|"mafia"; roles: Record<string, RoleId> }`

### `room:error`
`{ message: string }` — error feedback

---

## Fixed Role Setup

| Players | Bystanders | Detective | Nurse | Thug | Godfather |
|---------|-----------|-----------|-------|------|-----------|
| 6       | 3         | 1         | 0     | 2    | 0         |
| 7       | 3         | 1         | 1     | 2    | 0         |
| 8       | 4         | 1         | 1     | 1    | 1         |
| 9       | 5         | 1         | 1     | 2    | 0         |
| 10      | 5         | 1         | 1     | 2    | 1         |
| 11      | 6         | 1         | 1     | 2    | 1         |
| 12      | 6         | 1         | 1     | 3    | 1         |

## Win Conditions
- **Civilians win** when all Mafia are eliminated
- **Mafia win** when alive Mafia >= alive Civilians

## Role Abilities (Night)
- **Bystander**: suspicion vote only
- **Detective**: investigate 1 alive non-self player → "mafia" or "not-mafia"
- **Nurse**: protect 1 alive non-self player from kill
- **Thug**: mafia kill vote
- **Godfather**: mafia kill vote + silence 1 player (silenced cannot vote next day)

## Phase Flow
lobby → role-reveal (8s) → night → day → day-voting → elimination → night (repeat) → end
