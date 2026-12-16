import { useEffect, useState } from 'react';
import { Board, type Arrow } from '../board/Board';
import { colorName, type Color, type Move } from '../core/game';
import { getEngine, type Analysis } from '../engine/engine';
import { analysePosition, rateMove, RATING_INFO, type MoveRating } from '../engine/evaluate';
import { findLesson, THEME_LESSON } from '../training/academy';
import { explainMove, mistakeTheme, parseUci, pvToSan, THEME_TEXT, type MistakeTheme } from '../guide/guide';

/** Review depth: a bit lower than the Guide, so a whole game is checked in seconds. */
const REVIEW_DEPTH = 10;
const RATINGS: MoveRating[] = ['best', 'good', 'inaccuracy', 'mistake', 'blunder'];

interface ReviewedMove {
  move: Move;
  rating: MoveRating;
  bestUci: string | null;
  bestSan?: string;
  bestReason?: string;
  theme?: MistakeTheme;
}

const isBad = (r: MoveRating) => r === 'mistake' || r === 'blunder';

/** Builds the review from the engine's analysis of every position (positions = moves + 1). */
export function buildReview(history: Move[], analyses: Analysis[]): ReviewedMove[] {
  return history.map((move, i) => {
    const before = analyses[i];
    const after = analyses[i + 1];
    const played = move.from + move.to + (move.promotion ?? '');
    const rating = rateMove(played, before.bestMove, before.score, after.score);
    const r: ReviewedMove = { move, rating, bestUci: before.bestMove };
    if (before.bestMove && rating !== 'best' && rating !== 'good') {
      r.bestSan = pvToSan(move.before, [before.bestMove], 1)[0];
      r.bestReason = explainMove(move.before, before.bestMove, before.score);
      r.theme = mistakeTheme(move.before, played, before.bestMove, before.score, after.score);
    }
    return r;
  });
}

/**
 * After the game: the engine checks every move, rates it, and shows the key mistakes
 * with the better move. `userColor` is null when two people played (both sides are reviewed).
 */
