import { Chess, type Move, type Square, type PieceSymbol } from 'chess.js';

export type { Square, Move } from 'chess.js';
export type Color = 'w' | 'b';
export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

export type EndReason =
  | 'checkmate'
  | 'stalemate'
  | 'threefold'
  | 'fifty-move'
  | 'insufficient'
  | 'resign'
  | 'agreement'
  | 'timeout';

export interface GameResult {
  reason: EndReason;
  /** null means the game is a draw. */
  winner: Color | null;
}

export interface MoveInput {
  from: Square;
  to: Square;
  promotion?: PromotionPiece;
}

export const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');
export const colorName = (c: Color): string => (c === 'w' ? 'White' : 'Black');

/**
 * The single place that knows the rules of chess. It wraps chess.js and adds the
 * endings that chess.js does not track itself: resigning, agreed draws and running out of time.
 */
export class ChessGame {
  private chess: Chess;
  private forcedResult: GameResult | null = null;

  constructor(fen?: string) {
    this.chess = fen ? new Chess(fen) : new Chess();
  }

  get fen(): string {
    return this.chess.fen();
  }

  get turn(): Color {
    return this.chess.turn();
  }

  /** Every move played so far, oldest first. */
  get history(): Move[] {
    return this.chess.history({ verbose: true });
  }

  get lastMove(): Move | null {
    const h = this.history;
    return h.length ? h[h.length - 1] : null;
  }

  pieceAt(square: Square): { type: PieceSymbol; color: Color } | null {
    return this.chess.get(square) ?? null;
  }

  /** Squares the piece on `from` may legally move to. Empty when the game is over. */
  legalTargets(from: Square): Square[] {
    if (this.result()) return [];
    const targets = this.chess.moves({ square: from, verbose: true }).map((m) => m.to);
    return [...new Set(targets)];
  }

  /** True when moving from `from` to `to` is a legal pawn move onto the last rank. */
  needsPromotion(from: Square, to: Square): boolean {
    return this.chess
      .moves({ square: from, verbose: true })
      .some((m) => m.to === to && m.promotion !== undefined);
  }

  /** Plays a move. Returns null (and changes nothing) if the move is illegal or the game is over. */
  move(input: MoveInput): Move | null {
    if (this.result()) return null;
    try {
      return this.chess.move({ from: input.from, to: input.to, promotion: input.promotion ?? 'q' });
    } catch {
      return null;
    }
  }

  /** Takes back the last move. Also cancels a resign, draw or timeout result. */
  undo(): Move | null {
    this.forcedResult = null;
    return this.chess.undo();
  }

  inCheck(): boolean {
    return this.chess.inCheck();
  }

  /** The square of the king that is in check, or null. */
  checkedKingSquare(): Square | null {
    if (!this.chess.inCheck()) return null;
    return this.chess.findPiece({ type: 'k', color: this.turn })[0] ?? null;
  }

  resign(color: Color): void {
    if (!this.result()) this.forcedResult = { reason: 'resign', winner: other(color) };
  }

  agreeDraw(): void {
    if (!this.result()) this.forcedResult = { reason: 'agreement', winner: null };
  }

  /**
   * `color` ran out of time. By the official rules the opponent wins, unless the
   * opponent has only a king left: then nobody can win and it is a draw.
   */
  timeout(color: Color): void {
    if (this.result()) return;
    const winner = other(color);
    const winnerHasMaterial = this.chess
      .board()
      .flat()
      .some((p) => p !== null && p.color === winner && p.type !== 'k');
    this.forcedResult = { reason: 'timeout', winner: winnerHasMaterial ? winner : null };
  }

  /** The result if the game is over, otherwise null. */
  result(): GameResult | null {
    if (this.forcedResult) return this.forcedResult;
    const c = this.chess;
    if (c.isCheckmate()) return { reason: 'checkmate', winner: other(this.turn) };
    if (c.isStalemate()) return { reason: 'stalemate', winner: null };
    if (c.isInsufficientMaterial()) return { reason: 'insufficient', winner: null };
    if (c.isThreefoldRepetition()) return { reason: 'threefold', winner: null };
    if (c.isDrawByFiftyMoves()) return { reason: 'fifty-move', winner: null };
    return null;
  }

  /** The game in PGN, the standard text format that other chess apps can open. */
  pgn(headers: Record<string, string> = {}): string {
    const copy = new Chess();
    copy.loadPgn(this.chess.pgn());
    for (const [k, v] of Object.entries(headers)) copy.setHeader(k, v);
    const r = this.result();
    copy.setHeader('Result', r ? (r.winner === 'w' ? '1-0' : r.winner === 'b' ? '0-1' : '1/2-1/2') : '*');
    return copy.pgn();
  }
}

const REASON_TEXT: Record<EndReason, string> = {
  checkmate: 'by checkmate',
  stalemate: 'by stalemate',
  threefold: 'by threefold repetition',
  'fifty-move': 'by the 50-move rule',
  insufficient: 'by insufficient material',
  resign: 'by resignation',
  agreement: 'by agreement',
  timeout: 'on time',
};

/** A short sentence for the result, e.g. "White wins by checkmate". */
export function describeResult(r: GameResult): string {
  const who = r.winner ? `${colorName(r.winner)} wins` : 'Draw';
  return `${who} ${REASON_TEXT[r.reason]}`;
}
