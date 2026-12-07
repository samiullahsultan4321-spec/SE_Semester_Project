# Tic-Tac-Toe: Web-Based 3×3 Game Platform

Software Engineering, Fall 2026. Client: Dr. Shahid Manzoor.
Team: Talha Talib (BSDSF24M039, UI), Samiullah (BSDSF24M007, engine), Atif Hussain (BSDSF24M037, controller, integration and testing).

A two-player Tic-Tac-Toe game that runs in the browser. This is the integrated Sprint 4 build of the three components specified in D3: **UI Layer + Game Controller + Game Logic Engine**, plus an optional Node **backend** that serves the game and exposes the same engine as a JSON API.

## Run it

| Way | Command | Notes |
|---|---|---|
| Just open it | double-click `index.html` | Works offline. No install, no server, no network requests. |
| With the backend | `node server.js` then open http://localhost:3000 | Node 18+ only, **no npm install needed**. |
| Backend engine mode | open http://localhost:3000/?engine=remote | Same game, but every move is decided by the backend through `/api`. |
| Run all tests | `npm test` (or `node tests/run-all.js`) | 51 tests, no packages needed. |

Optional page parameters: `?ai=off` hides the "vs Computer" mode.

## Architecture (D3, section 3)

```
 Players ──click──▶ UI Layer ──event──▶ Game Controller ──makeMove / reset──▶ Game Logic Engine
 (ui.js)            (controller.js)          (engine.js, or remote-engine.js ─HTTP─▶ server.js ─▶ engine.js)
            ◀──render(snapshot)──      ◀────────── snapshot ───────────────
```

| File | Part | Responsibility |
|---|---|---|
| `js/engine.js` | Game Logic Engine (Samiullah) | Board, turns, move validation, 8 winning lines, draw, reset. No DOM. Interface `getState / makeMove / reset`. |
| `js/ui.js` | UI Layer (Talha) | Draws cells, status, score, winning-line highlight, restart control. No game rules. |
| `js/controller.js` | Game Controller (Atif) | The only link between UI and engine. Redraws everything from each snapshot, catches errors, keeps the session score and runs the computer's turn. |
| `js/remote-engine.js` | Integration adapter | Same three operations over HTTP. Only the controller notices the difference. |
| `server.js` | Backend | Static file server plus `/api` JSON endpoints. Rules stay in `engine.js`. |
| `js/ai.js` | Optional computer opponent | Easy, Medium and Hard (minimax). See the scope note below. |

## Backend API (the `IGameEngine` contract as JSON)

Add `?game=<id>` to give each game its own engine (default id: `default`).

| Request | Response |
|---|---|
| `GET /api/state` | snapshot `{board, currentPlayer, status, winner, winningLine}` |
| `POST /api/move` with `{"index": 4}` | `{accepted, reason, state}`; reason is `CELL_OCCUPIED`, `INVALID_INDEX` or `GAME_OVER` when rejected |
| `POST /api/reset` | fresh snapshot |
| `GET /api/health` | `{"ok": true}` |

Another team can reuse the engine either as `js/engine.js` (`TTT.createEngine()`) or through this API.

## Where each D3 requirement lives

| Requirement | Implemented in |
|---|---|
| REQ-SYS1 display the board | `ui.js` (cells built at start), `controller.js start()` |
| REQ-SYS2 / 3 place a symbol, alternate turns | `engine.js makeMove` |
| REQ-SYS4 status and result texts | `ui.js render` (texts exactly as in D3) |
| REQ-SYS5 / 6 win and draw | `engine.js evaluateBoard` (win checked before draw) |
| REQ-SYS7 block moves after game over | UI disables cells **and** engine returns `GAME_OVER` |
| REQ-SYS8 restart without reload | `controller.js handleRestart` → `engine.reset()` |
| REQ-SYS9 highlight the winning line | `ui.js` + `css/style.css` (amber tile, heavy border, strike line: not colour alone) |
| REQ-SYS10 UI synced with state | the controller redraws the whole display from every snapshot |
| NFR 5.2, 5.9 | 44 px+ cells, 4.5:1 contrast, keyboard (Tab, arrows, Enter/Space), `aria-label` such as "Cell 1, empty", reduced-motion support, light and dark themes |
| NFR 5.3, 5.7, 5.8 | plain HTML/CSS/JS, under 50 KB for the game files, system fonts, no libraries, no network after load, no data stored |

Full test traceability is in `docs/TEST_CASES.md`; the integration view for D5 is in `docs/INTEGRATION.md`.

## Scope note (please read before submitting)

D2, D3 and D4 list **AI opponents as out of scope unless approved by the client**, and D4 names scope creep as hazard 2.1.3. The AI code from your `TIC-TAC-TOE.zip` is included as an *optional* mode (two players stays the default). If Dr. Shahid has not approved it, either get approval or delete `js/ai.js` and its `<script>` line in `index.html`. The game then hides the mode switch automatically, and nothing else changes.

The Node backend also goes beyond D3 (which says no server is needed). The game does not depend on it: opening `index.html` directly is the default and meets every D3 requirement.
