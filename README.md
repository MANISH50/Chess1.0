# Chess 1.0

A chess game for **complete beginners and experienced players**: learn step by step in Training, or jump straight into a game.

**Play it here: https://manish50.github.io/Chess1.0/**

The full plan is in [docs/PLAN.md](docs/PLAN.md).

## Status

| Part | State |
|---|---|
| Phase 1: board, Home screen, **Two Players** | ✅ Done |
| Phase 2: **Play vs Robot** (Stockfish) + Guide mode + Game Review | ✅ Done |
| Phase 3: Training — **Academy** (8 sections, 48 lessons) | ✅ Done |
| Phase 4: Training — Master Mind | Next |
| Phase 5: Polish, PWA, deployment | Planned |
| Phase 6: Ads (sidebar + natural breaks, with limits) | Planned |
| Play Online | Coming soon (not planned yet) |

## The 3D battlefield
Games are played on a **3D board** by default: black and white marble on a stone plinth, in a ruined battlefield at night
(moonlight, fog, two burning braziers, torn war banners, falling ash and embers).
- Tap a piece, then tap a square. Drag empty space to turn the view, pinch or scroll to zoom.
- **Reset view** and **Top view** buttons; the view turns to your side when you play Black.
- Moves are animated: pieces slide, knights jump, captured pieces sink into the board.
- Hint, threat and plan arrows from the Guide lie flat on the board and stay visible behind pieces.
- **Battlefield 3D / Classic 2D** is chosen on the game setup screen or under the board, and remembered on this device.
  Devices that cannot draw 3D (no WebGL) get the classic board automatically.
