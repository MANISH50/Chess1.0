import { Chess } from 'chess.js';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Square } from '../../src/core/game';
import { cameraHome, FILES, placementFromFen, planMotions, squareToWorld, worldToSquare } from '../../src/board3d/layout';
import { buildPiece, measureHeight, PIECE_HEIGHT, PROFILES } from '../../src/board3d/pieces';

const ALL: Square[] = FILES.flatMap((f) => [1, 2, 3, 4, 5, 6, 7, 8].map((r) => `${f}${r}` as Square));
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** Plays SAN moves from a FEN and returns the motions between the last two positions. */
function motionsFor(fen: string, ...moves: string[]) {
  const chess = new Chess(fen);
  for (const m of moves.slice(0, -1)) chess.move(m);
  const before = placementFromFen(chess.fen());
  chess.move(moves[moves.length - 1]);
  return planMotions(before, placementFromFen(chess.fen()));
}

describe('3D board layout', () => {
  it('maps every square to a point and back', () => {
    for (const sq of ALL) {
      const p = squareToWorld(sq);
      expect(worldToSquare(p.x, p.z)).toBe(sq);
      // Anywhere inside the square counts, not only the centre.
      expect(worldToSquare(p.x + 0.45, p.z - 0.45)).toBe(sq);
    }
  });

  it('puts White on the +z side and a1 at the left corner', () => {
    expect(squareToWorld('a1')).toEqual({ x: -3.5, z: 3.5 });
    expect(squareToWorld('h8')).toEqual({ x: 3.5, z: -3.5 });
    expect(squareToWorld('e1').z).toBeGreaterThan(squareToWorld('e8').z);
  });

  it('returns no square for points off the board', () => {
    expect(worldToSquare(-4.1, 0)).toBeNull();
    expect(worldToSquare(0, 4.2)).toBeNull();
    expect(worldToSquare(9, -9)).toBeNull();
  });

  it('places the camera behind each player', () => {
    expect(cameraHome('w', 'angle').z).toBeGreaterThan(0);
    expect(cameraHome('b', 'angle').z).toBeLessThan(0);
    expect(cameraHome('w', 'top').y).toBeGreaterThan(cameraHome('w', 'angle').y);
  });

  it('reads all 32 pieces of the start position', () => {
    const p = placementFromFen(START);
    expect(p.size).toBe(32);
    expect(p.get('e1')).toBe('wK');
    expect(p.get('d8')).toBe('bQ');
    expect(p.get('g8')).toBe('bN');
  });
});

describe('piece animations (planMotions)', () => {
  it('a quiet move slides one piece', () => {
    expect(motionsFor(START, 'e4')).toEqual([{ kind: 'move', code: 'wP', from: 'e2', to: 'e4' }]);
  });

  it('a capture slides the attacker and removes the victim', () => {
    const m = motionsFor(START, 'e4', 'd5', 'exd5');
    expect(m).toContainEqual({ kind: 'move', code: 'wP', from: 'e4', to: 'd5' });
    expect(m).toContainEqual({ kind: 'capture', code: 'bP', from: 'd5' });
    expect(m).toHaveLength(2);
  });

  it('castling slides both the king and the rook', () => {
    const m = motionsFor(START, 'e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'O-O');
    expect(m).toContainEqual({ kind: 'move', code: 'wK', from: 'e1', to: 'g1' });
    expect(m).toContainEqual({ kind: 'move', code: 'wR', from: 'h1', to: 'f1' });
    expect(m).toHaveLength(2);
  });

  it('en passant removes the pawn that is not on the target square', () => {
    const m = motionsFor(START, 'e4', 'a6', 'e5', 'd5', 'exd6');
    expect(m).toContainEqual({ kind: 'move', code: 'wP', from: 'e5', to: 'd6' });
    expect(m).toContainEqual({ kind: 'capture', code: 'bP', from: 'd5' });
  });

  it('a promotion removes the pawn and raises the new piece', () => {
    const m = motionsFor('8/4P1k1/8/8/8/8/8/4K3 w - - 0 1', 'e8=Q');
    expect(m).toContainEqual({ kind: 'appear', code: 'wQ', to: 'e8' });
    expect(m).toContainEqual({ kind: 'capture', code: 'wP', from: 'e7' });
  });

  it('a promotion with capture removes both the pawn and the captured piece', () => {
    const m = motionsFor('3r2k1/4P3/8/8/8/8/8/4K3 w - - 0 1', 'exd8=Q+');
    expect(m).toHaveLength(3);
    expect(m.filter((x) => x.kind === 'capture').map((x) => x.code).sort()).toEqual(['bR', 'wP']);
  });

  it('a knight move matches the knight, not another piece', () => {
    expect(motionsFor(START, 'Nf3')).toEqual([{ kind: 'move', code: 'wN', from: 'g1', to: 'f3' }]);
  });

  it('nothing changes, nothing moves', () => {
    expect(planMotions(placementFromFen(START), placementFromFen(START))).toEqual([]);
  });
});

describe('3D pieces', () => {
  const materials = { w: new THREE.MeshStandardMaterial(), b: new THREE.MeshStandardMaterial() };

  it('every profile starts on the axis and has no negative radius', () => {
    for (const [type, profile] of Object.entries(PROFILES)) {
      expect(profile[0], type).toEqual([0, 0]);
      for (const [r] of profile) expect(r, type).toBeGreaterThanOrEqual(0);
    }
  });

  it('builds every piece at the height the scene expects, and the king is tallest', () => {
    for (const type of ['p', 'n', 'b', 'r', 'q', 'k'] as const) {
      const h = measureHeight(buildPiece(type, 'w', materials));
      expect(h, type).toBeCloseTo(PIECE_HEIGHT[type], 1);
    }
    expect(PIECE_HEIGHT.p).toBeLessThan(PIECE_HEIGHT.r);
    expect(PIECE_HEIGHT.r).toBeLessThan(PIECE_HEIGHT.q);
    expect(PIECE_HEIGHT.q).toBeLessThan(PIECE_HEIGHT.k);
  });

  it('knights face the other side of the board', () => {
    const noseZ = (color: 'w' | 'b') => {
      const knight = buildPiece('n', color, materials);
      knight.updateMatrixWorld(true);
      // The nose is the far end of the head in its facing direction: +x before turning.
      const head = knight.children[1];
      return new THREE.Vector3(0.36, 0.56, 0).applyMatrix4(head.matrixWorld).z;
    };
    expect(noseZ('w')).toBeLessThan(-0.3); // White looks toward Black (-z)
    expect(noseZ('b')).toBeGreaterThan(0.3);
  });
});
