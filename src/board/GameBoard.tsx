import { lazy, Suspense, useRef, useState } from 'react';
import { settingsStore, useSettings, webglAvailable } from '../settings/settingsStore';
import { Board, type BoardProps } from './Board';

// three.js is large: load the 3D board only when a game asks for it, so Home and lessons stay fast.
const Board3D = lazy(() => import('../board3d/Board3D'));

/**
 * The board used in games: the 3D battlefield, or the flat classic board, as the player chose.
 * Falls back to the flat board when this device cannot draw 3D.
 */
export function GameBoard(props: BoardProps) {
  const settings = useSettings();
  const [canDraw3d] = useState(webglAvailable);
  const [failed, setFailed] = useState(false);
  const view = useRef<((v: 'angle' | 'top') => void) | null>(null);
  const use3d = settings.boardStyle === '3d' && canDraw3d && !failed;

  return (
    <div className="game-board">
      {use3d ? (
        <Suspense fallback={<div className="board3d board3d-loading">Preparing the battlefield…</div>}>
          <Board3D key={settings.effects} {...props} high={settings.effects === 'high'} onFail={() => setFailed(true)} viewRef={view} />
        </Suspense>
      ) : (
        <Board {...props} />
      )}

      <div className="board-tools" role="toolbar" aria-label="Board view">
        <div className="segmented" role="group" aria-label="Board style">
          <button
            type="button"
            aria-pressed={use3d}
            disabled={!canDraw3d || failed}
            onClick={() => settingsStore.set({ boardStyle: '3d' })}
            title={!canDraw3d || failed ? 'This device cannot show the 3D board' : undefined}
          >
            Battlefield 3D
          </button>
          <button type="button" aria-pressed={!use3d} onClick={() => settingsStore.set({ boardStyle: '2d' })}>
            Classic 2D
          </button>
        </div>
        {use3d && (
          <>
            <button type="button" className="btn small-btn" onClick={() => view.current?.('angle')}>
              Reset view
            </button>
            <button type="button" className="btn small-btn" onClick={() => view.current?.('top')}>
              Top view
            </button>
            <button
              type="button"
              className="btn small-btn"
              aria-pressed={settings.effects === 'high'}
              onClick={() => settingsStore.set({ effects: settings.effects === 'high' ? 'low' : 'high' })}
              title="Fog, ash, embers and shadows. Turn off on slow phones."
            >
              Effects: {settings.effects === 'high' ? 'High' : 'Low'}
            </button>
          </>
        )}
      </div>
      {(!canDraw3d || failed) && settings.boardStyle === '3d' && (
        <p className="muted small" role="note">
          This device cannot show the 3D battlefield, so the classic board is used.
        </p>
      )}
    </div>
  );
}

/** The "Board" choice on the game setup screens. */
export function BoardStyleField() {
  const settings = useSettings();
  const [canDraw3d] = useState(webglAvailable);
  const options = [
    ['3d', 'Battlefield 3D'],
    ['2d', 'Classic 2D'],
  ] as const;
  return (
    <fieldset>
      <legend>Board</legend>
      <div className="chips">
        {options.map(([value, label]) => {
          const active = value === '3d' ? settings.boardStyle === '3d' && canDraw3d : settings.boardStyle === '2d' || !canDraw3d;
          return (
            <button
              key={value}
              type="button"
              className={`chip${active ? ' active' : ''}`}
              aria-pressed={active}
              disabled={value === '3d' && !canDraw3d}
              onClick={() => settingsStore.set({ boardStyle: value })}
            >
              {label}
            </button>
          );
        })}
      </div>
      {!canDraw3d && <p className="muted small">This device cannot show the 3D battlefield.</p>}
    </fieldset>
  );
}
