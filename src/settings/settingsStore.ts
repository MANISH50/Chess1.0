import { useSyncExternalStore } from 'react';
import type { KeyValueStorage } from '../progress/progressStore';

/** Display choices, remembered on this device. */
export interface Settings {
  version: 1;
  /** The board in games: the 3D battlefield, or the flat classic board. Lessons always use the flat board. */
  boardStyle: '3d' | '2d';
  /** "low" turns off shadows, ash and embers, for slower phones. */
  effects: 'high' | 'low';
}

export const SETTINGS_KEY = 'chess1.settings.v1';

/** Phones with few cores or little memory start with low effects. */
export function defaultEffects(nav: { hardwareConcurrency?: number; deviceMemory?: number } | undefined): Settings['effects'] {
  if (!nav) return 'high';
  if ((nav.hardwareConcurrency ?? 8) <= 4) return 'low';
  if ((nav.deviceMemory ?? 8) <= 3) return 'low';
  return 'high';
}

export class SettingsStore {
  private state: Settings;
  private listeners = new Set<() => void>();

  constructor(
    private readonly storage: KeyValueStorage | null,
    private readonly defaults: Settings,
  ) {
    this.state = this.read();
  }

  private read(): Settings {
    try {
      const raw = this.storage?.getItem(SETTINGS_KEY);
      if (!raw) return { ...this.defaults };
      const data = JSON.parse(raw) as Partial<Settings>;
      return {
        version: 1,
        boardStyle: data.boardStyle === '2d' || data.boardStyle === '3d' ? data.boardStyle : this.defaults.boardStyle,
        effects: data.effects === 'low' || data.effects === 'high' ? data.effects : this.defaults.effects,
      };
    } catch {
      return { ...this.defaults }; // damaged data: use the defaults rather than crash
    }
  }

  get(): Settings {
    return this.state;
  }

  set(change: Partial<Omit<Settings, 'version'>>) {
    this.state = { ...this.state, ...change };
    try {
      this.storage?.setItem(SETTINGS_KEY, JSON.stringify(this.state));
    } catch {
      /* storage blocked: keep the choice for this visit only */
    }
    this.listeners.forEach((l) => l());
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
}

function browserStorage(): KeyValueStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export const settingsStore = new SettingsStore(browserStorage(), {
  version: 1,
  boardStyle: '3d',
  effects: defaultEffects(typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { deviceMemory?: number })),
});

export function useSettings(): Settings {
  return useSyncExternalStore(settingsStore.subscribe, () => settingsStore.get());
}

/** True when this browser can draw WebGL, which the 3D board needs. */
export function webglAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}
