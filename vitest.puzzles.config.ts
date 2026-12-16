import { defineConfig } from 'vitest/config';

/** Slow check: Stockfish confirms the answers of the Academy puzzles. Run with `npm run verify:puzzles`. */
export default defineConfig({
  test: {
    include: ['tests/puzzles/**/*.verify.ts'],
    environment: 'node',
    testTimeout: 120_000,
  },
});
