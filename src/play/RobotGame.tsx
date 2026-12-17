import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type Arrow } from '../board/Board';
import { BoardStyleField, GameBoard } from '../board/GameBoard';
import { ChessGame, describeResult, type Color, type MoveInput } from '../core/game';
import { getEngine, type Analysis, type Engine } from '../engine/engine';
import { analysePosition, rateMove } from '../engine/evaluate';
import { chooseRobotMove, LEVELS, type RobotLevel } from '../engine/levels';
import { explainMove, findThreats, formatLine, parseUci, pvToSan } from '../guide/guide';
import { ConfirmDialog } from './ConfirmDialog';
import { GameReview } from './GameReview';
import { GuidePanel, type Feedback } from './GuidePanel';
import { MoveList } from './MoveList';
import { progressStore } from '../progress/progressStore';

/** How deep the Guide looks. Deep enough for good advice, quick enough to feel instant. */
const GUIDE_DEPTH = 12;
/** The robot waits at least this long, so its moves do not appear instantly. */
const ROBOT_MIN_THINK_MS = 500;

type ColorChoice = Color | 'random';

interface Settings {
  level: RobotLevel;
  color: Color;
  guide: boolean;
}

/** Option 2 of Direct Play: the user against the robot (Stockfish), with an optional Guide. */
export interface RobotPreset {
  /** Index into LEVELS. */
  level: number;
  guide: boolean;
  /** A short note shown on the setup screen, e.g. for the graduation game. */
  note?: string;
}

export function RobotGame({ onExit, preset, onPractise }: {
  onExit: () => void;
  preset?: RobotPreset;
  onPractise?: (lessonId: string) => void;
}) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [round, setRound] = useState(0);
  // Remember the last choices so "Change settings" starts from them.
  const last = useRef({ level: preset?.level ?? 0, color: 'w' as ColorChoice, guide: preset?.guide ?? false });

  if (!settings) {
    return (
      <RobotSetup
        initial={last.current}
        note={preset?.note}
        onBack={onExit}
        onStart={(levelIndex, color, guide) => {
          last.current = { level: levelIndex, color, guide };
          const c: Color = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color;
          setSettings({ level: LEVELS[levelIndex], color: c, guide });
        }}
      />
    );
  }
  return (
    <RobotBoard
      key={round}
      settings={settings}
      onRematch={() => setRound((r) => r + 1)}
      onChangeSettings={() => setSettings(null)}
      onExit={onExit}
      onPractise={onPractise}
    />
  );
}

