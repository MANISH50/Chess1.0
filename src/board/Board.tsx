import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Chess } from 'chess.js';
import type { Color, MoveInput, PromotionPiece, Square } from '../core/game';
import { PIECE_SVG, type PieceCode } from './pieces';
import { PromotionDialog } from './PromotionDialog';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const SIZE = 100; // one square in SVG units; the board is 800 x 800

export interface BoardProps {
  fen: string;
  orientation: Color;
  /** Which side the user may move now; null locks the board. */
  movableColor: Color | null;
  legalTargets: (from: Square) => Square[];
  needsPromotion: (from: Square, to: Square) => boolean;
  onMove: (move: MoveInput) => void;
  lastMove?: { from: Square; to: Square } | null;
  checkSquare?: Square | null;
  /** Arrows drawn on the board: hints (green), threats (red), plans (blue). */
  arrows?: Arrow[];
  /** Coloured squares and stars, used by lessons. */
  marks?: BoardMark[];
  /** Called when a square is clicked while no piece can be moved (lessons: "click e4"). */
  onSquareClick?: (square: Square) => void;
}

export interface BoardMark {
  square: Square;
  kind: 'star' | 'good' | 'bad' | 'focus';
}

export interface Arrow {
  from: Square;
  to: Square;
  color: 'green' | 'red' | 'blue';
}

