# Arm Internal Retro - Vibecode Edition

Lightweight retrospective board for a small engineering team.

It is built around a simple retro workflow:

1. Create a titled retro
2. Share the room link
3. Team members join with a remembered display name
4. Add cards in `What went well` and `What could be better`
5. Vote on the items worth discussing
6. Sort by votes
7. Capture follow-up actions in `Actions`

The app is intentionally small and self-contained: React frontend, Express backend, and SQLite for persistence.

## What It Does

- Creates and lists titled retros from the landing page
- Remembers participant names for future joins
- Supports three columns:
  - `What went well`
  - `What could be better`
  - `Actions`
- Lets participants add, edit, delete, reorder, merge, and split cards
- Supports per-room vote limits
- Shows who voted on a card
- Sorts discussion columns by votes
- Syncs the board live between connected users
- Stores data locally in SQLite

## Main Features

- Fast join flow with shared room link
- Cookie-backed remembered display name
- Compact dark-mode board UI
- Keyboard-friendly interaction model
- Drag-and-drop card reordering
- Structural merge/split support
- Previous retros gallery on the home page
- Single-host deployment model with SQLite

## Project Layout

- [`frontend`](/Users/marbut02/src/RetroBoard/frontend): React + Vite UI
- [`backend`](/Users/marbut02/src/RetroBoard/backend): Express API, SSE realtime, SQLite repository layer
- [`shared`](/Users/marbut02/src/RetroBoard/shared): shared types and constants
- [`docs/reliability.md`](/Users/marbut02/src/RetroBoard/docs/reliability.md): release and test guidance
- [`docs/deployment.md`](/Users/marbut02/src/RetroBoard/docs/deployment.md): deployment notes

## Requirements

- Node.js `22+`
- npm `10+`

## Install

```bash
npm install
```

## Local Development

Run both frontend and backend:

```bash
npm run dev
```

Local URLs:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:4000`

## How To Use

### Create a Retro

1. Open the landing page
2. Check or edit the default retro title
3. Click `Create room`
4. Share the room link

### Join a Retro

1. Open the shared room link
2. Join with your display name
3. On future visits, the app will try to reuse your remembered name

### Run the Retro

1. Add cards in `What went well` and `What could be better`
2. Vote on the cards to discuss
3. Sort by votes
4. Discuss the prioritized cards
5. Create follow-up cards in `Actions`

### Edit and Organize Cards

- Double-click or use keyboard focus + `Enter` to edit
- Drag cards to reorder them
- Drag one card onto another to merge
- Split merged cards from the card menu

## Production Build

Build everything:

```bash
npm run build
```

Run the production server locally:

```bash
npm run start
```

When `frontend/dist` exists, the backend serves the built frontend directly.

## Testing

Run the portable default test suite:

```bash
npm run test
```

Run lint/type checks:

```bash
npm run lint
```

Run browser smoke tests:

```bash
npm run test:e2e
```

Optional backend HTTP suite:

```bash
npm run test:http --workspace backend
```

That HTTP suite should be run in an environment that allows local listener binding.

## Browser Support

Top-tier support targets:

- macOS Chrome
- macOS Firefox

Second-tier support targets:

- Windows Chrome
- Windows Edge
- macOS Safari

## Deployment

Fastest internal deployment path:

```bash
docker compose build
docker compose up -d
```

That runs the app as a single service with SQLite persisted in a Docker volume.

For more detail:

- [`docs/deployment.md`](/Users/marbut02/src/RetroBoard/docs/deployment.md)

## Notes

- SQLite is the primary persistence layer
- The app is intended for a small team and single-host deployment
- The simplest recommended production setup is one internal Linux VM on the Arm network

## Reliability Guidance

Before using it in a live retro, see:

- [`docs/reliability.md`](/Users/marbut02/src/RetroBoard/docs/reliability.md)
