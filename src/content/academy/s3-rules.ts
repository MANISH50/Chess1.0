import type { Section } from '../../training/types';

export const S3: Section = {
  id: 's3',
  number: 3,
  title: 'Special Rules',
  icon: '📜',
  description: 'Check, checkmate, stalemate, castling, en passant, promotion and draws.',
  badge: 'Rule Keeper',
  lessons: [
    {
      id: 's3-check',
      title: 'Capture and check',
      summary: 'Attacking the king.',
      steps: [
        {
          type: 'learn',
          fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1',
          text: 'You **capture** by moving onto an enemy piece: it leaves the board. You can never capture the king. When the king is attacked, we say it is in **check**.',
        },
        {
          type: 'move',
          fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1',
          goal: { kind: 'check' },
          engineCheck: false,
          text: 'Give check with your rook.',
          hint: 'The rook attacks along files and ranks. Which line leads to the king on e8?',
          success: 'Check! Now Black must deal with it.',
        },
        {
          type: 'quiz',
          text: 'Is it allowed to make a move that leaves your own king in check?',
          options: ['Yes', 'No'],
          answer: 1,
          explain: 'Never. Every move must leave your king safe.',
        },
      ],
    },
    {
      id: 's3-escape',
      title: 'Getting out of check',
      summary: 'Move, block or capture.',
      steps: [
        {
          type: 'learn',
          text: 'When you are in check you have three ways out: **move** the king, **block** the attack, or **capture** the attacker. Remember them as **M-B-C**.',
        },
        {
          type: 'move',
          fen: '4r2k/8/8/8/8/8/8/2B1K3 w - - 0 1',
          goal: { kind: 'any', moves: ['c1e3'] },
          engineCheck: false,
          text: 'Your king is in check from the rook. **Block** the check with your bishop.',
          hint: 'Put the bishop on the e-file, between the rook and the king.',
        },
        {
          type: 'move',
          fen: '7k/8/8/8/8/5n2/5PPP/6K1 w - - 0 1',
          goal: { kind: 'any', moves: ['g2f3'] },
          text: 'The knight gives check. **Capture** it!',
          hint: 'Pawns capture diagonally.',
        },
        {
          type: 'quiz',
          text: 'A knight gives check. Which way out never works?',
          options: ['Moving the king', 'Blocking', 'Capturing the knight'],
          answer: 1,
          explain: 'A knight jumps, so you cannot block it.',
        },
      ],
    },
    {
      id: 's3-checkmate',
      title: 'Checkmate',
      summary: 'Check with no way out wins the game.',
      steps: [
        {
          type: 'learn',
          fen: 'R6k/6pp/8/8/8/8/8/6K1 b - - 0 1',
          text: '**Checkmate** is check with no way out: the king cannot move, the check cannot be blocked, and the attacker cannot be captured. Checkmate **wins the game**.',
        },
        {
          type: 'move',
          fen: '7k/6pp/8/8/8/8/8/R5K1 w - - 0 1',
          goal: { kind: 'mate' },
          text: 'Give checkmate in one move.',
          hint: 'Black’s own pawns stop the king from moving up.',
          success: 'Checkmate! This is called a back-rank mate.',
        },
        {
          type: 'quiz',
          text: 'What is the goal of chess?',
          options: ['Capture all pieces', 'Checkmate the king', 'Reach the other side'],
          answer: 1,
          explain: 'You win by checkmate, even with fewer pieces.',
        },
      ],
    },
    {
      id: 's3-stalemate',
      title: 'Stalemate',
      summary: 'No legal move and not in check: a draw.',
      steps: [
        {
          type: 'learn',
          fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1',
          text: 'Black to move. The king is **not in check**, but every square around it is attacked, and Black has no other piece. That is **stalemate**, and stalemate is a **draw**.',
        },
        {
          type: 'quiz',
          fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1',
          text: 'Black to move. What is this?',
          options: ['Checkmate', 'Stalemate', 'Check'],
          answer: 1,
          explain: 'No check and no legal move: stalemate.',
        },
        {
          type: 'move',
          fen: '7k/8/6K1/8/8/8/8/5Q2 w - - 0 1',
          goal: { kind: 'mate' },
          text: 'White is far ahead. Give **checkmate**, not stalemate!',
          hint: 'Check the king along the 8th rank.',
          success: 'Checkmate! When you are winning, always make sure the opponent still has a move.',
        },
      ],
    },
    {
      id: 's3-castling',
      title: 'Castling',
      summary: 'The king’s special move.',
      steps: [
        {
          type: 'learn',
          fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1',
          arrows: [
            { from: 'e1', to: 'g1', color: 'green' },
            { from: 'h1', to: 'f1', color: 'blue' },
          ],
          text: '**Castling** moves the king two squares toward a rook, and the rook jumps to the other side of the king. It is the only move where two pieces move.',
        },
        {
          type: 'learn',
          text: 'You may castle only if: the king and that rook **have not moved**, the squares between them are **empty**, and the king is **not in check**, does not pass through an attacked square and does not land in check.',
        },
        {
          type: 'move',
          fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1',
          goal: { kind: 'any', moves: ['e1g1'] },
          engineCheck: false,
          text: 'Castle on the **king side** (short castling): move the king two squares toward the h1 rook.',
        },
        {
          type: 'move',
          fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1',
          goal: { kind: 'any', moves: ['e1c1'] },
          engineCheck: false,
          text: 'Now castle on the **queen side** (long castling).',
        },
        {
          type: 'quiz',
          text: 'Can you castle to get out of check?',
          options: ['Yes', 'No'],
          answer: 1,
          explain: 'Castling is not allowed while you are in check.',
        },
      ],
    },
    {
      id: 's3-en-passant',
      title: 'En passant',
      summary: 'A special pawn capture.',
      steps: [
        {
          type: 'learn',
          play: 'e4 a6 e5 d5',
          arrows: [{ from: 'e5', to: 'd6', color: 'green' }],
          text: 'Black’s pawn just jumped two squares, from d7 to d5, landing **beside** your pawn on e5. Right now, and only now, your pawn may take it **as if it had moved one square**: e5 takes on d6. This is **en passant** ("in passing").',
        },
        {
          type: 'move',
          play: 'e4 a6 e5 d5',
          goal: { kind: 'any', moves: ['e5d6'] },
          engineCheck: false,
          text: 'Capture the d5 pawn en passant.',
          hint: 'Move your e5 pawn diagonally to d6.',
        },
        {
          type: 'quiz',
          text: 'When can you capture en passant?',
          options: ['Any time later', 'Only on the very next move', 'Only with a knight'],
          answer: 1,
          explain: 'If you wait one move, the chance is gone.',
        },
      ],
    },
    {
      id: 's3-promotion',
      title: 'Promotion',
      summary: 'A pawn on the last rank becomes a new piece.',
      steps: [
        {
          type: 'learn',
          fen: '8/4P2k/8/8/8/8/8/K7 w - - 0 1',
          text: 'When a pawn reaches the **last rank**, it **promotes**: it becomes a queen, rook, bishop or knight. Almost always you choose a **queen**.',
        },
        {
          type: 'move',
          fen: '8/4P2k/8/8/8/8/8/K7 w - - 0 1',
          goal: { kind: 'any', moves: ['e7e8q'] },
          text: 'Push the pawn and promote it to a **queen**.',
          success: 'A new queen! Pawns are small, but they can grow up.',
        },
      ],
    },
    {
      id: 's3-draws',
      title: 'Draws',
      summary: 'When nobody wins.',
      steps: [
        {
          type: 'learn',
          text: 'A game is a **draw** when: there is **stalemate**; the same position happens **three times**; **50 moves** pass with no capture and no pawn move; neither side has enough pieces to checkmate; or both players **agree**.',
        },
        {
          type: 'quiz',
          fen: '8/8/4k3/8/8/3K4/8/8 w - - 0 1',
          text: 'Only the two kings are left. What happens?',
          options: ['White wins', 'Draw', 'The game goes on'],
          answer: 1,
          explain: 'A king can never checkmate a king. Not enough material: draw.',
        },
        {
          type: 'quiz',
          text: 'White has a king and one bishop, Black only a king. What is the result?',
          options: ['White can win', 'Draw'],
          answer: 1,
          explain: 'A lone bishop (or knight) cannot force checkmate, so the game is a draw.',
        },
      ],
    },
  ],
};
