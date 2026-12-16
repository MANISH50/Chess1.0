# Chess 1.0

A chess game for **complete beginners and experienced players**: learn step by step in Training, or jump straight into a game.
The full plan is in [docs/PLAN.md](docs/PLAN.md).

## Status

| Part | State |
|---|---|
| Phase 1: board, Home screen, **Two Players** | ✅ Done |
| Phase 2: Play vs Robot (Stockfish) + Guide mode + Game Review | Next |
| Phase 3: Training — Academy (8 sections) | Planned |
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
src/play/    LocalGame.tsx (Two Players), MoveList.tsx, ConfirmDialog.tsx
tests/unit/  rules and clock tests
tests/e2e/   full games played in a real browser
```

## Credits
- Rules: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause).
- Piece artwork: the "cburnett" set as shipped in [react-chessboard](https://github.com/Clariity/react-chessboard) (MIT, see `LICENSES/react-chessboard.txt`).
