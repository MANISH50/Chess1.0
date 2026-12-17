import { describe, expect, it, vi } from 'vitest';
import { defaultEffects, SETTINGS_KEY, SettingsStore, type Settings } from '../../src/settings/settingsStore';

const DEFAULTS: Settings = { version: 1, boardStyle: '3d', effects: 'high' };

function memory(initial?: string) {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(SETTINGS_KEY, initial);
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), data };
}

describe('settings store', () => {
  it('starts with the defaults', () => {
    expect(new SettingsStore(memory(), DEFAULTS).get()).toEqual(DEFAULTS);
  });

  it('saves a choice and reads it back', () => {
    const storage = memory();
    const store = new SettingsStore(storage, DEFAULTS);
    const listener = vi.fn();
    store.subscribe(listener);
    store.set({ boardStyle: '2d' });
    expect(listener).toHaveBeenCalledOnce();
    expect(new SettingsStore(storage, DEFAULTS).get().boardStyle).toBe('2d');
  });

  it('ignores damaged or unknown values', () => {
    expect(new SettingsStore(memory('{not json'), DEFAULTS).get()).toEqual(DEFAULTS);
    expect(new SettingsStore(memory('{"boardStyle":"4d","effects":"ultra"}'), DEFAULTS).get()).toEqual(DEFAULTS);
  });

  it('keeps working when storage is blocked', () => {
    const store = new SettingsStore(
      { getItem: () => null, setItem: () => { throw new Error('blocked'); } },
      DEFAULTS,
    );
    store.set({ effects: 'low' });
    expect(store.get().effects).toBe('low');
  });

  it('chooses low effects for small devices', () => {
    expect(defaultEffects({ hardwareConcurrency: 4 })).toBe('low');
    expect(defaultEffects({ hardwareConcurrency: 8, deviceMemory: 2 })).toBe('low');
    expect(defaultEffects({ hardwareConcurrency: 8, deviceMemory: 8 })).toBe('high');
    expect(defaultEffects(undefined)).toBe('high');
  });
});