- **Effects: High / Low**: Low turns off shadows, ash and embers for slower phones (chosen automatically at first).
- Lessons always use the flat board, so squares, stars and arrows are easy to read.
- Everything is drawn in code with [three.js](https://threejs.org/): no 3D model or image files.
  The 3D code loads only when a game starts (about 160 KB compressed), so menus and lessons stay fast.

![3D battlefield](docs/screenshot-battlefield.jpg)

## Two Players mode
- Tap a piece, then tap a target square, **or** drag the piece. Legal moves are shown as dots.
- Optional clock (5, 10 or 15 minutes). It starts after White's first move.
- Undo and draw offers need the other player to agree.
- Resign, pause, flip the board (or turn it after every move), and download the game as PGN.
- All the official rules: castling, en passant, promotion (you choose the piece), checkmate, stalemate, threefold repetition, 50-move rule, insufficient material, and running out of time.

## Play vs Robot
- 8 levels, from **Pawn** (gives pieces away) to **Grandmaster** (full Stockfish strength). The lowest levels mix in random moves so beginners can win.
- Play as White, Black or Random. Take back a move, resign or quit.
- **Guide mode** (off by default, can be switched on or off during the game):
  - 💡 **Hint**: a green arrow for the best move and a plain-English reason ("Takes space in the centre", "Stops the checkmate threat"…).
  - ⚠️ **Threat alerts**: red arrows for checkmate threats and pieces you are about to lose.
  - **Move feedback**: every move is rated Best ★ / Good ✓ / Inaccuracy ?! / Mistake ? / Blunder ??, with the better move.
  - 🗺 **Show me the plan**: the engine's best line for the next moves, with blue arrows.

## Game Review
After any game (robot or two players), the engine checks every move: a summary of ratings, the **key moments**
(your mistakes, each named: missed checkmate, left a piece undefended…), and the better move with a green arrow.

## Training — Academy
8 sections that take a new player from zero to real games. Each section opens when the one before it is finished,
and gives a badge when it is done.

| # | Section | Lessons | Badge |
|---|---|---|---|
| 1 | Meet the Board | 4 | Board Explorer |
| 2 | How Pieces Move | 6 | Piece Master |
| 3 | Special Rules | 8 | Rule Keeper |
| 4 | First Checkmates | 5 | Mate Maker |
| 5 | Opening Principles | 5 | Opening Expert |
| 6 | Tactics | 9 | Tactician |
| 7 | Middlegame Strategy | 6 | Strategist |
| 8 | Endgames | 5 | Endgame Expert |

- Every lesson has three parts: **Learn** (short text and a board), **Try** (a task on the board) and **Quiz**.
- Tasks: click the right squares, "collect the stars" with one piece in the fewest moves, find the move
  (checkmate, a check, or a whole line where the app plays the opponent's replies), and multiple-choice questions.
- A wrong try gets "Try again", then a hint, then a **Show me** button.
- **Graduation**: beat the robot at Level 5 (Queen) with the Guide off.
- Game Review links each mistake to the lesson that practises it ("Practise: The back-rank mate").
- Progress is saved on this device only (`localStorage`). "Reset progress" on the Academy screen clears it.
- Lessons are data, not code: `src/content/academy/s1-board.ts` … `s8-endgames.ts`.

![Academy](docs/screenshot-academy.png)

## Run it

```bash
npm install
npm run dev        # open the printed localhost link
npm test           # unit tests (Vitest)
npm run e2e        # browser tests (Playwright), including a walk-through of all 48 lessons
npm run verify:puzzles  # Stockfish checks that every lesson's "best move" really is best (slow, ~1 min)
npm run build      # production build in dist/
```

## Deployment (GitHub Pages)
Every push to `main` runs `.github/workflows/deploy.yml`: it installs, runs the unit tests, builds, and publishes `dist/`
to https://manish50.github.io/Chess1.0/. You can also run it by hand from the **Actions** tab ("Run workflow").

One-time setup: repository **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Project layout
```
src/core/    game.ts (the rules, wrapping chess.js), clock.ts
src/board/   Board.tsx (SVG board: tap, drag, highlights), GameBoard.tsx (3D or 2D), PromotionDialog.tsx, pieces.ts
src/board3d/ BattlefieldScene.ts (the 3D scene), environment.ts (the battlefield), pieces.ts (3D pieces),
             textures.ts (marble, stone, fog, fire), layout.ts (square <-> 3D maths, move animations), Board3D.tsx
src/settings/  settingsStore.ts (3D or 2D board, effects level; saved on this device)
src/engine/  engine.ts (Stockfish over UCI in a Web Worker), levels.ts (8 robot levels), evaluate.ts (move ratings)
src/guide/   guide.ts (hint reasons, threat finder, mistake themes)
src/play/    LocalGame.tsx, RobotGame.tsx, GuidePanel.tsx, GameReview.tsx, MoveList.tsx, ConfirmDialog.tsx
src/training/  Academy.tsx (sections and locks), LessonPlayer.tsx (Learn/Try/Quiz), rules.ts (task checks), academy.ts
src/content/academy/  the 48 lessons, one file per section
src/progress/  progressStore.ts (lessons done, robot wins, graduation; saved in localStorage)
public/stockfish/  the Stockfish 19 lite engine (WASM)
tests/unit/  rules, clock, engine, guide, lesson content and progress tests
tests/e2e/   full games and every lesson, played in a real browser
tests/puzzles/  Stockfish check of the lesson answers (npm run verify:puzzles)
```

## Credits
- Rules: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause).
- Chess engine: [Stockfish](https://stockfishchess.org/) via [Stockfish.js](https://github.com/nmrugg/stockfish.js) 19 lite (GPL-3.0, see `LICENSES/stockfish-GPL-3.0.txt`).
  Because the published game includes this engine, Chess 1.0 itself is licensed under the **GPL-3.0** (see `LICENSE`),
  and the app links to this source code in its footer.
- 3D graphics: [three.js](https://threejs.org/) (MIT, see `LICENSES/three-MIT.txt`).
- Heading font: [Cinzel](https://github.com/NDISCOVER/Cinzel) by The Cinzel Project Authors, via Fontsource (SIL Open Font Licence 1.1, see `LICENSES/cinzel-OFL-1.1.txt`).
- 2D piece artwork: the "cburnett" set as shipped in [react-chessboard](https://github.com/Clariity/react-chessboard) (MIT, see `LICENSES/react-chessboard.txt`).
