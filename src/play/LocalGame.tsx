import { useCallback, useEffect, useRef, useState } from 'react';
import { BoardStyleField, GameBoard } from '../board/GameBoard';
import { ChessClock, formatTime } from '../core/clock';
import { ChessGame, colorName, describeResult, other, type Color, type MoveInput } from '../core/game';
import { ConfirmDialog } from './ConfirmDialog';
import { GameReview } from './GameReview';
import { MoveList } from './MoveList';

const CLOCK_CHOICES = [
  { label: 'No clock', minutes: 0 },
  { label: '5 min', minutes: 5 },
  { label: '10 min', minutes: 10 },
  { label: '15 min', minutes: 15 },
];

interface Settings {
  minutes: number;
  autoFlip: boolean;
}

type Ask = 'undo' | 'draw' | 'resign' | 'leave' | null;

/** Option 1 of Direct Play: two people take turns on the same device. */
export function LocalGame({ onExit, onPractise }: { onExit: () => void; onPractise?: (lessonId: string) => void }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  if (!settings) return <LocalSetup onStart={setSettings} onBack={onExit} />;
  return <LocalBoard settings={settings} onNewGame={() => setSettings(null)} onExit={onExit} onPractise={onPractise} />;
}

function LocalSetup({ onStart, onBack }: { onStart: (s: Settings) => void; onBack: () => void }) {
  const [minutes, setMinutes] = useState(0);
  const [autoFlip, setAutoFlip] = useState(false);
  return (
    <section className="panel setup" aria-labelledby="setup-title">
      <h2 id="setup-title">Two Players</h2>
      <p className="muted">Play with a friend on this device. Take turns moving the pieces.</p>

      <fieldset>
        <legend>Clock</legend>
        <div className="chips">
          {CLOCK_CHOICES.map((c) => (
            <button
              key={c.minutes}
              type="button"
              className={`chip${minutes === c.minutes ? ' active' : ''}`}
              aria-pressed={minutes === c.minutes}
              onClick={() => setMinutes(c.minutes)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </fieldset>

      <BoardStyleField />

      <label className="toggle">
        <input type="checkbox" checked={autoFlip} onChange={(e) => setAutoFlip(e.target.checked)} />
        Turn the board after every move (good when you sit face to face)
      </label>

      <div className="row">
        <button type="button" className="btn" onClick={onBack}>
          Back
        </button>
        <button type="button" className="btn primary" onClick={() => onStart({ minutes, autoFlip })}>
          Start game
        </button>
      </div>
    </section>
  );
}

function LocalBoard({ settings, onNewGame, onExit, onPractise }: { settings: Settings; onNewGame: () => void; onExit: () => void; onPractise?: (lessonId: string) => void }) {
  const gameRef = useRef(new ChessGame());
  const clockRef = useRef(settings.minutes ? new ChessClock(settings.minutes * 60_000) : null);
  // Clock times before each move, so a take-back can give the time back too.
  const timesBefore = useRef<Record<Color, number>[]>([]);
  const [, setVersion] = useState(0);
  const rerender = useCallback(() => setVersion((v) => v + 1), []);
  const [manualOrientation, setManualOrientation] = useState<Color>('w');
  const [ask, setAsk] = useState<Ask>(null);
  const [paused, setPaused] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  const game = gameRef.current;
  const clock = clockRef.current;
  const result = game.result();
  const orientation = settings.autoFlip && !result ? game.turn : manualOrientation;

  // Redraw the clocks 10 times a second and end the game when a flag falls.
  useEffect(() => {
    if (!clock || result) return;
    const id = window.setInterval(() => {
      const flagged = clock.flagged();
      if (flagged) {
        clock.stop();
        game.timeout(flagged);
      }
      rerender();
    }, 100);
    return () => window.clearInterval(id);
  }, [clock, game, result, rerender]);

  const handleMove = (m: MoveInput) => {
    const before = clock?.snapshot();
    if (!game.move(m)) return;
    if (before) timesBefore.current.push(before);
    if (clock) {
      if (game.result()) clock.stop();
      else clock.start(game.turn);
    }
    rerender();
  };

  const doUndo = () => {
    if (!game.undo()) return;
    const times = timesBefore.current.pop();
    if (clock && times) {
      clock.setTimes(times);
      // The clock only starts after White's first move.
      if (game.history.length === 0) clock.stop();
      else if (!paused) clock.start(game.turn);
    }
    rerender();
  };

  const pause = () => {
    clock?.stop();
    setPaused(true);
  };
  const resume = () => {
    setPaused(false);
    if (clock && game.history.length > 0 && !game.result()) clock.start(game.turn);
  };

  const downloadPgn = () => {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '.');
    const pgn = game.pgn({ Event: 'Chess 1.0 — Two Players', Date: today, White: 'White', Black: 'Black' });
    const url = URL.createObjectURL(new Blob([pgn], { type: 'application/x-chess-pgn' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `chess-1.0-game-${today}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (reviewing) return <GameReview history={game.history} userColor={null} onBack={() => setReviewing(false)} onPractise={onPractise} />;

  const turn = game.turn;
  const last = game.lastMove;
  const status = result
    ? describeResult(result)
    : `${colorName(turn)} to move${game.inCheck() ? ' — Check!' : ''}`;

  const clockFor = (c: Color) =>
    clock && (
      <div className={`clock${clock.active === c ? ' running' : ''}${clock.timeLeft(c) < 20_000 ? ' low' : ''}`} data-clock={c}>
        <span className="clock-name">{colorName(c)}</span>
        <span className="clock-time">{formatTime(clock.timeLeft(c))}</span>
      </div>
    );

  const dialog = (() => {
    switch (ask) {
      case 'undo':
        return (
          <ConfirmDialog
            message={`${colorName(turn)}, do you agree to take back ${colorName(other(turn))}'s last move?`}
            yesLabel="Agree"
            noLabel="Refuse"
            onYes={() => {
              setAsk(null);
              doUndo();
            }}
            onNo={() => setAsk(null)}
          />
        );
      case 'draw':
        return (
          <ConfirmDialog
            message={`${colorName(other(turn))}, ${colorName(turn)} offers a draw. Do you accept?`}
            yesLabel="Accept draw"
            noLabel="Decline"
            onYes={() => {
              setAsk(null);
              clock?.stop();
              game.agreeDraw();
              rerender();
            }}
            onNo={() => setAsk(null)}
          />
        );
      case 'resign':
        return (
          <ConfirmDialog
            message={`${colorName(turn)}, do you really want to resign?`}
            yesLabel="Resign"
            noLabel="Keep playing"
            onYes={() => {
              setAsk(null);
              clock?.stop();
              game.resign(turn);
              rerender();
            }}
            onNo={() => setAsk(null)}
          />
        );
      case 'leave':
        return (
          <ConfirmDialog
            message="Leave this game? It will not be saved."
            yesLabel="Leave"
            noLabel="Stay"
            onYes={onExit}
            onNo={() => setAsk(null)}
          />
        );
      default:
        return null;
    }
  })();

  return (
    <section className="game-layout" aria-label="Two player game">
      <div className="board-column">
        {clockFor(other(orientation))}
        <GameBoard
          fen={game.fen}
          orientation={orientation}
          movableColor={result || paused ? null : turn}
          legalTargets={(sq) => game.legalTargets(sq)}
          needsPromotion={(f, t) => game.needsPromotion(f, t)}
          onMove={handleMove}
          lastMove={last ? { from: last.from, to: last.to } : null}
          checkSquare={game.checkedKingSquare()}
        />
        {clockFor(orientation)}
      </div>

      <aside className="side-panel">
        <p className={`status${result ? ' over' : ''}`} role="status" data-testid="status">
          {status}
        </p>
        {clock && game.history.length === 0 && !result && <p className="muted small">The clock starts after White's first move.</p>}

        <MoveList moves={game.history} />

        {!result ? (
          <div className="actions">
            <button type="button" className="btn" disabled={game.history.length === 0} onClick={() => setAsk('undo')}>
              Undo
            </button>
            <button type="button" className="btn" disabled={game.history.length < 2} onClick={() => setAsk('draw')}>
              Offer draw
            </button>
            <button type="button" className="btn" onClick={() => setAsk('resign')}>
              Resign
            </button>
            <button type="button" className="btn" onClick={pause}>
              Pause
            </button>
            {!settings.autoFlip && (
              <button type="button" className="btn" onClick={() => setManualOrientation(other(manualOrientation))}>
                Flip board
              </button>
            )}
            <button type="button" className="btn" onClick={() => setAsk('leave')}>
              Quit
            </button>
          </div>
        ) : (
          <div className="actions">
            <button type="button" className="btn primary" disabled={game.history.length === 0} onClick={() => setReviewing(true)}>
              Review game
            </button>
            <button type="button" className="btn" onClick={onNewGame}>
              New game
            </button>
            <button type="button" className="btn" onClick={downloadPgn}>
              Download PGN
            </button>
            <button type="button" className="btn" onClick={() => setManualOrientation(other(manualOrientation))}>
              Flip board
            </button>
            <button type="button" className="btn" onClick={onExit}>
              Main menu
            </button>
          </div>
        )}
      </aside>

      {paused && (
        <div className="modal-backdrop">
          <div className="modal" role="dialog" aria-label="Game paused">
            <h2>Game paused</h2>
            <p className="muted">The clock is stopped. Take a break!</p>
            {/* Phase 6: the ad manager may show a break ad here, within its limits. */}
            <div className="modal-actions">
              <button type="button" className="btn primary" onClick={resume}>
                Resume
              </button>
            </div>
          </div>
        </div>
      )}
      {dialog}
    </section>
  );
}
