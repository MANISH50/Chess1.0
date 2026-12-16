# Chess 1.0

A chess game for **complete beginners and experienced players**: learn step by step in Training, or jump straight into a game.
The full plan is in [docs/PLAN.md](docs/PLAN.md).

## Status

| Part | State |
|---|---|
| Phase 1: board, Home screen, **Two Players** | ✅ Done |
| Phase 2: **Play vs Robot** (Stockfish) + Guide mode + Game Review | ✅ Done |
| Phase 3: Training — Academy (8 sections) | Next |
| Phase 4: Training — Master Mind | Planned |
| Phase 5: Polish, PWA, deployment | Planned |
| Phase 6: Ads (sidebar + natural breaks, with limits) | Planned |
| Play Online | Coming soon (not planned yet) |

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

## Run it

```bash
npm install
npm run dev        # open the printed localhost link
npm test           # unit tests (Vitest)
npm run e2e        # browser tests (Playwright)
npm run build      # production build in dist/
```

## Project layout
```
src/core/    game.ts (the rules, wrapping chess.js), clock.ts
src/board/   Board.tsx (SVG board: tap, drag, highlights), PromotionDialog.tsx, pieces.ts
src/engine/  engine.ts (Stockfish over UCI in a Web Worker), levels.ts (8 robot levels), evaluate.ts (move ratings)
src/guide/   guide.ts (hint reasons, threat finder, mistake themes)
src/play/    LocalGame.tsx, RobotGame.tsx, GuidePanel.tsx, GameReview.tsx, MoveList.tsx, ConfirmDialog.tsx
public/stockfish/  the Stockfish 19 lite engine (WASM)
tests/unit/  rules and clock tests
tests/e2e/   full games played in a real browser
```

## Credits
- Rules: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause).
- Chess engine: [Stockfish](https://stockfishchess.org/) via [Stockfish.js](https://github.com/nmrugg/stockfish.js) 19 lite (GPL-3.0, see `LICENSES/stockfish-GPL-3.0.txt`).
  Because the engine is GPL, **if this game is ever published, its source code must be offered under the GPL too** (decision planned for Phase 5).
- Piece artwork: the "cburnett" set as shipped in [react-chessboard](https://github.com/Clariity/react-chessboard) (MIT, see `LICENSES/react-chessboard.txt`).
