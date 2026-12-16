# Chess 1.0 — Plan

## Context
`MANISH50/Chess1.0` is empty (only `README.md`). The goal is a chess game that suits **complete beginners and experienced players**. It has two parts:
- **Training**: a step-by-step course that takes a new player from zero to strong, then a second level that teaches *how strong players think*.
- **Direct Play**: 2 players on one device, Play vs Robot (Guide mode off by default, can be turned on), and an **Online "Coming soon"** tile that does nothing yet.

Decisions already made: **web app**, **Stockfish** as the robot's engine, **progress saved on the device** (no login, no server).

## Tech stack
| Need | Choice | Why |
|---|---|---|
| App | **Vite + React + TypeScript** | Fast, typed, easy to host for free (GitHub Pages/Netlify) |
| Chess rules | **chess.js** (BSD) | Legal moves, check/mate, FEN/PGN. We don't write the rules ourselves |
| Board UI | Our own SVG board component | Full control over arrows, highlights and lesson overlays |
| Piece art | "cburnett" set (CC BY-SA, credited on an About screen) | Free, looks standard |
| Robot | **stockfish.js WASM** in a Web Worker | Strong, works offline, has difficulty levels, also gives hints |
| Storage | `localStorage` behind a `progressStore` module | No server needed |
| Tests | **Vitest** (logic) + **Playwright** (end to end) | Playwright is already installed here |

**Licence note:** Stockfish is GPL-3. A private repo is fine. If the game is ever made public or sold, the app must be GPL and offer its source code. Decide this before you launch (Phase 5).

## Project layout
```
src/
  core/        game.ts (wraps chess.js), clock.ts, pgn.ts
  engine/      stockfish.worker.ts, engine.ts (UCI wrapper: bestMove, evaluate, skill level)
  board/       Board.tsx, Square.tsx, Arrows.tsx, PromotionDialog.tsx
  play/        LocalGame.tsx, RobotGame.tsx, GuidePanel.tsx, GameReview.tsx, OnlineSoon.tsx
  training/    Academy.tsx, LessonPlayer.tsx, PuzzleRunner.tsx, MasterMind.tsx
  content/     academy/*.json, mastermind/*.json, puzzles/*.json  (lessons are data, not code)
  progress/    progressStore.ts (lessons done, puzzle streak, robot wins, badges)
  App.tsx      Home: [Training] [Direct Play] [Settings]
tests/         unit/*.test.ts, e2e/*.spec.ts
```

## Training Level 1 — "Academy" (8 sections, about 40 lessons)
Each section unlocks once the one before it is done. Every lesson follows the same 3 steps: **Learn** (short text + animated board) → **Try** (an interactive task on the board, checked by chess.js) → **Quiz** (3 to 5 positions). Finishing a section gives a badge.

