import { Fragment, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Square } from 'chess.js';
import { Board, type Arrow, type BoardMark } from '../board/Board';
import { parseUci } from '../guide/guide';
import { progressStore, useProgress } from '../progress/progressStore';
import { nextLesson, sectionDone } from './academy';
import { exampleAnswer, judgeMove, lessonChess, resolveFen, squaresAnswer, uciOf } from './rules';
import { phaseOf, type Lesson, type LearnStep, type MoveStep, type QuizStep, type Section, type SquaresStep, type StarsStep, type Step } from './types';

/** Turns **bold** in lesson text into <b>. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {parts.map((p, i) => (i % 2 === 1 ? <b key={i}>{p}</b> : <Fragment key={i}>{p}</Fragment>))}
    </>
  );
}

const hasPicture = (s: LearnStep | QuizStep) => !!(s.fen || s.play || s.marks || s.arrows);

interface StepProps<S extends Step> {
  step: S;
  onComplete: () => void;
}

/** The common frame of a step: the board on the left, text and controls on the right. */
function StepFrame({ board, children }: { board: ReactNode | null; children: ReactNode }) {
  return (
    <div className={board ? 'game-layout' : 'lesson-text-only'}>
      {board && <div className="board-column">{board}</div>}
      <aside className="side-panel lesson-panel">{children}</aside>
    </div>
  );
}

function StaticBoard({ fen, orientation, arrows, marks, onSquareClick }: {
  fen: string;
  orientation?: 'w' | 'b';
  arrows?: Arrow[];
  marks?: BoardMark[];
  onSquareClick?: (sq: Square) => void;
}) {
  return (
    <Board
      fen={fen}
      orientation={orientation ?? (fen.split(' ')[1] as 'w' | 'b')}
      movableColor={null}
      legalTargets={() => []}
      needsPromotion={() => false}
      onMove={() => {}}
      arrows={arrows}
      marks={marks}
      onSquareClick={onSquareClick}
    />
  );
}

function LearnView({ step, onComplete }: StepProps<LearnStep>) {
  const fen = resolveFen(step);
  return (
    <StepFrame board={hasPicture(step) ? <StaticBoard fen={fen} orientation={step.orientation ?? 'w'} arrows={step.arrows} marks={step.marks} /> : null}>
      <p className="lesson-text">
        <RichText text={step.text} />
      </p>
      <button type="button" className="btn primary" onClick={onComplete} autoFocus>
        Continue
      </button>
    </StepFrame>
  );
}

function SquaresView({ step, onComplete }: StepProps<SquaresStep>) {
  const fen = resolveFen(step);
  const answer = useMemo(() => squaresAnswer(step), [step]);
  const [found, setFound] = useState<Square[]>([]);
  const [wrong, setWrong] = useState<Square | null>(null);
  const [misses, setMisses] = useState(0);
  const [shown, setShown] = useState(false);
  const done = shown || found.length === answer.length;

  const click = (sq: Square) => {
    if (done) return;
    if (answer.includes(sq)) {
      if (!found.includes(sq)) setFound([...found, sq]);
      setWrong(null);
    } else {
      setWrong(sq);
      setMisses((m) => m + 1);
    }
  };

  const marks: BoardMark[] = [
    ...(shown ? answer : found).map((square) => ({ square, kind: 'good' as const })),
    ...(wrong ? [{ square: wrong, kind: 'bad' as const }] : []),
  ];

  return (
    <StepFrame board={<StaticBoard fen={fen} orientation={step.orientation ?? 'w'} marks={marks} onSquareClick={click} />}>
      <p className="lesson-text">
        <RichText text={step.text} />
      </p>
      {answer.length > 1 && (
        <p className="muted" data-testid="found-count">
          Found {found.length} of {answer.length}
        </p>
      )}
      {wrong && !done && <p className="lesson-wrong">Not that square. Try again!</p>}
      {done ? (
        <>
          <p className="lesson-right">{shown ? 'Here they are.' : 'Well done! ✓'}</p>
          <button type="button" className="btn primary" onClick={onComplete}>
            Continue
          </button>
        </>
      ) : (
        misses >= 3 && (
          <button type="button" className="btn" onClick={() => setShown(true)}>
            Show me
          </button>
        )
      )}
    </StepFrame>
  );
}

