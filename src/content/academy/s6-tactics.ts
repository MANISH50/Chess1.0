import type { Section } from '../../training/types';

export const S6: Section = {
  id: 's6',
  number: 6,
  title: 'Tactics',
  icon: '⚔️',
  description: 'Short combinations that win material or the game: forks, pins, skewers and more.',
  badge: 'Tactician',
  lessons: [
    {
      id: 's6-hanging',
      title: 'Hanging pieces',
      summary: 'Check every move: what is undefended?',
      steps: [
        {
          type: 'learn',
          text: 'A piece is **hanging** when it can be taken for free. Before every move, ask two questions: **"What did my opponent leave undefended?"** and **"Did I leave anything undefended?"**',
        },
        {
          type: 'move',
          play: 'Nf3 e5',
          goal: { kind: 'any', moves: ['f3e5'] },
          text: 'Black’s e5 pawn is hanging. Take it!',
        },
        {
          type: 'move',
          play: 'e4 e5 Nf3 Qh4',
          goal: { kind: 'any', moves: ['f3h4'] },
          text: 'Black’s queen came out too early and is hanging. Win it!',
          success: 'A whole queen for free. Always look for captures first.',
        },
      ],
    },
    {
      id: 's6-fork',
      title: 'The fork',
      summary: 'One piece attacks two at once.',
      steps: [
        {
          type: 'learn',
          fen: 'r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1',
          arrows: [
            { from: 'c7', to: 'e8', color: 'red' },
            { from: 'c7', to: 'a8', color: 'red' },
          ],
          text: 'A **fork** is one piece attacking **two** things at once. The opponent can only save one. Knights are the best forkers, because their jumps are hard to see.',
        },
        {
          type: 'move',
          fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1',
          goal: { kind: 'line', moves: ['b5c7', 'e8d7', 'c7a8'] },
          text: 'Find the knight fork and win the rook.',
          hint: 'Look for a check that also attacks a8.',
        },
        {
          type: 'move',
          fen: '6k1/8/2n1n3/8/3P4/8/8/4K3 w - - 0 1',
          goal: { kind: 'any', moves: ['d4d5'] },
          text: 'Pawns can fork too! Attack both knights at once.',
          success: 'One knight will fall.',
        },
      ],
    },
    {
      id: 's6-pin',
      title: 'The pin',
      summary: 'A piece that cannot (or should not) move.',
      steps: [
        {
          type: 'learn',
          fen: '4k3/8/2n5/1B6/8/8/8/4K3 w - - 0 1',
          arrows: [{ from: 'b5', to: 'e8', color: 'red' }],
          text: 'A **pin** traps a piece in front of a more valuable one. This knight cannot move at all, because the king would be in check. Pinned pieces make perfect **targets**.',
        },
        {
          type: 'move',
          fen: '4k3/8/2n5/1B6/3P4/8/8/4K3 w - - 0 1',
          goal: { kind: 'any', moves: ['d4d5'] },
          text: 'The knight is pinned. Attack it with a pawn!',
          success: 'The knight cannot run: it is lost.',
        },
        {
          type: 'quiz',
          text: 'Which pieces can pin?',
          options: ['Bishops, rooks and queens', 'Knights and pawns', 'Only the queen'],
          answer: 0,
          explain: 'Only pieces that move in long lines can pin.',
        },
      ],
    },
    {
      id: 's6-skewer',
      title: 'The skewer',
      summary: 'A pin in reverse.',
      steps: [
        {
          type: 'learn',
          text: 'A **skewer** attacks a valuable piece, and when it moves away, you capture the piece **behind** it. It is a pin the other way round.',
        },
        {
          type: 'move',
          fen: '4q3/8/8/4k3/8/8/8/K6R w - - 0 1',
          goal: { kind: 'line', moves: ['h1e1', 'e5d5', 'e1e8'] },
          text: 'Skewer the king and the queen.',
          hint: 'Check the king on the file where the queen is hiding.',
        },
      ],
    },
    {
      id: 's6-discovered',
      title: 'Discovered attack',
      summary: 'Move one piece to unleash another.',
      steps: [
        {
          type: 'learn',
          fen: '4q1k1/5ppp/8/8/4N3/8/8/4R1K1 w - - 0 1',
          arrows: [{ from: 'e1', to: 'e8', color: 'blue' }],
          text: 'Your knight blocks your own rook. When the knight moves, the rook suddenly attacks the queen: a **discovered attack**. If the knight moves **with check**, the opponent has no time to save the queen.',
        },
        {
          type: 'move',
          fen: '4q1k1/5ppp/8/8/4N3/8/8/4R1K1 w - - 0 1',
          goal: { kind: 'line', moves: ['e4f6', 'g7f6', 'e1e8'] },
          text: 'Win the queen with a discovered attack.',
          hint: 'Move the knight with check.',
        },
      ],
    },
    {
      id: 's6-double-check',
      title: 'Double check',
      summary: 'Two checks at once: the king must move.',
      steps: [
        {
          type: 'learn',
          text: 'In a **double check**, two pieces give check at the same time. You cannot block two lines or capture two pieces, so **the king must move**. If it cannot, it is mate.',
        },
        {
          type: 'move',
          fen: '3qkb2/3p1p2/8/8/4N3/8/8/4R1K1 w - - 0 1',
          goal: { kind: 'mate' },
          text: 'Give a double check that is also checkmate.',
          hint: 'Move the knight so that the rook also gives check.',
        },
        {
          type: 'quiz',
          text: 'In double check, what is the only way out?',
          options: ['Block', 'Capture one attacker', 'Move the king'],
          answer: 2,
          explain: 'Only a king move can escape two checks at once.',
        },
      ],
    },
    {
      id: 's6-remove-defender',
      title: 'Removing the defender',
      summary: 'Take away the guard, then strike.',
      steps: [
        {
          type: 'learn',
          fen: '3q1rk1/5ppp/5n2/6BQ/8/8/2B2PPP/6K1 w - - 0 1',
          arrows: [
            { from: 'f6', to: 'h7', color: 'red' },
            { from: 'h5', to: 'h7', color: 'blue' },
          ],
          text: 'Your queen and bishop both aim at h7: Qxh7 would be mate. Only the knight on f6 defends h7. **Remove the defender** first! Then Black must spend a move stopping the mate, and something else falls.',
        },
        {
          type: 'move',
          fen: '3q1rk1/5ppp/5n2/6BQ/8/8/2B2PPP/6K1 w - - 0 1',
          goal: { kind: 'line', moves: ['g5f6', 'g7g6', 'f6d8'] },
          text: 'Remove the defender of h7. Black will block the mate with ...g6 and attack your queen, so look at what Black left behind!',
          hint: 'First take the knight that guards h7.',
          success: 'You lose your queen but take Black’s queen and a knight. Removing one defender won material.',
        },
      ],
    },
    {
      id: 's6-deflection',
      title: 'Deflection',
      summary: 'Pull a defender away from its job.',
      steps: [
        {
          type: 'learn',
          fen: '3r2k1/5ppp/8/3q4/8/1Q6/5PPP/4R1K1 w - - 0 1',
          text: 'Black’s rook has **two jobs**: it protects the queen on d5 and it guards the back rank. A piece with two jobs is **overloaded**. Give it a reason to leave one job: that is a **deflection**.',
        },
        {
          type: 'move',
          fen: '3r2k1/5ppp/8/3q4/8/1Q6/5PPP/4R1K1 w - - 0 1',
          goal: { kind: 'line', moves: ['b3d5', 'd8d5', 'e1e8'] },
          text: 'Deflect the rook from the back rank.',
          hint: 'Offer a queen trade the rook must answer.',
          success: 'The rook took the queen, and the back rank fell.',
        },
      ],
    },
    {
      id: 's6-decoy',
      title: 'The decoy',
      summary: 'Lure a piece onto a bad square.',
      steps: [
        {
          type: 'learn',
          text: 'A **decoy** forces an enemy piece onto a square where you can attack it, often with a fork. You give something first to win more after.',
        },
        {
          type: 'move',
          fen: '7k/6pp/1q6/4N3/8/8/5PPP/3R2K1 w - - 0 1',
          goal: { kind: 'line', moves: ['d1d8', 'b6d8', 'e5f7', 'h8g8', 'f7d8'] },
          text: 'Lure the queen to d8, then fork king and queen.',
          hint: 'A rook check on the back rank can only be answered one way.',
        },
      ],
    },
  ],
};
