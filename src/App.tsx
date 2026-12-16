import { useState } from 'react';
import { LocalGame } from './play/LocalGame';
import { RobotGame, type RobotPreset } from './play/RobotGame';
import { useProgress } from './progress/progressStore';
import { Academy } from './training/Academy';
import { findLesson, masterMindUnlocked } from './training/academy';
import { LessonPlayer } from './training/LessonPlayer';

type Screen =
  | { name: 'home' | 'play' | 'local' | 'training' | 'academy' }
  | { name: 'robot'; preset?: RobotPreset }
  | { name: 'lesson'; id: string };

/** The Academy's final test: Level 5 (index 4) with the Guide off. */
const GRADUATION: RobotPreset = {
  level: 4,
  guide: false,
  note: '🎓 Graduation test: beat Level 5 (Queen) with the Guide off. If you switch the Guide on during the game, the win will not count.',
};

interface Tile {
  title: string;
  text: string;
  icon: string;
  badge?: string;
  onClick?: () => void;
}

function TileGrid({ tiles }: { tiles: Tile[] }) {
  return (
    <div className="tiles">
      {tiles.map((t) => (
        <button key={t.title} type="button" className="tile" disabled={!t.onClick} onClick={t.onClick}>
          <span className="tile-icon" aria-hidden="true">
            {t.icon}
          </span>
          <span className="tile-title">{t.title}</span>
          <span className="tile-text">{t.text}</span>
          {t.badge && <span className="badge">{t.badge}</span>}
        </button>
      ))}
    </div>
  );
}

export default function App() {
  const [screen, setScreenState] = useState<Screen>({ name: 'home' });
  const setScreen = (name: 'home' | 'play' | 'local' | 'training' | 'academy') => setScreenState({ name });
  const home = () => setScreen('home');
  const progress = useProgress();
  const openLesson = (id: string) => setScreenState({ name: 'lesson', id });
  const lesson = screen.name === 'lesson' ? findLesson(screen.id) : null;

  return (
    <div className="app">
      <header className="top-bar">
        <button type="button" className="logo" onClick={home} aria-label="Chess 1.0 home">
          ♞ Chess 1.0
        </button>
      </header>

      <main className="content">
        {screen.name === 'home' && (
          <section aria-labelledby="home-title">
            <h1 id="home-title">Welcome to Chess 1.0</h1>
            <p className="lead">New to chess? Start with Training. Already know how to play? Jump into a game.</p>
            <TileGrid
              tiles={[
                {
                  title: 'Training',
                  icon: '🎓',
                  text: 'Learn chess step by step, from your first move to thinking like a master.',
                  onClick: () => setScreen('training'),
                },
                {
                  title: 'Direct Play',
                  icon: '♟',
                  text: 'Play with a friend on this device, or against the robot.',
                  onClick: () => setScreen('play'),
                },
              ]}
            />
          </section>
        )}

        {screen.name === 'training' && (
          <section aria-labelledby="training-title">
            <h1 id="training-title">Training</h1>
            <TileGrid
              tiles={[
                {
                  title: 'Academy',
                  icon: '🏫',
                  text: '8 sections, 48 lessons: the board, the moves, the rules, checkmates, openings, tactics, strategy and endgames.',
                  onClick: () => setScreen('academy'),
                },
                {
                  title: 'Master Mind',
                  icon: '🧠',
                  text: masterMindUnlocked(progress)
                    ? 'Think in layers like the greats. Arrives in the next update.'
                    : 'Think in layers like the greats. Opens after Academy Section 6 (Tactics).',
                  badge: masterMindUnlocked(progress) ? 'Next update' : '🔒 Locked',
                },
              ]}
            />
            <button type="button" className="btn" onClick={home}>
              Back
            </button>
          </section>
        )}

        {screen.name === 'academy' && (
          <Academy
            onOpenLesson={(id) => openLesson(id)}
            onGraduation={() => setScreenState({ name: 'robot', preset: GRADUATION })}
            onBack={() => setScreen('training')}
          />
        )}

        {screen.name === 'lesson' && lesson && (
          <LessonPlayer
            key={lesson.lesson.id}
            section={lesson.section}
            lesson={lesson.lesson}
            onOpenLesson={(id) => openLesson(id)}
            onExit={() => setScreen('academy')}
          />
        )}

        {screen.name === 'play' && (
          <section aria-labelledby="play-title">
            <h1 id="play-title">Direct Play</h1>
            <TileGrid
              tiles={[
                {
                  title: 'Two Players',
                  icon: '👥',
                  text: 'Take turns on one device.',
                  onClick: () => setScreen('local'),
                },
                {
                  title: 'Play vs Robot',
                  icon: '🤖',
                  text: '8 levels, with an optional Guide that helps you find good moves.',
                  onClick: () => setScreenState({ name: 'robot' }),
                },
                {
                  title: 'Play Online',
                  icon: '🌐',
                  text: 'Play people around the world.',
                  badge: 'Coming soon',
                },
              ]}
            />
            <button type="button" className="btn" onClick={home}>
              Back
            </button>
          </section>
        )}

        {screen.name === 'local' && <LocalGame onExit={() => setScreen('play')} onPractise={openLesson} />}
        {screen.name === 'robot' && (
          <RobotGame
            preset={screen.preset}
            onExit={() => setScreen(screen.preset ? 'academy' : 'play')}
            onPractise={openLesson}
          />
        )}
      </main>

      <footer className="site-footer">
        Chess 1.0 is free software under the{' '}
        <a href="https://www.gnu.org/licenses/gpl-3.0.html" target="_blank" rel="noreferrer">
          GPL-3.0
        </a>{' '}
        licence. Robot powered by Stockfish.{' '}
        <a href="https://github.com/MANISH50/Chess1.0" target="_blank" rel="noreferrer">
          Source code
        </a>
      </footer>
    </div>
  );
}
