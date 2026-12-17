import { useEffect, useMemo, useRef, useState } from 'react';
import type { BoardProps } from '../board/Board';
import { PromotionDialog } from '../board/PromotionDialog';
import type { PromotionPiece, Square } from '../core/game';
import { BattlefieldScene } from './BattlefieldScene';
import { placementFromFen } from './layout';

declare global {
  interface Window {
    /** Test hook: where a square appears on screen, so browser tests can tap the 3D board. */
    __chess3d?: { squareToScreen: (sq: Square) => { x: number; y: number }; busy: () => boolean };
  }
}

export interface Board3DProps extends BoardProps {
  high: boolean;
  /** Called if the 3D scene cannot start (no WebGL, out of memory…), so the game can fall back to 2D. */
  onFail: (error: unknown) => void;
  /** Lets the parent call "Reset view" / "Top view". */
  viewRef?: React.MutableRefObject<((view: 'angle' | 'top') => void) | null>;
}

/** The 3D battlefield board. Same props and behaviour as the flat Board: tap a piece, then tap a square. */
export default function Board3D(props: Board3DProps) {
  const { fen, orientation, movableColor, legalTargets, needsPromotion, onMove, lastMove, checkSquare, arrows = [], high, onFail, viewRef } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<BattlefieldScene | null>(null);
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null);

  // Forget the selection when the position changes.
  const [lastFen, setLastFen] = useState(fen);
  if (lastFen !== fen) {
    setLastFen(fen);
    setSelected(null);
    setPromotion(null);
  }
  if (selected && !movableColor) setSelected(null);

  const placement = useMemo(() => placementFromFen(fen), [fen]);
  const targets = selected && movableColor ? legalTargets(selected) : [];

  // The tap handler reads the latest props through a ref, because the scene is created only once.
  const tapRef = useRef<(sq: Square) => void>(() => {});
  tapRef.current = (sq: Square) => {
    if (promotion || !movableColor) return;
    const own = (s: Square) => placement.get(s)?.[0] === movableColor;
    if (selected && selected !== sq && legalTargets(selected).includes(sq)) {
      if (needsPromotion(selected, sq)) setPromotion({ from: selected, to: sq });
      else {
        setSelected(null);
        onMove({ from: selected, to: sq });
      }
      return;
    }
    if (own(sq)) setSelected(selected === sq ? null : sq);
    else setSelected(null);
  };

  // Create the scene once; remove it when the board goes away.
  useEffect(() => {
    let scene: BattlefieldScene;
    try {
      scene = new BattlefieldScene(containerRef.current!, high);
    } catch (e) {
      onFail(e);
      return;
    }
    sceneRef.current = scene;
    scene.onSquareTap = (sq) => tapRef.current(sq);
    window.__chess3d = { squareToScreen: (sq) => scene.squareToScreen(sq), busy: () => scene.busy };
    if (viewRef) viewRef.current = (v) => scene.resetView(v);
    setReady(true);
    return () => {
      if (viewRef) viewRef.current = null;
      delete window.__chess3d;
      sceneRef.current = null;
      scene.dispose();
    };
    // `high` changes remount the board (see GameBoard's key), so the scene never needs re-creating here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const firstOrientation = useRef(true);
  useEffect(() => {
    if (!ready) return;
    sceneRef.current?.setOrientation(orientation, !firstOrientation.current);
    firstOrientation.current = false;
  }, [ready, orientation]);

  useEffect(() => {
    if (ready) sceneRef.current?.setPosition(fen);
  }, [ready, fen]);

  const targetKey = targets.join(',');
  useEffect(() => {
    if (!ready) return;
    sceneRef.current?.setHighlights({
      selected,
      targets: targetKey ? targetKey.split(',').map((s) => ({ square: s as Square, capture: placement.has(s as Square) || false })) : [],
      lastMove: lastMove ?? null,
      check: checkSquare ?? null,
    });
  }, [ready, selected, targetKey, placement, lastMove, checkSquare]);

  const arrowKey = arrows.map((a) => `${a.from}${a.to}:${a.color}`).join(' ');
  useEffect(() => {
    if (ready) sceneRef.current?.setArrows(arrows);
    // The key captures the arrows' content; the array itself is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, arrowKey]);

  const choosePromotion = (piece: PromotionPiece | null) => {
    const p = promotion;
    setPromotion(null);
    setSelected(null);
    if (p && piece) onMove({ ...p, promotion: piece });
  };

  return (
    <div
      ref={containerRef}
      className="board3d"
      data-board="3d"
      data-ready={ready}
      data-fen={fen}
      data-selected={selected ?? ''}
      data-targets={targetKey}
      data-arrows={arrowKey}
      data-check={checkSquare ?? ''}
      aria-label="3D chess board. Tap a piece, then tap a square to move it. Drag to turn the view."
      role="application"
    >
      {!ready && <div className="board3d-loading">Preparing the battlefield…</div>}
      {promotion && <PromotionDialog color={movableColor!} onChoose={choosePromotion} />}
    </div>
  );
}
