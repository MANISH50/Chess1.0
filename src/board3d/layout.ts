import type { Color, Square } from '../core/game';

/**
 * Pure maths for the 3D board, kept apart from three.js so it can be unit-tested.
 *
 * The board lies flat on the ground (the x–z plane), centred on the origin, one unit per square.
 * a1 is at x = -3.5, z = +3.5: White sits on the +z side, Black on the -z side.
 */

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

export function squareToWorld(sq: Square): { x: number; z: number } {
  const file = FILES.indexOf(sq[0] as (typeof FILES)[number]);
  const rank = Number(sq[1]) - 1;
  return { x: file - 3.5, z: 3.5 - rank };
}

/** The square under a point on the board, or null when the point is off the board. */
export function worldToSquare(x: number, z: number): Square | null {
  const file = Math.floor(x + 4);
  const rank = Math.floor(4 - z);
  if (file < 0 || file > 7 || rank < 0 || rank > 7) return null;
  return `${FILES[file]}${rank + 1}` as Square;
}

/** Where the camera rests for each player: behind their own pieces, looking down at the board. */
export function cameraHome(side: Color, view: 'angle' | 'top'): { x: number; y: number; z: number } {
  const z = view === 'top' ? 0.01 : 13.4;
  const y = view === 'top' ? 16 : 9.5;
  return { x: 0, y, z: side === 'w' ? z : -z };
}

/** A piece on the board, as a code like "wK" and the square it stands on. */
export type Placement = Map<Square, string>;

export interface PieceMotion {
  /** "move": slide from one square to another. "capture": sink away. "appear": rise up (a promoted piece, a new game). */
  kind: 'move' | 'capture' | 'appear';
  code: string;
  from?: Square;
  to?: Square;
}

/** Reads the piece placement from the first field of a FEN. */
export function placementFromFen(fen: string): Placement {
  const map: Placement = new Map();
  const rows = fen.split(' ')[0].split('/');
  rows.forEach((row, i) => {
    let file = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) {
        file += Number(ch);
        continue;
      }
      const color = ch === ch.toUpperCase() ? 'w' : 'b';
      map.set(`${FILES[file]}${8 - i}` as Square, color + ch.toUpperCase());
      file++;
    }
  });
  return map;
}

const distance = (a: Square, b: Square) => {
  const pa = squareToWorld(a);
  const pb = squareToWorld(b);
  return Math.hypot(pa.x - pb.x, pa.z - pb.z);
};

/**
 * Works out what happened between two positions, so each piece can be animated:
 * which pieces slid where, which were captured, and which appeared.
 * A piece that left a square is matched to the nearest square that a piece of the same kind arrived on.
 */
export function planMotions(before: Placement, after: Placement): PieceMotion[] {
  const left: Square[] = [];
  const arrived: Square[] = [];
  for (const [sq, code] of before) if (after.get(sq) !== code) left.push(sq);
  for (const [sq, code] of after) if (before.get(sq) !== code) arrived.push(sq);

  const motions: PieceMotion[] = [];
  const unmatched = new Set(left);
  for (const to of arrived) {
    const code = after.get(to)!;
    let best: Square | null = null;
    for (const from of unmatched) {
      if (before.get(from) !== code) continue;
      if (!best || distance(from, to) < distance(best, to)) best = from;
    }
    if (best) {
      unmatched.delete(best);
      motions.push({ kind: 'move', code, from: best, to });
    } else {
      motions.push({ kind: 'appear', code, to });
    }
  }
  // Whatever left its square without arriving anywhere was captured (or was a pawn that promoted).
  // A piece taken on its own square counts here too: its square is in `left`, because the code there changed.
  for (const from of unmatched) motions.push({ kind: 'capture', code: before.get(from)!, from });
  return motions;
}