function StarsView({ step, onComplete }: StepProps<StarsStep>) {
  const start = resolveFen(step);
  const chessRef = useRef(lessonChess(start));
  const color = useMemo(() => lessonChess(start).turn(), [start]);
  const [fen, setFen] = useState(start);
  const [left, setLeft] = useState<Square[]>(step.stars);
  const [moves, setMoves] = useState(0);
  const done = left.length === 0;

  const onMove = ({ from, to, promotion }: { from: Square; to: Square; promotion?: string }) => {
    const chess = chessRef.current;
    try {
      chess.move({ from, to, promotion });
    } catch {
      return;
    }
    chess.setTurn(color); // the other side never moves in this game
    setFen(chess.fen());
    setMoves((m) => m + 1);
    setLeft((l) => l.filter((s) => s !== to));
  };

  const reset = () => {
    chessRef.current = lessonChess(start);
    setFen(start);
    setLeft(step.stars);
    setMoves(0);
  };

  return (
    <StepFrame
      board={
        <Board
          fen={fen}
          orientation={step.orientation ?? 'w'}
          movableColor={done ? null : color}
          legalTargets={(sq) => [...new Set(chessRef.current.moves({ square: sq, verbose: true }).map((m) => m.to))]}
          needsPromotion={() => false}
          onMove={onMove}
          marks={left.map((square) => ({ square, kind: 'star' as const }))}
        />
      }
    >
      <p className="lesson-text">
        <RichText text={step.text} />
      </p>
      <p className="muted" data-testid="stars-left">
        ★ {step.stars.length - left.length} of {step.stars.length} · Moves: {moves} (best: {step.par})
      </p>
      {done ? (
        <>
          <p className="lesson-right">{moves <= step.par ? 'Perfect! The fewest moves possible. ⭐' : 'All stars collected! ✓ Can you do it in fewer moves?'}</p>
          <div className="row tight">
            <button type="button" className="btn primary" onClick={onComplete}>
              Continue
            </button>
            {moves > step.par && (
              <button type="button" className="btn" onClick={reset}>
                Try again
              </button>
            )}
          </div>
        </>
      ) : (
        <button type="button" className="btn" onClick={reset}>
          Start over
        </button>
      )}
    </StepFrame>
  );
}

function MoveView({ step, onComplete }: StepProps<MoveStep>) {
  const start = resolveFen(step);
  const chessRef = useRef(lessonChess(start));
  const orientation = step.orientation ?? (start.split(' ')[1] as 'w' | 'b');
  const [fen, setFen] = useState(start);
  const [ply, setPly] = useState(0);
  const [misses, setMisses] = useState(0);
  const [message, setMessage] = useState<{ kind: 'wrong' | 'info'; text: string } | null>(null);
  const [answerArrow, setAnswerArrow] = useState<Arrow | null>(null);
  const [replying, setReplying] = useState(false);
  const [done, setDone] = useState(false);
  const [last, setLast] = useState<{ from: Square; to: Square } | null>(null);
  const goal = step.goal;
  const userColor = useMemo(() => lessonChess(start).turn(), [start]);

  const play = (uci: string) => {
    const chess = chessRef.current;
    const m = chess.move(parseUci(uci));
    setLast({ from: m.from, to: m.to });
    setFen(chess.fen());
  };

  const onMove = ({ from, to, promotion }: { from: Square; to: Square; promotion?: string }) => {
    const uci = uciOf({ from, to, promotion });
    if (!judgeMove(chessRef.current, goal, ply, uci)) {
      const n = misses + 1;
      setMisses(n);
      setMessage({ kind: 'wrong', text: n === 1 || !step.hint ? 'Not quite. Try again!' : `Hint: ${step.hint}` });
      return;
    }
    play(uci);
    setAnswerArrow(null);
    setMessage(null);
    const nextPly = ply + 1;
    if (goal.kind === 'line' && nextPly < goal.moves.length) {
      // The app plays the opponent's reply, then it is the user's turn again.
      setReplying(true);
      setMessage({ kind: 'info', text: 'Good! Now your opponent replies…' });
      window.setTimeout(() => {
        play(goal.moves[nextPly]);
        setPly(nextPly + 1);
        setReplying(false);
        setMessage({ kind: 'info', text: 'Keep going: find the next move.' });
      }, 600);
    } else {
      setPly(nextPly);
      setDone(true);
    }
  };

  const showAnswer = () => {
    const uci = exampleAnswer(chessRef.current, goal, ply);
    if (uci) setAnswerArrow({ ...parseUci(uci), color: 'green' });
  };

  const chess = chessRef.current;
  return (
    <StepFrame
      board={
        <Board
          fen={fen}
          orientation={orientation}
          movableColor={done || replying ? null : userColor}
          legalTargets={(sq) => [...new Set(chess.moves({ square: sq, verbose: true }).map((m) => m.to))]}
          needsPromotion={(f, t) => chess.moves({ square: f, verbose: true }).some((m) => m.to === t && !!m.promotion)}
          onMove={onMove}
          lastMove={last}
          checkSquare={chess.inCheck() ? (chess.findPiece({ type: 'k', color: chess.turn() })[0] ?? null) : null}
          arrows={answerArrow ? [answerArrow] : []}
        />
      }
    >
      <p className="lesson-text">
        <RichText text={step.text} />
      </p>
      {!done && (
        <p className="muted small">
          You play {userColor === 'w' ? 'White' : 'Black'}.
        </p>
      )}
      {message && !done && <p className={message.kind === 'wrong' ? 'lesson-wrong' : 'muted'}>{message.text}</p>}
      {done ? (
        <>
          <p className="lesson-right" data-testid="step-success">
            <RichText text={step.success ?? 'Correct! ✓'} />
          </p>
          <button type="button" className="btn primary" onClick={onComplete}>
            Continue
          </button>
        </>
      ) : (
        misses >= 2 && (
          <button type="button" className="btn" onClick={showAnswer}>
            Show me
          </button>
        )
      )}
    </StepFrame>
  );
}

