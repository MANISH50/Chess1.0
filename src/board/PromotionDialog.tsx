import type { Color, PromotionPiece } from '../core/game';
import { PIECE_SVG, type PieceCode } from './pieces';

const CHOICES: { piece: PromotionPiece; name: string }[] = [
  { piece: 'q', name: 'Queen' },
  { piece: 'r', name: 'Rook' },
  { piece: 'b', name: 'Bishop' },
  { piece: 'n', name: 'Knight' },
];

/** Asks which piece a pawn becomes when it reaches the last rank. */
export function PromotionDialog({ color, onChoose }: { color: Color; onChoose: (p: PromotionPiece | null) => void }) {
  return (
    <div className="promotion-backdrop" onClick={() => onChoose(null)}>
      <div className="promotion" role="dialog" aria-label="Choose a piece for promotion" onClick={(e) => e.stopPropagation()}>
        <p>Your pawn reached the end! Choose a piece:</p>
        <div className="promotion-choices">
          {CHOICES.map(({ piece, name }) => (
            <button
              key={piece}
              type="button"
              aria-label={name}
              title={name}
              onClick={() => onChoose(piece)}
              dangerouslySetInnerHTML={{ __html: PIECE_SVG[`${color}${piece.toUpperCase()}` as PieceCode] }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