/** Inner markup of a piece SVG, so it can be placed inside the board's own <svg>. */
const PIECE_INNER = Object.fromEntries(
  Object.entries(PIECE_SVG).map(([k, v]) => [k, v.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')]),
) as Record<PieceCode, string>;

function squareXY(sq: Square, orientation: Color) {
  const file = FILES.indexOf(sq[0]);
  const rank = Number(sq[1]) - 1;
  const col = orientation === 'w' ? file : 7 - file;
  const row = orientation === 'w' ? 7 - rank : rank;
  return { x: col * SIZE, y: row * SIZE };
}

function xyToSquare(x: number, y: number, orientation: Color): Square | null {
  const col = Math.floor(x / SIZE);
  const row = Math.floor(y / SIZE);
  if (col < 0 || col > 7 || row < 0 || row > 7) return null;
  const file = orientation === 'w' ? col : 7 - col;
  const rank = orientation === 'w' ? 7 - row : row;
  return `${FILES[file]}${rank + 1}` as Square;
}

export function Board(props: BoardProps) {
  const { fen, orientation, movableColor, legalTargets, needsPromotion, onMove, lastMove, checkSquare, arrows = [], marks = [], onSquareClick } =
    props;
  const svgRef = useRef<SVGSVGElement>(null);
  const [selected, setSelected] = useState<Square | null>(null);
  const [drag, setDrag] = useState<{ from: Square; x: number; y: number; moved: boolean } | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null);
  // Remembers the selection from before a pointer press, so a second tap on the same piece unselects it.
  const selectedAtPress = useRef<Square | null>(null);

  // skipValidation: lessons show positions without kings, e.g. a lone rook.
  const board = useMemo(() => new Chess(fen, { skipValidation: true }).board(), [fen]);
  const pieces = useMemo(() => {
    const list: { square: Square; code: PieceCode }[] = [];
    for (const row of board) for (const p of row) if (p) list.push({ square: p.square, code: `${p.color}${p.type.toUpperCase()}` as PieceCode });
    return list;
  }, [board]);
  const pieceOn = (sq: Square) => pieces.find((p) => p.square === sq);

  // Forget the selection when the position changes (a move was played or taken back).
  const [lastFen, setLastFen] = useState(fen);
  if (lastFen !== fen) {
    setLastFen(fen);
    setSelected(null);
    setPromotion(null);
  }

  const targets = selected && movableColor ? legalTargets(selected) : [];

  const toSvgPoint = (e: ReactPointerEvent) => {
    const rect = svgRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * 8 * SIZE, y: ((e.clientY - rect.top) / rect.height) * 8 * SIZE };
  };

  const ownPiece = (sq: Square) => {
    const p = pieceOn(sq);
    return !!p && !!movableColor && p.code[0] === movableColor;
  };

  const tryMove = (from: Square, to: Square) => {
    if (!legalTargets(from).includes(to)) return false;
    if (needsPromotion(from, to)) {
      setPromotion({ from, to });
    } else {
      setSelected(null);
      onMove({ from, to });
    }
    return true;
  };

  const handleDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (promotion) return;
    const pt = toSvgPoint(e);
    const sq = xyToSquare(pt.x, pt.y, orientation);
    if (!sq) return;
    if (!movableColor) {
      onSquareClick?.(sq);
      return;
    }
    if (selected && selected !== sq && tryMove(selected, sq)) return;
    if (ownPiece(sq)) {
      selectedAtPress.current = selected;
      setSelected(sq);
      setDrag({ from: sq, x: pt.x, y: pt.y, moved: false });
      svgRef.current?.setPointerCapture?.(e.pointerId);
    } else {
      setSelected(null);
    }
  };

  const handleMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!drag) return;
    const pt = toSvgPoint(e);
    const moved = drag.moved || Math.hypot(pt.x - drag.x, pt.y - drag.y) > 8;
    setDrag({ ...drag, x: pt.x, y: pt.y, moved });
  };

  const handleUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!drag) return;
    const pt = toSvgPoint(e);
    const sq = xyToSquare(pt.x, pt.y, orientation);
    setDrag(null);
    if (drag.moved) {
      if (sq && sq !== drag.from) tryMove(drag.from, sq);
    } else if (selectedAtPress.current === drag.from) {
      setSelected(null); // tapped the selected piece again
    }
  };

  const choosePromotion = (piece: PromotionPiece | null) => {
    const p = promotion;
    setPromotion(null);
    setSelected(null);
    if (p && piece) onMove({ ...p, promotion: piece });
  };

  const squares = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const sq = xyToSquare(col * SIZE, row * SIZE, orientation)!;
      const light = (FILES.indexOf(sq[0]) + Number(sq[1])) % 2 === 1;
      const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
      squares.push(
        <g key={sq}>
          <rect
            x={col * SIZE}
            y={row * SIZE}
            width={SIZE}
            height={SIZE}
            className={`sq ${light ? 'light' : 'dark'}`}
            data-square={sq}
          />
          {isLast && <rect x={col * SIZE} y={row * SIZE} width={SIZE} height={SIZE} className="hl-last" />}
          {selected === sq && <rect x={col * SIZE} y={row * SIZE} width={SIZE} height={SIZE} className="hl-selected" />}
          {checkSquare === sq && <rect x={col * SIZE} y={row * SIZE} width={SIZE} height={SIZE} fill="url(#check-glow)" />}
          {marks
            .filter((m) => m.square === sq && m.kind !== 'star')
            .map((m) => (
              <rect key={m.kind} x={col * SIZE} y={row * SIZE} width={SIZE} height={SIZE} className={`mark-${m.kind}`} data-mark={m.kind} />
            ))}
          {col === 0 && (
            <text x={6} y={row * SIZE + 22} className={`coord ${light ? 'on-light' : 'on-dark'}`}>
              {sq[1]}
            </text>
          )}
          {row === 7 && (
            <text x={col * SIZE + SIZE - 18} y={8 * SIZE - 8} className={`coord ${light ? 'on-light' : 'on-dark'}`}>
              {sq[0]}
            </text>
          )}
        </g>,
      );
    }
  }

  return (
    <div className="board-wrap">
      <svg
        ref={svgRef}
        className="board"
        viewBox={`0 0 ${8 * SIZE} ${8 * SIZE}`}
        role="img"
        aria-label="Chess board"
        data-fen={fen}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={() => setDrag(null)}
      >
        <defs>
          {(['green', 'red', 'blue'] as const).map((c) => (
            <marker key={c} id={`arrowhead-${c}`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" className={`arrow-${c}`} />
            </marker>
          ))}
          <radialGradient id="check-glow">
            <stop offset="0%" stopColor="#ff2a2a" stopOpacity="0.9" />
            <stop offset="60%" stopColor="#e00000" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#a00000" stopOpacity="0" />
          </radialGradient>
        </defs>
        {squares}
        {pieces.map(({ square, code }) => {
          if (drag?.moved && drag.from === square) return null; // drawn on top, below
          const { x, y } = squareXY(square, orientation);
          return (
            <svg
              key={square}
              x={x}
              y={y}
              width={SIZE}
              height={SIZE}
              viewBox="0 0 45 45"
              className="piece"
              data-piece={code}
              data-on={square}
              dangerouslySetInnerHTML={{ __html: PIECE_INNER[code] }}
            />
          );
        })}
        {marks
          .filter((m) => m.kind === 'star')
          .map((m) => {
            const { x, y } = squareXY(m.square, orientation);
            return (
              <text key={`star-${m.square}`} x={x + SIZE / 2} y={y + SIZE / 2 + 22} className="star" data-star={m.square}>
                ★
              </text>
            );
          })}
        {arrows.map((a, i) => {
          const f = squareXY(a.from, orientation);
          const t = squareXY(a.to, orientation);
          const [x1, y1, x2, y2] = [f.x + SIZE / 2, f.y + SIZE / 2, t.x + SIZE / 2, t.y + SIZE / 2];
          const len = Math.hypot(x2 - x1, y2 - y1) || 1;
          const shorten = 28; // stop before the centre so the head sits on the square
          return (
            <line
              key={`${a.from}${a.to}${i}`}
              x1={x1}
              y1={y1}
              x2={x2 - ((x2 - x1) / len) * shorten}
              y2={y2 - ((y2 - y1) / len) * shorten}
              className={`arrow arrow-${a.color}`}
              markerEnd={`url(#arrowhead-${a.color})`}
              data-arrow={`${a.from}${a.to}`}
              data-arrow-color={a.color}
            />
          );
        })}
        {targets.map((t) => {
          const { x, y } = squareXY(t, orientation);
          return pieceOn(t) ? (
            <circle key={t} cx={x + SIZE / 2} cy={y + SIZE / 2} r={SIZE / 2 - 5} className="hint-capture" />
          ) : (
            <circle key={t} cx={x + SIZE / 2} cy={y + SIZE / 2} r={SIZE / 7} className="hint-move" data-target={t} />
          );
        })}
        {/* Draw the dragged piece last so it floats above everything. */}
        {drag?.moved && (() => {
          const p = pieceOn(drag.from);
          return p ? (
            <svg
              x={drag.x - SIZE / 2}
              y={drag.y - SIZE / 2}
              width={SIZE}
              height={SIZE}
              viewBox="0 0 45 45"
              className="piece dragging"
              dangerouslySetInnerHTML={{ __html: PIECE_INNER[p.code] }}
            />
          ) : null;
        })()}
      </svg>
      {promotion && movableColor && <PromotionDialog color={movableColor} onChoose={choosePromotion} />}
    </div>
  );
}