function QuizView({ step, onComplete }: StepProps<QuizStep>) {
  const [picked, setPicked] = useState<number[]>([]);
  const right = picked.includes(step.answer);
  return (
    <StepFrame board={hasPicture(step) ? <StaticBoard fen={resolveFen(step)} orientation={step.orientation} arrows={step.arrows} marks={step.marks} /> : null}>
      <p className="lesson-text">
        <RichText text={step.text} />
      </p>
      <div className="quiz-options">
        {step.options.map((o, i) => {
          const state = picked.includes(i) ? (i === step.answer ? 'right' : 'wrong') : '';
          return (
            <button key={o} type="button" className={`btn quiz-option ${state}`} disabled={right || picked.includes(i)} onClick={() => setPicked([...picked, i])}>
              {o}
            </button>
          );
        })}
      </div>
      {picked.length > 0 && !right && <p className="lesson-wrong">Not quite. Try another answer.</p>}
      {right && (
        <>
          <p className="lesson-right">
            Correct! <RichText text={step.explain} />
          </p>
          <button type="button" className="btn primary" onClick={onComplete}>
            Continue
          </button>
        </>
      )}
    </StepFrame>
  );
}

function StepView(props: StepProps<Step>) {
  const { step } = props;
  switch (step.type) {
    case 'learn':
      return <LearnView {...props} step={step} />;
    case 'squares':
      return <SquaresView {...props} step={step} />;
    case 'stars':
      return <StarsView {...props} step={step} />;
    case 'move':
      return <MoveView {...props} step={step} />;
    case 'quiz':
      return <QuizView {...props} step={step} />;
  }
}

/** Plays one lesson, step by step, and saves it as done at the end. */
export function LessonPlayer({ section, lesson, onOpenLesson, onExit }: {
  section: Section;
  lesson: Lesson;
  onOpenLesson: (id: string) => void;
  onExit: () => void;
}) {
  const [index, setIndex] = useState(0);
  const progress = useProgress();
  const finished = index >= lesson.steps.length;
  const [sectionWasDone] = useState(() => sectionDone(section, progressStore.get()));

  const complete = () => {
    if (index + 1 >= lesson.steps.length) progressStore.completeLesson(lesson.id);
    setIndex(index + 1);
  };

  const next = nextLesson(lesson.id);
  const phases = ['Learn', 'Try', 'Quiz'] as const;
  const currentPhase = finished ? null : phaseOf(lesson.steps[index]);
  const usedPhases = phases.filter((p) => lesson.steps.some((s) => phaseOf(s) === p));

  return (
    <section className="lesson" aria-label={`Lesson: ${lesson.title}`}>
      <header className="lesson-header">
        <button type="button" className="btn" onClick={onExit}>
          ← Academy
        </button>
        <div>
          <p className="muted small">
            Section {section.number} · {section.title}
          </p>
          <h2>{lesson.title}</h2>
        </div>
        <div className="phases" aria-label="Lesson phases">
          {usedPhases.map((p) => (
            <span key={p} className={`phase${p === currentPhase ? ' current' : ''}`}>
              {p}
            </span>
          ))}
        </div>
      </header>
      <progress max={lesson.steps.length} value={index} aria-label="Lesson progress" />

      {!finished ? (
        <StepView key={index} step={lesson.steps[index]} onComplete={complete} />
      ) : (
        <div className="panel lesson-done" role="status">
          <h2>Lesson complete! 🎉</h2>
          <p>
            You finished <b>{lesson.title}</b>.
          </p>
          {!sectionWasDone && sectionDone(section, progress) && (
            <p className="badge-earned" data-testid="badge-earned">
              🏅 Badge earned: <b>{section.badge}</b>. Section {section.number} is complete!
            </p>
          )}
          <div className="row">
            {next && (
              <button type="button" className="btn primary" onClick={() => onOpenLesson(next.id)}>
                Next lesson: {next.title}
              </button>
            )}
            <button type="button" className="btn" onClick={onExit}>
              Back to the Academy
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
