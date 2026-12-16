import { useState } from 'react';
import { LocalGame } from './play/LocalGame';
import { RobotGame } from './play/RobotGame';

type Screen = 'home' | 'play' | 'local' | 'robot';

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
  const [screen, setScreen] = useState<Screen>('home');
  const home = () => setScreen('home');

  return (
    <div className="app">
      <header className="top-bar">
        <button type="button" className="logo" onClick={home} aria-label="Chess 1.0 home">
          ♞ Chess 1.0
        </button>
      </header>

      <main className="content">
        {screen === 'home' && (
          <section aria-labelledby="home-title">
            <h1 id="home-title">Welcome to Chess 1.0</h1>
            <p className="lead">New to chess? Start with Training. Already know how to play? Jump into a game.</p>
            <TileGrid
              tiles={[
                {
                  title: 'Training',
                  icon: '🎓',
                  text: 'Learn chess step by step, from your first move to thinking like a master.',
                  badge: 'Coming soon',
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

        {screen === 'play' && (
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
                  onClick: () => setScreen('robot'),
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

        {screen === 'local' && <LocalGame onExit={() => setScreen('play')} />}
        {screen === 'robot' && <RobotGame onExit={() => setScreen('play')} />}
      </main>
    </div>
  );
}