function RobotSetup({
  initial,
  onStart,
  onBack,
  note,
}: {
  note?: string;
  initial: { level: number; color: ColorChoice; guide: boolean };
  onStart: (level: number, color: ColorChoice, guide: boolean) => void;
  onBack: () => void;
}) {
  const [level, setLevel] = useState(initial.level);
  const [color, setColor] = useState<ColorChoice>(initial.color);
  const [guide, setGuide] = useState(initial.guide);
  return (
    <section className="panel setup wide" aria-labelledby="robot-title">
      <h2 id="robot-title">Play vs Robot</h2>
      {note && <p className="note" data-testid="robot-note">{note}</p>}

      <fieldset>
        <legend>Robot level</legend>
        <div className="levels">
          {LEVELS.map((l, i) => (
            <button
              key={l.name}
              type="button"
              className={`level${level === i ? ' active' : ''}`}
              aria-pressed={level === i}
              onClick={() => setLevel(i)}
            >
              <span className="level-no">{l.level}</span>
              <span className="level-name">{l.name}</span>
            </button>
          ))}
        </div>
        <p className="muted small" data-testid="level-description">
          Level {LEVELS[level].level} · {LEVELS[level].name}: {LEVELS[level].description}
        </p>
      </fieldset>

      <fieldset>
        <legend>Play as</legend>
        <div className="chips">
          {(
            [
              ['w', 'White'],
              ['b', 'Black'],
              ['random', 'Random'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`chip${color === value ? ' active' : ''}`}
              aria-pressed={color === value}
              onClick={() => setColor(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <BoardStyleField />

      <label className="toggle">
        <input type="checkbox" checked={guide} onChange={(e) => setGuide(e.target.checked)} />
        <span>
          <b>Guide mode</b> — hints, danger warnings and feedback on every move. You can switch it on or off during the game.
        </span>
      </label>

      <div className="row">
        <button type="button" className="btn" onClick={onBack}>
          Back
        </button>
        <button type="button" className="btn primary" onClick={() => onStart(level, color, guide)}>
          Start game
        </button>
      </div>
    </section>
  );
}

function RobotBoard({
  settings,
  onRematch,
  onChangeSettings,
  onExit,
  onPractise,
}: {
  settings: Settings;
  onRematch: () => void;
  onChangeSettings: () => void;
  onExit: () => void;
  onPractise?: (lessonId: string) => void;
}) {
  const { level, color: me } = settings;
  const gameRef = useRef(new ChessGame());
  // Bumped on every take-back, so answers that arrive late from the engine are ignored.
  const generation = useRef(0);
  const analyses = useRef(new Map<string, Promise<Analysis>>());
  const [, setVersion] = useState(0);
  const rerender = useCallback(() => setVersion((v) => v + 1), []);

  const [engineError, setEngineError] = useState<string | null>(null);
  const engine = useMemo<Engine | null>(() => {
    try {
      return getEngine();
    } catch {
      return null;
    }
  }, []);

  const [guideOn, setGuideOn] = useState(settings.guide);
  const [thinking, setThinking] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [hint, setHint] = useState<{ san: string; reason: string; uci: string } | null>(null);
  const [plan, setPlan] = useState<{ text: string; arrows: Arrow[] } | null>(null);
  const [guideBusy, setGuideBusy] = useState(false);
  const [ask, setAsk] = useState<'resign' | 'leave' | null>(null);
  const [reviewing, setReviewing] = useState(false);

  const game = gameRef.current;
  const fen = game.fen;
  const result = game.result();
  const over = result !== null;
  const myTurn = !over && game.turn === me;

  // A win counts for the Academy graduation only if the Guide was never switched on in this game.
  const guideUsed = useRef(settings.guide);
  if (guideOn) guideUsed.current = true;
  const recorded = useRef(false);
  useEffect(() => {
    if (!result || recorded.current) return;
    recorded.current = true;
    if (result.winner === me) progressStore.recordRobotWin(level.level, guideUsed.current);
  }, [result, me, level]);

  const analyse = useCallback(
    (position: string) => {
      if (!engine) return Promise.reject(new Error('No engine'));
      let p = analyses.current.get(position);
      if (!p) {
        p = analysePosition(engine, position, GUIDE_DEPTH);
        analyses.current.set(position, p);
      }
      return p;
    },
    [engine],
  );

  const failed = useCallback(() => setEngineError('The robot could not start. Please reload the page and try again.'), []);

  // The robot's turn: think, wait a moment, then move.
  useEffect(() => {
    if (!engine || over || game.turn === me) return;
    const gen = generation.current;
    const started = performance.now();
    setThinking(true);
    chooseRobotMove(engine, fen, level)
      .then(async (uci) => {
        const wait = ROBOT_MIN_THINK_MS - (performance.now() - started);
        if (wait > 0) await new Promise((r) => setTimeout(r, wait));
        // Ignore the answer if the position changed meanwhile (take-back, or a second copy of this effect).
        if (generation.current !== gen || game.fen !== fen || !uci) return;
        game.move(parseUci(uci));
        setThinking(false);
        rerender();
      })
      .catch(failed);
  }, [engine, fen, over, me, level, game, rerender, failed]);

  // With the Guide on, start analysing the user's position at once, so the hint is ready.
  useEffect(() => {
    if (guideOn && myTurn) analyse(fen).catch(failed);
  }, [guideOn, myTurn, fen, analyse, failed]);

  const threats = useMemo(() => (guideOn && myTurn ? findThreats(fen, me) : []), [guideOn, myTurn, fen, me]);

  const handleMove = (m: MoveInput) => {
    const before = game.fen;
    const move = game.move(m);
    if (!move) return;
    setHint(null);
    setPlan(null);
    setFeedback(null);
    rerender();
    if (!guideOn) return;
    const gen = generation.current;
    const played = move.from + move.to + (move.promotion ?? '');
    Promise.all([analyse(before), analyse(move.after)])
      .then(([b, a]) => {
        if (generation.current !== gen) return;
        const rating = rateMove(played, b.bestMove, b.score, a.score);
        const fb: Feedback = { san: move.san, rating };
        if (b.bestMove && (rating === 'inaccuracy' || rating === 'mistake' || rating === 'blunder')) {
          fb.betterSan = pvToSan(before, [b.bestMove], 1)[0];
          fb.betterReason = explainMove(before, b.bestMove, b.score);
        }
        setFeedback(fb);
      })
      .catch(failed);
  };

  const showHint = () => {
    const at = fen;
    setGuideBusy(true);
    analyse(at)
      .then((a) => {
        setGuideBusy(false);
        if (game.fen !== at || !a.bestMove) return;
        setHint({ uci: a.bestMove, san: pvToSan(at, [a.bestMove], 1)[0], reason: explainMove(at, a.bestMove, a.score) });
      })
      .catch(failed);
  };

  const showPlan = () => {
    const at = fen;
    setGuideBusy(true);
    analyse(at)
      .then((a) => {
        setGuideBusy(false);
        if (game.fen !== at) return;
        const pv = a.lines[0]?.pv ?? (a.bestMove ? [a.bestMove] : []);
        const sans = pvToSan(at, pv, 5);
        // Blue arrows for my next two moves in the line (every second move, starting now).
        const arrows: Arrow[] = pv
          .slice(0, sans.length)
          .filter((_, i) => i % 2 === 0)
          .slice(0, 2)
          .map((uci) => ({ ...parseUci(uci), color: 'blue' as const }));
        setPlan({ text: formatLine(at, sans), arrows });
      })
      .catch(failed);
  };

  /** Takes back the user's last move (and the robot's reply to it). */
  const takeBack = () => {
    generation.current++;
    let last = game.lastMove;
    while (last && last.color !== me) {
      game.undo();
      last = game.lastMove;
    }
    if (last) game.undo();
    setThinking(false);
    setFeedback(null);
    setHint(null);
    setPlan(null);
    rerender();
  };

  if (reviewing) {
    return <GameReview history={game.history} userColor={me} onBack={() => setReviewing(false)} onPractise={onPractise} />;
  }

  const lastMove = game.lastMove;
  const userHasMoved = game.history.some((m) => m.color === me);
  const status = result
    ? result.winner === null
      ? `${describeResult(result)}.`
      : result.winner === me
        ? `You win! ${describeResult(result)}.`
        : `The robot wins. ${describeResult(result)}.`
    : thinking || !myTurn
      ? 'Robot is thinking…'
      : `Your move${game.inCheck() ? ' — Check!' : ''}`;

  const arrows: Arrow[] = [];
  if (guideOn && myTurn) {
    for (const t of threats.slice(0, 2)) arrows.push({ from: t.from, to: t.to, color: 'red' });
    if (plan) arrows.push(...plan.arrows);
    if (hint) arrows.push({ ...parseUci(hint.uci), color: 'green' });
  }

  return (
    <section className="game-layout" aria-label="Game against the robot">
      <div className="board-column">
        <div className="player-bar">
          🤖 Robot · Level {level.level} {level.name}
        </div>
        <GameBoard
          fen={fen}
          orientation={me}
          movableColor={myTurn && !engineError ? me : null}
          legalTargets={(sq) => game.legalTargets(sq)}
          needsPromotion={(f, t) => game.needsPromotion(f, t)}
          onMove={handleMove}
          lastMove={lastMove ? { from: lastMove.from, to: lastMove.to } : null}
          checkSquare={game.checkedKingSquare()}
          arrows={arrows}
        />
        <div className="player-bar">🙂 You ({me === 'w' ? 'White' : 'Black'})</div>
      </div>

      <aside className="side-panel">
        <p className={`status${result ? ' over' : ''}`} role="status" data-testid="status">
          {status}
        </p>
        {engineError && (
          <p className="threat" role="alert">
            {engineError}
          </p>
        )}

        <label className="toggle small">
          <input type="checkbox" checked={guideOn} onChange={(e) => setGuideOn(e.target.checked)} />
          Guide mode
        </label>
        <GuidePanel
          enabled={guideOn && !result}
          myTurn={myTurn && !thinking}
          threats={threats}
          feedback={feedback}
          hint={hint}
          plan={plan?.text ?? null}
          busy={guideBusy}
          onHint={showHint}
          onPlan={showPlan}
        />

        <MoveList moves={game.history} />

        {!result ? (
          <div className="actions">
            <button type="button" className="btn" disabled={!myTurn || !userHasMoved} onClick={takeBack}>
              Take back
            </button>
            <button type="button" className="btn" onClick={() => setAsk('resign')}>
              Resign
            </button>
            <button type="button" className="btn" onClick={() => setAsk('leave')}>
              Quit
            </button>
          </div>
        ) : (
          <div className="actions">
            <button type="button" className="btn primary" onClick={() => setReviewing(true)}>
              Review game
            </button>
            <button type="button" className="btn" onClick={onRematch}>
              Rematch
            </button>
            <button type="button" className="btn" onClick={onChangeSettings}>
              Change settings
            </button>
            <button type="button" className="btn" onClick={onExit}>
              Main menu
            </button>
          </div>
        )}
      </aside>

      {ask === 'resign' && (
        <ConfirmDialog
          message="Do you really want to resign?"
          yesLabel="Resign"
          noLabel="Keep playing"
          onYes={() => {
            setAsk(null);
            generation.current++;
            game.resign(me);
            setThinking(false);
            rerender();
          }}
          onNo={() => setAsk(null)}
        />
      )}
      {ask === 'leave' && (
        <ConfirmDialog
          message="Leave this game? It will not be saved."
          yesLabel="Leave"
          noLabel="Stay"
          onYes={onExit}
          onNo={() => setAsk(null)}
        />
      )}
    </section>
  );
}
