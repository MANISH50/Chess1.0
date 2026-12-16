import { RATING_INFO, type MoveRating } from '../engine/evaluate';
import type { Threat } from '../guide/guide';

export interface Feedback {
  san: string;
  rating: MoveRating;
  /** The engine's move, when it was clearly better than the one played. */
  betterSan?: string;
  betterReason?: string;
}

export interface GuidePanelProps {
  enabled: boolean;
  myTurn: boolean;
  threats: Threat[];
  feedback: Feedback | null;
  hint: { san: string; reason: string } | null;
  plan: string | null;
  busy: boolean;
  onHint: () => void;
  onPlan: () => void;
}

/** The "cheat help" box shown while Guide mode is on. */
export function GuidePanel({ enabled, myTurn, threats, feedback, hint, plan, busy, onHint, onPlan }: GuidePanelProps) {
  if (!enabled) return null;
  return (
    <div className="guide" aria-label="Guide">
      <h3>🧭 Guide</h3>

      {feedback && (
        <p className={`feedback rating-${feedback.rating}`} data-testid="feedback">
          Your move <b>{feedback.san}</b>: <b>{RATING_INFO[feedback.rating].label}</b> {RATING_INFO[feedback.rating].symbol}
          {feedback.betterSan && (
            <>
              <br />
              Better was <b>{feedback.betterSan}</b>. {feedback.betterReason}
            </>
          )}
        </p>
      )}

      {myTurn &&
        threats.slice(0, 2).map((t) => (
          <p key={t.text} className="threat" role="alert">
            ⚠️ {t.text}
          </p>
        ))}

      {hint && (
        <p className="hint" data-testid="hint">
          💡 Try <b>{hint.san}</b>. {hint.reason}
        </p>
      )}
      {plan && (
        <p className="plan" data-testid="plan">
          🗺 Best line: {plan}
        </p>
      )}

      <div className="row tight">
        <button type="button" className="btn" disabled={!myTurn || busy} onClick={onHint}>
          {busy && !hint ? 'Thinking…' : '💡 Hint'}
        </button>
        <button type="button" className="btn" disabled={!myTurn || busy} onClick={onPlan}>
          🗺 Show me the plan
        </button>
      </div>
    </div>
  );
}
