import { Chess, type PieceSymbol, type Square } from 'chess.js';
import type { Color } from '../core/game';
import type { Score } from '../engine/engine';

export const PIECE_VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
export const PIECE_NAME: Record<PieceSymbol, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

export interface Uci {
  from: Square;
  to: Square;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

export function parseUci(uci: string): Uci {
  return {
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
    promotion: (uci[4] as Uci['promotion']) || undefined,
  };
}

/** Is the piece on `square` in danger: attacked and not defended, or attacked by something cheaper? */
function inDanger(chess: Chess, square: Square): boolean {
  const piece = chess.get(square);
  if (!piece || piece.type === 'k') return false;
  const enemy = piece.color === 'w' ? 'b' : 'w';
  const attackers = chess.attackers(square, enemy);
  if (attackers.length === 0) return false;
  const defenders = chess.attackers(square, piece.color);
  const cheapest = Math.min(...attackers.map((sq) => PIECE_VALUE[chess.get(sq)!.type]));
  return defenders.length === 0 || cheapest < PIECE_VALUE[piece.type];
}

/** The same position with the other side to move (a "pass"), or null if that is not a legal position. */
function passTurn(fen: string): Chess | null {
  const parts = fen.split(' ');
  parts[1] = parts[1] === 'w' ? 'b' : 'w';
  parts[3] = '-';
  try {
    const c = new Chess(parts.join(' '));
    return c;
  } catch {
    return null;
  }
}

export interface Threat {
  kind: 'mate' | 'piece';
  text: string;
  /** For drawing a red arrow: the attacking move (mate threat) or attacker → target (piece threat). */
  from: Square;
  to: Square;
}

/**
 * What is the opponent threatening against `me`? Looks for a checkmate in one
 * and for my pieces that can be taken for free. Uses only the rules, no engine.
 */
export function findThreats(fen: string, me: Color): Threat[] {
  const chess = new Chess(fen);
  const threats: Threat[] = [];
  const enemy: Color = me === 'w' ? 'b' : 'w';

  // 1. If I passed, could the opponent mate me at once?
  if (chess.turn() === me && !chess.inCheck()) {
    const pass = passTurn(fen);
    if (pass) {
      for (const m of pass.moves({ verbose: true })) {
        pass.move(m);
        const mate = pass.isCheckmate();
        pass.undo();
        if (mate) {
          threats.push({ kind: 'mate', text: `Danger! Your opponent threatens checkmate with ${m.san}.`, from: m.from, to: m.to });
          break;
        }
      }
    }
  }

  // 2. Which of my pieces are hanging? Most valuable first.
  const mine: { square: Square; type: PieceSymbol }[] = [];
  for (const row of chess.board()) for (const p of row) if (p && p.color === me) mine.push({ square: p.square, type: p.type });
  mine.sort((a, b) => PIECE_VALUE[b.type] - PIECE_VALUE[a.type]);
  for (const p of mine) {
    if (!inDanger(chess, p.square)) continue;
    const attackers = chess.attackers(p.square, enemy);
    const cheapest = attackers.reduce((a, b) => (PIECE_VALUE[chess.get(a)!.type] <= PIECE_VALUE[chess.get(b)!.type] ? a : b));
    threats.push({
      kind: 'piece',
      text: `Your ${PIECE_NAME[p.type]} on ${p.square} is under attack by the ${PIECE_NAME[chess.get(cheapest)!.type]} on ${cheapest}.`,
      from: cheapest,
      to: p.square,
    });
  }
  return threats;
}

/** Can the side to move give checkmate right now? */
function canMateInOne(chess: Chess): boolean {
  for (const m of chess.moves({ verbose: true })) {
    chess.move(m);
    const mate = chess.isCheckmate();
    chess.undo();
    if (mate) return true;
  }
  return false;
}

/** Explains in plain English why a move is good. `score` is the engine's score for the mover. */
export function explainMove(fen: string, uci: string, score?: Score): string {
  const chess = new Chess(fen);
  const wasInCheck = chess.inCheck();
  const { from, to, promotion } = parseUci(uci);
  const piece = chess.get(from);
  const fromInDanger = inDanger(chess, from);
  const mateThreat = findThreats(fen, chess.turn()).find((t) => t.kind === 'mate');
  let move;
  try {
    move = chess.move({ from, to, promotion });
  } catch {
    return 'This is the strongest move here.';
  }
  if (!piece) return 'This is the strongest move here.';

  if (move.san.endsWith('#')) return 'Checkmate! This move wins the game.';
  if (score?.type === 'mate' && score.value > 0) {
    return `This starts a forced checkmate in ${score.value} move${score.value === 1 ? '' : 's'}.`;
  }
  if (move.promotion) return `Promotes your pawn to a ${PIECE_NAME[move.promotion]}.`;
  if (move.captured) {
    const name = PIECE_NAME[move.captured];
    const safe = !inDanger(chess, to);
    if (PIECE_VALUE[move.captured] > PIECE_VALUE[piece.type]) {
      return `Wins material: your ${PIECE_NAME[piece.type]} takes their ${name}, which is worth more.`;
    }
    if (safe) return `Wins the ${name} on ${to} for free.`;
    return `Takes the ${name} on ${to}. It is a fair trade.`;
  }
  if (wasInCheck) return 'Gets your king out of check safely.';
  if (move.san.endsWith('+')) return 'Gives check, so your opponent has to look after the king first.';
  if (mateThreat && !canMateInOne(chess)) {
    return `Stops the checkmate threat: your opponent wanted to play ${mateThreat.text.match(/with (\S+)\.$/)?.[1] ?? 'a mating move'}.`;
  }
  if (move.isKingsideCastle() || move.isQueensideCastle()) return 'Castles: your king gets safe and your rook joins the game.';
  if (fromInDanger) return `Moves your ${PIECE_NAME[piece.type]} away from danger.`;
  const homeRank = piece.color === 'w' ? '1' : '8';
  if ((piece.type === 'n' || piece.type === 'b') && from[1] === homeRank) {
    return `Develops your ${PIECE_NAME[piece.type]}: it joins the game and helps control the centre.`;
  }
  if (piece.type === 'p' && ['d4', 'e4', 'd5', 'e5'].includes(to)) return 'Takes space in the centre.';
  return 'This is the strongest move: it improves your position the most.';
}

/** Turns engine moves (UCI) into normal chess notation: ["e2e4","e7e5"] → ["e4","e5"]. */
export function pvToSan(fen: string, pv: string[], maxPlies = 6): string[] {
  const chess = new Chess(fen);
  const out: string[] = [];
  for (const uci of pv.slice(0, maxPlies)) {
    try {
      out.push(chess.move(parseUci(uci)).san);
    } catch {
      break;
    }
  }
  return out;
}

/** "3. Nf3 d5 4. Bb5" — a line of moves with move numbers, starting from `fen`. */
export function formatLine(fen: string, sans: string[]): string {
  const parts = fen.split(' ');
  let moveNo = Number(parts[5]);
  let white = parts[1] === 'w';
  const out: string[] = [];
  sans.forEach((san, i) => {
    if (white) out.push(`${moveNo}. ${san}`);
    else {
      out.push(i === 0 ? `${moveNo}... ${san}` : san);
      moveNo++;
    }
    white = !white;
  });
  return out.join(' ');
}

export type MistakeTheme =
  | 'missed-mate'
  | 'allowed-mate'
  | 'missed-material'
  | 'hung-piece'
  | 'positional';

export const THEME_TEXT: Record<MistakeTheme, string> = {
  'missed-mate': 'Missed a checkmate',
  'allowed-mate': 'Allowed a checkmate',
  'missed-material': 'Missed a chance to win material',
  'hung-piece': 'Left a piece undefended',
  positional: 'Chose a weaker plan',
};

/**
 * Names what kind of mistake a move was, so the player knows what to practise.
 * `before` is the best score for the mover before the move; `after` is the opponent's score after it.
 */
export function mistakeTheme(fenBefore: string, played: string, best: string | null, before: Score, after: Score): MistakeTheme {
  if (before.type === 'mate' && before.value > 0) return 'missed-mate';
  if (after.type === 'mate' && after.value > 0) return 'allowed-mate';
  const chess = new Chess(fenBefore);
  const mover = chess.turn();
  if (best) {
    const b = parseUci(best);
    const target = chess.get(b.to);
    if (target && target.color !== mover) return 'missed-material';
  }
  try {
    chess.move(parseUci(played));
    if (findThreats(chess.fen(), mover).some((t) => t.kind === 'piece')) return 'hung-piece';
  } catch {
    /* ignore an impossible move */
  }
  return 'positional';
}
