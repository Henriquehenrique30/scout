# Scout Hub - Football Scouting Department

## Overview

A full-stack web application for a football club's scouting department to manage leagues, track players, and manage recruitment pipelines.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS + Shadcn/ui
- **Routing**: Wouter

## Authentication

- Clerk-managed auth (Replit provisioned)
- Landing page for unauthenticated users + branded sign-in at /sign-in
- All routes and API endpoints protected
- Admin page at /admin — requires ADMIN_USER_IDS env var with comma-separated Clerk user IDs
- Layout shows logged-in user initials/avatar + logout button
- **Setup**: sign in → visit /admin → copy your user ID → set ADMIN_USER_IDS env var → restart

## Features

### Home Dashboard
- Stats: Total Wyscout leagues, total players, monitored players, expiring contracts
- Recent 3 players registered
- Base leagues list + Wyscout leagues list
- Monitored players (candidates for hiring)
- Pipeline summary by stage
- Alert banner for expiring contracts (within 12 months)

### Leagues
- Two types: `base` (standard leagues) and `wyscout` (with Wyscout CSV data)
- Create, edit, delete leagues
- Upload logo via URL
- Import players via CSV (Wyscout format)
- League detail page with full player table

### Player Database
- Full CRUD for players
- Filters: status, contract expiring, name search
- KPI groups: Attack, Creation, 1x1, Defense, Goalkeeper, Discipline
- Expandable KPI view in table
- Status: scouted, monitored (candidates), our_player

### Pipeline
- Kanban-style view with stages: Interest → Contact → Negotiation → Board Approval → Signed / Rejected
- Move players between stages
- Add notes to each pipeline entry

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Database Schema

- `leagues` — League information (name, country, type, logoUrl, season)
- `players` — Player data including KPI JSON fields (kpi_attack, kpi_creation, kpi_1x1, kpi_defense, kpi_goalkeeper, kpi_discipline)
- `pipeline` — Recruitment pipeline entries (player_id, stage, notes)

## Note on api-zod

After running codegen, manually update `lib/api-zod/src/index.ts` to only have:
```ts
export * from "./generated/api";
```
(Remove the `export * from "./generated/types"` line to avoid duplicate export errors)
