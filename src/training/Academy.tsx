import { useState } from 'react';
import { ConfirmDialog } from '../play/ConfirmDialog';
import { progressStore, useProgress } from '../progress/progressStore';
import { SECTIONS, sectionDone, sectionUnlocked } from './academy';

/** The list of Academy sections and their lessons, with locks and progress. */
export function Academy({ onOpenLesson, onGraduation, onBack }: {
  onOpenLesson: (id: string) => void;
  onGraduation: () => void;
  onBack: () => void;
}) {
  const progress = useProgress();
  const [askReset, setAskReset] = useState(false);
  const allLessons = SECTIONS.flatMap((s) => s.lessons);
  const doneCount = allLessons.filter((l) => progress.completedLessons.includes(l.id)).length;
  const allDone = doneCount === allLessons.length;
  // Open the first section that is not finished yet.
  const firstOpen = SECTIONS.findIndex((s) => !sectionDone(s, progress));
  const [open, setOpen] = useState<string | null>(SECTIONS[firstOpen >= 0 ? firstOpen : 0].id);

  return (
    <section aria-labelledby="academy-title" className="academy">
      <h1 id="academy-title">Academy</h1>
      <p className="lead">
        8 sections take you from your first move to real games. Each lesson has three parts: <b>Learn</b>, <b>Try</b> and{' '}
        <b>Quiz</b>.
      </p>
      <p className="muted" data-testid="academy-progress">
        {doneCount} of {allLessons.length} lessons done
      </p>
      <progress max={allLessons.length} value={doneCount} aria-label="Academy progress" />

      <ol className="sections">
        {SECTIONS.map((section, i) => {
          const unlocked = sectionUnlocked(i, progress);
          const done = sectionDone(section, progress);
          const count = section.lessons.filter((l) => progress.completedLessons.includes(l.id)).length;
          const expanded = unlocked && open === section.id;
          return (
            <li key={section.id} className={`section-card${unlocked ? '' : ' locked'}${done ? ' done' : ''}`} data-section={section.number}>
              <button
                type="button"
                className="section-head"
                disabled={!unlocked}
                aria-expanded={expanded}
                onClick={() => setOpen(expanded ? null : section.id)}
              >
                <span className="section-icon" aria-hidden="true">
                  {unlocked ? section.icon : '🔒'}
                </span>
                <span className="section-name">
                  <span className="muted small">Section {section.number}</span>
                  <b>{section.title}</b>
                  <span className="muted small">{unlocked ? section.description : `Finish Section ${section.number - 1} to unlock.`}</span>
                </span>
                <span className="section-count">
                  {done ? `🏅 ${section.badge}` : `${count}/${section.lessons.length}`}
                </span>
              </button>
              {expanded && (
                <ol className="lesson-list">
                  {section.lessons.map((lesson, j) => {
                    const lessonDone = progress.completedLessons.includes(lesson.id);
                    return (
                      <li key={lesson.id}>
                        <button type="button" className="lesson-item" onClick={() => onOpenLesson(lesson.id)} data-lesson={lesson.id}>
                          <span className="lesson-check" aria-label={lessonDone ? 'Done' : 'Not done'}>
                            {lessonDone ? '✓' : j + 1}
                          </span>
                          <span>
                            <b>{lesson.title}</b>
                            <br />
                            <span className="muted small">{lesson.summary}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </li>
          );
        })}
      </ol>

      <div className={`panel graduation${allDone ? '' : ' locked'}`} data-testid="graduation">
        <h2>🎓 Graduation</h2>
        {progress.graduated ? (
          <p>
            You graduated from the Academy! You beat the robot at Level 5 or higher without the Guide. 🏆
          </p>
        ) : (
          <p>
            The final test: beat the robot at <b>Level 5 (Queen)</b> with the Guide <b>off</b>.
            {!allDone && ' Finish all 8 sections first, or try it now if you feel ready.'}
          </p>
        )}
        <button type="button" className={`btn${allDone && !progress.graduated ? ' primary' : ''}`} onClick={onGraduation}>
          {progress.graduated ? 'Play again' : 'Take the test'}
        </button>
      </div>

      <div className="row">
        <button type="button" className="btn" onClick={onBack}>
          Back
        </button>
        <button type="button" className="btn" onClick={() => setAskReset(true)} disabled={doneCount === 0 && !progress.graduated}>
          Reset progress
        </button>
      </div>

      {askReset && (
        <ConfirmDialog
          message="Reset all your Academy progress? Your finished lessons and badges will be lost."
          yesLabel="Reset"
          noLabel="Cancel"
          onYes={() => {
            progressStore.reset();
            setAskReset(false);
            setOpen(SECTIONS[0].id);
          }}
          onNo={() => setAskReset(false)}
        />
      )}
    </section>
  );
}