1. **Meet the Board**: squares, files, ranks, coordinates, how the pieces start, piece values.
2. **How Pieces Move**: one lesson per piece, with "collect the stars" mini-games (a piece moves to collect targets).
3. **Special Rules**: capture, check, getting out of check, checkmate, stalemate, castling, en passant, promotion, draws (repetition, 50 moves, not enough material).
4. **First Checkmates**: queen + king, two rooks (ladder mate), rook + king, back-rank mate, mate in 1 drills.
5. **Opening Principles**: control the centre, develop pieces, castle early, don't move the queen too early, common traps (Scholar's mate and how to defend against it), 4 beginner openings (Italian, London, Queen's Gambit, Sicilian, explained by their *ideas*, not memorised lines).
6. **Tactics**: fork, pin, skewer, discovered attack, double check, removing the defender, deflection, decoy, plus a puzzle set for each.
7. **Middlegame Strategy**: pawn structure, weak squares and outposts, open files, good vs bad bishop, king safety, making a plan.
8. **Endgames**: king + pawn, opposition, square of the pawn, Lucena and Philidor (rook endings), the active king.

**Graduation**: a test game against the Robot at Level 5 with Guide mode off.

## Training Level 2 — "Master Mind" (thinking in layers)
This level unlocks after Academy Section 6. It teaches a **thinking routine**, practises it, and then shows it in famous games.

1. **The Thinking Routine**, practised on every Master Mind puzzle:
   - Layer 1, *Safety*: what did my opponent's last move threaten? (Checks, Captures, Threats: CCT)
   - Layer 2, *Candidates*: list 2 or 3 candidate moves before choosing one.
   - Layer 3, *Calculate*: "I go, they go, I go", 1 then 2 then 3 moves deep.
   - Layer 4, *Plan*: where do my pieces belong 5 moves from now?
   - Layer 5, *Blunder check*: before moving, ask "what is their best reply?"
   In "thinking mode" puzzles, the user fills in each layer (marks the threats, picks candidates) before the move is accepted.
2. **Visualization drills**: play out moves "in your head" on a hidden board, then answer questions. Depth grows from 1 to 4 moves.
3. **Prophylaxis & Psychology**: stop the opponent's plan first, what to do in a worse position, time management, how to handle tilt (playing badly after a loss).
4. **How the Greats Win**: annotated classic games, paused at key moments with "What would you play?" (Morphy's Opera Game 1858, Anderssen's Immortal Game 1851, Capablanca's endgame technique, Tal's sacrifices, Fischer's clarity, Kasparov–Topalov 1999). Each one teaches a single idea: development, initiative, simplifying, sacrifice, and so on. The move lists of historical games are public facts; all commentary is our own.
5. **Tips & Tricks cards**: short rules of thumb ("rooks belong behind passed pawns", "when ahead, trade pieces, not pawns", and similar), shown as a daily tip on the Home screen.

## Direct Play
**Option 1: Two Players (pass and play)**
- Players take turns on one device. Optional board flip after each move, undo (only if both agree), an optional clock (5, 10 or 15 minutes, or none), resign and offer draw, and PGN download at the end.

**Option 2: vs Robot**
- 8 levels (Stockfish Skill Level plus search depth and time limits), from "Pawn" (beginner) to "Grandmaster". Choose White, Black or random.
- **Guide mode: OFF by default.** A toggle before and during the game. When ON:
  - **Hint** button: an arrow for the best move, plus a plain-English reason (built from engine data: "wins a piece", "stops mate", "develops a piece").
  - **Threat alert**: shows what the robot threatens after its move.
  - **Move feedback**: each of your moves is rated Best / Good / Inaccuracy / Mistake / Blunder, based on how much the evaluation drops.
  - **"Show me the plan"**: the engine's best line for the next 3 moves.
- When the game ends: **Game Review** for both modes, using the same engine analysis, with your key mistakes highlighted and links to the matching Academy lesson (for example, a missed fork links to Section 6, "Fork").

**Option 3: Online:** the tile shows a "Coming soon" badge and is disabled. Not planned now.

## Ads (earning money without annoying players)
**Provider:** **Google AdSense + Ad Placement API** (`adBreak()` / `adConfig()`). It is made for HTML5 games: it shows full-screen ads only at "natural breaks" and has its own frequency limits. Approval needs a public site, privacy policy and a consent banner for EU/UK visitors (Google's certified CMP).

All ad code sits in `src/ads/adManager.ts`. Screens never call AdSense directly; they ask `adManager.requestBreak("pause" | "gameEnd" | "quit")`. During development it shows a grey placeholder box, so tests never load real ads.

| Where | Type | Rule |
|---|---|---|
| **Sidebar** on wide screens (≥1024px) | Small fixed display ad (300×250 / 160×600) | Always beside the board, never covers it, never moves the layout. Not shown on phones |
| Phones | Small banner at the bottom | Only on Home, menus and the pause screen. **Never while the board is in play** |
| **Pause** screen | Interstitial (`adBreak type:"pause"`) | Not every pause: at most 1 per 5 minutes |
| **Game end** (win/loss/draw) | Interstitial (`type:"next"`) | Shown after the result is visible, before Review/Rematch. Skipped if the game lasted less than 2 minutes |
| **Quit** a game or lesson | Interstitial (`type:"browse"`) | Same 5-minute shared cap |

**Anti-frustration rules (in `adManager`):**
- No ads in the **first session** and the **first 3 games** of a new player.
- **Never** during a move, a Guide hint, a lesson task, a puzzle, or while the clock is running.
- **No ads on menu clicks.** Going through options is always ad-free.
- One shared cooldown for all interstitials (5 minutes), and at most 1 interstitial for every 2 finished games.
- If a player loses 2 games in a row, the next game-end ad is skipped, so they are not punished when they are already upset.
- Every interstitial can be skipped after 5 seconds (AdSense handles this). If an ad fails to load, the game continues straight away.
- Later option: a one-time **"Remove ads"** purchase (Phase 6, not planned in detail yet).

## Build phases (each phase = a commit and a push to `claude/clever-lamport-yc5kyn`, with my OK before each one)
1. **Foundation**: Vite project, `core/game.ts`, SVG board (drag and tap to move, highlights, promotion), Home screen, Two Players mode. Tests: rules wrapper, clock.
2. **Robot**: Stockfish worker, `engine.ts`, difficulty levels, vs Robot screen, Guide mode, Game Review. Tests: engine wrapper with a mocked worker, move-rating thresholds.
3. **Academy**: LessonPlayer + PuzzleRunner engines, lesson JSON format, all 8 sections, progressStore, badges.
   *Done. As built: one LessonPlayer handles puzzles too (no separate PuzzleRunner), lessons are typed TypeScript data instead of JSON (so the type-checker catches mistakes), and there are 48 lessons.*
4. **Master Mind**: thinking-mode puzzles, visualization drills, annotated famous games, daily tip.
5. **Polish**: sound, dark/light theme, mobile layout, installable PWA (offline use), About/credits, decision on the GPL licence, deployment.
6. **Ads**: `adManager` with the placeholder first (Sidebar slot, pause/end/quit hooks, all rules), unit tests for every rule, then privacy policy + consent banner, and real AdSense IDs after Google approves the public site.

## Verification
- `npm run test`: Vitest unit tests (rules, clock, engine wrapper, lesson-task checker, progressStore, move-rating, and **adManager rules**: cooldown, first-session skip, the losing-streak skip, no ad during play).
- `npm run e2e -- --trace off`: Playwright tests that play Scholar's mate in Two Players mode, beat Robot Level 1 using hints, finish Academy Lesson 1.1, and check that progress is still there after a reload.
- `npm run build` must pass. After that I run the app and take screenshots of each screen to check the UI.