export function GameReview(props: { history: Move[]; userColor: Color | null; onBack: () => void; onPractise?: (lessonId: string) => void }) {
  const { userColor, onBack } = props;
  // Keep the moves from the first render, so a redraw of the parent cannot restart the analysis.
  const [history] = useState(props.history);
  const [done, setDone] = useState(0);
  const [review, setReview] = useState<ReviewedMove[] | null>(null);
  const [error, setError] = useState(false);
  const [ply, setPly] = useState(history.length - 1); // index of the move shown; -1 = start position

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const engine = getEngine();
      const positions = history.length ? [history[0].before, ...history.map((m) => m.after)] : [];
      const out: Analysis[] = [];
      for (const fen of positions) {
        out.push(await analysePosition(engine, fen, REVIEW_DEPTH));
        if (cancelled) return;
        setDone(out.length);
      }
      setReview(buildReview(history, out));
    })().catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [history]);

  const total = history.length + 1;
  const sides: Color[] = userColor ? [userColor] : ['w', 'b'];
  const shown = ply >= 0 ? history[ply] : null;
  const shownFen = shown ? shown.after : (history[0]?.before ?? 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  const shownReview = review && ply >= 0 ? review[ply] : null;

  const arrows: Arrow[] = [];
  if (shownReview?.bestUci && shownReview.bestSan) arrows.push({ ...parseUci(shownReview.bestUci), color: 'green' });

  const keyMoments = review
    ? review.map((r, i) => ({ r, i })).filter(({ r }) => isBad(r.rating) && sides.includes(r.move.color))
    : [];
  const moveLabel = (i: number) => `${Math.floor(i / 2) + 1}${i % 2 === 0 ? '.' : '...'} ${history[i].san}`;

  return (
    <section className="game-layout" aria-label="Game review">
      <div className="board-column">
        <Board
          fen={shownFen}
          orientation={userColor ?? 'w'}
          movableColor={null}
          legalTargets={() => []}
          needsPromotion={() => false}
          onMove={() => {}}
          lastMove={shown ? { from: shown.from, to: shown.to } : null}
          arrows={arrows}
        />
        <div className="row tight center">
          <button type="button" className="btn" onClick={() => setPly(-1)} aria-label="First position">
            ⏮
          </button>
          <button type="button" className="btn" disabled={ply < 0} onClick={() => setPly(ply - 1)} aria-label="Previous move">
            ◀
          </button>
          <button
            type="button"
            className="btn"
            disabled={ply >= history.length - 1}
            onClick={() => setPly(ply + 1)}
            aria-label="Next move"
          >
            ▶
          </button>
          <button type="button" className="btn" onClick={() => setPly(history.length - 1)} aria-label="Last position">
            ⏭
          </button>
        </div>
      </div>

      <aside className="side-panel">
        <h2>Game Review</h2>
        {error && (
          <p className="threat" role="alert">
            The review could not run. Please reload the page and try again.
          </p>
        )}
        {!review && !error && (
          <div>
            <p className="muted">
              Checking every move… {done}/{total}
            </p>
            <progress max={total} value={done} aria-label="Review progress" />
          </div>
        )}

        {review && (
          <>
            <table className="summary" data-testid="review-summary">
              <thead>
                <tr>
                  <th />
                  {sides.map((s) => (
                    <th key={s}>{userColor ? 'You' : colorName(s)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {RATINGS.map((rating) => (
                  <tr key={rating} className={`rating-${rating}`}>
                    <td>
                      {RATING_INFO[rating].symbol} {RATING_INFO[rating].label}
                    </td>
                    {sides.map((s) => (
                      <td key={s}>{review.filter((r) => r.move.color === s && r.rating === rating).length}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>

            <div>
              <h3>Key moments</h3>
              {keyMoments.length === 0 ? (
                <p className="muted">No big mistakes. Well played!</p>
              ) : (
                <ul className="moments">
                  {keyMoments.map(({ r, i }) => (
                    <li key={i}>
                      <button type="button" className="link" onClick={() => setPly(i)}>
                        {moveLabel(i)} {RATING_INFO[r.rating].symbol}
                      </button>{' '}
                      <span className="muted small">{r.theme ? THEME_TEXT[r.theme] : ''}</span>
                      {r.theme && props.onPractise && (
                        <>
                          {' '}
                          <button type="button" className="link small" onClick={() => props.onPractise!(THEME_LESSON[r.theme!])}>
                            Practise: {findLesson(THEME_LESSON[r.theme])?.lesson.title}
                          </button>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {shownReview && (
              <p className={`feedback rating-${shownReview.rating}`} data-testid="review-detail">
                <b>{moveLabel(ply)}</b> — {RATING_INFO[shownReview.rating].label} {RATING_INFO[shownReview.rating].symbol}
                {shownReview.bestSan && (
                  <>
                    <br />
                    Better was <b>{shownReview.bestSan}</b>. {shownReview.bestReason}
                  </>
                )}
              </p>
            )}

            <ol className="move-list review-moves" aria-label="Moves played">
              {history.map((_, i) =>
                i % 2 === 0 ? (
                  <li key={i}>
                    <span className="move-no">{i / 2 + 1}.</span>
                    {[i, i + 1]
                      .filter((j) => j < history.length)
                      .map((j) => (
                        <button
                          key={j}
                          type="button"
                          className={`move link rating-${review[j].rating}${j === ply ? ' current' : ''}`}
                          onClick={() => setPly(j)}
                        >
                          {history[j].san}
                          {isBad(review[j].rating) || review[j].rating === 'inaccuracy' ? RATING_INFO[review[j].rating].symbol : ''}
                        </button>
                      ))}
                  </li>
                ) : null,
              )}
            </ol>
          </>
        )}

        <button type="button" className="btn" onClick={onBack}>
          Back to the game
        </button>
      </aside>
    </section>
  );
}
