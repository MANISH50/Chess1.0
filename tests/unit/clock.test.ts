import { describe, expect, it } from 'vitest';
import { ChessClock, formatTime } from '../../src/core/clock';

const fakeTime = () => {
  let t = 0;
  return { now: () => t, advance: (ms: number) => (t += ms) };
};

describe('ChessClock', () => {
  it('only the running side loses time', () => {
    const f = fakeTime();
    const c = new ChessClock(60_000, f.now);
    c.start('w');
    f.advance(5_000);
    expect(c.timeLeft('w')).toBe(55_000);
    expect(c.timeLeft('b')).toBe(60_000);
    c.start('b');
    f.advance(2_000);
    expect(c.snapshot()).toEqual({ w: 55_000, b: 58_000 });
  });

  it('stop pauses both clocks', () => {
    const f = fakeTime();
    const c = new ChessClock(10_000, f.now);
    c.start('w');
    f.advance(1_000);
    c.stop();
    f.advance(50_000);
    expect(c.timeLeft('w')).toBe(9_000);
    expect(c.active).toBeNull();
  });

  it('flags the side that runs out of time, never going below zero', () => {
    const f = fakeTime();
    const c = new ChessClock(3_000, f.now);
    c.start('b');
    f.advance(4_000);
    expect(c.timeLeft('b')).toBe(0);
    expect(c.flagged()).toBe('b');
  });

  it('setTimes restores times and keeps the running side', () => {
    const f = fakeTime();
    const c = new ChessClock(10_000, f.now);
    c.start('w');
    f.advance(3_000);
    c.setTimes({ w: 9_000, b: 8_000 });
    expect(c.active).toBe('w');
    f.advance(1_000);
    expect(c.snapshot()).toEqual({ w: 8_000, b: 8_000 });
  });
});

describe('formatTime', () => {
  it('formats minutes and seconds, with tenths under 10 seconds', () => {
    expect(formatTime(300_000)).toBe('5:00');
    expect(formatTime(65_000)).toBe('1:05');
    expect(formatTime(9_450)).toBe('0:09.4');
    expect(formatTime(-5)).toBe('0:00.0');
  });
});
