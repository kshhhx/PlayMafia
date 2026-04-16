# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API Server**: Express 5 + Socket.IO (no database — in-memory room store)
- **Frontend**: React + Vite (Tailwind CSS, noir/dark theme)
- **Build**: esbuild (for API server bundle)

## Artifacts

### Mafia Game (`artifacts/mafia-game`)
A real-time multiplayer Mafia game supporting 6–20 players.

**All 15 roles:**
- **Civilian faction**: Bystander, Detective, Nurse, Priest, Judge, Sheriff, Bodyguard, Vixen, Hypnotist, Journalist
- **Mafia faction**: Thug, Godfather, Thief, Lawyer, Snitch

**Role setup progression (13–20 players):**
| Players | Civ | Mafia | Bystanders | New at this count |
|---------|-----|-------|-----------|-------------------|
| 13 | 9 | 4 (thug×2, godfather, snitch) | ×5 | bodyguard, judge, snitch |
| 14 | 10 | 4 | ×5 | sheriff |
| 15 | 11 | 4 | ×5 | vixen |
| 16 | 12 | 4 (thug×2, godfather, snitch) | ×5 | hypnotist |
| 17 | 13 | 4 | ×5 | priest |
| 18 | 13 | 5 (thug×2, godfather, snitch, thief) | ×4 | journalist + thief (journalist replaces bystander, thief is 5th mafia) |
| 19 | 13 | 6 (thug×2, godfather, snitch, thief, lawyer) | ×4 | lawyer (6th mafia) |
| 20 | 14 | 6 | ×5 | +bystander |

**Night resolution order:**
1. Thief blocks
2. Vixen seduces (discarded if Vixen was blocked)
3. Blocked/seduced abilities discarded
4. Snitch badmouth registration
5. Bodyguard protection
6. Nurse protection
7. Mafia kill (Vixen immunity + nurse/bodyguard deflection)
8. Sheriff kill
9. Priest kill
10. Godfather silence + Hypnotist tracking

**Key mechanics:**
- Judge's day vote counts double
- Hypnotized player's vote mirrors the Hypnotist's own vote; if Hypnotist is silenced, hypnotized player abstains
- Bodyguard dies in place of their ward
- Vixen seduces one player per night: discards their night action and makes them immune to the Mafia kill that night
- Sheriff/Priest kills shown as `additionalNightEliminated` alongside primary mafia kill
- Private notifications: `judge:result`, `lawyer:result`, `journalist:result`, `priest:investigate:result`, `night:you:were:blocked`, `night:you:were:seduced`, `night:you:were:hypnotized`, `night:priest:investigated:you`
- Mystery Mode: hides roles and vote breakdowns

### API Server (`artifacts/api-server`)
Socket.IO backend with in-memory room store. No database.

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
