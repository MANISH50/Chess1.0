import type { Section } from '../../training/types';

export const S2: Section = {
  id: 's2',
  number: 2,
  title: 'How Pieces Move',
  icon: '♞',
  description: 'One lesson per piece, with "collect the stars" games.',
  badge: 'Piece Master',
  lessons: [
    {
      id: 's2-rook',
      title: 'The rook',
      summary: 'Straight lines, as far as it likes.',
      steps: [
        {
          type: 'learn',
          fen: '8/8/8/8/3R4/8/8/8 w - - 0 1',
          arrows: [
            { from: 'd4', to: 'd8', color: 'green' },
            { from: 'd4', to: 'd1', color: 'green' },
            { from: 'd4', to: 'a4', color: 'green' },
            { from: 'd4', to: 'h4', color: 'green' },
          ],
          text: 'The **rook** moves in straight lines: up, down, left or right, as many squares as it likes. It cannot jump over pieces.',
        },
        { type: 'squares', fen: '8/8/8/8/3R4/8/8/8 w - - 0 1', movesOf: 'd4', text: 'Click **every square** the rook can move to.' },
        {
          type: 'stars',
          fen: '8/8/8/8/8/8/8/R7 w - - 0 1',
          stars: ['a5', 'e5', 'e8'],
          par: 3,
          text: 'Collect all the stars with the rook.',
        },
        {
          type: 'quiz',
          fen: '8/8/8/8/3R1p2/8/8/8 w - - 0 1',
          text: 'Can the rook on d4 reach h4?',
          options: ['Yes', 'No, the pawn on f4 is in the way'],
          answer: 1,
          explain: 'A rook cannot jump. It could capture the pawn on f4, but it cannot go past it.',
        },
      ],
    },
    {
      id: 's2-bishop',
      title: 'The bishop',
      summary: 'Diagonals, and always the same colour.',
      steps: [
        {
          type: 'learn',
          fen: '8/8/8/8/3B4/8/8/8 w - - 0 1',
          arrows: [
            { from: 'd4', to: 'a7', color: 'green' },
            { from: 'd4', to: 'h8', color: 'green' },
            { from: 'd4', to: 'a1', color: 'green' },
            { from: 'd4', to: 'g1', color: 'green' },
          ],
          text: 'The **bishop** moves diagonally, as far as it likes. A bishop always stays on squares of **one colour**.',
        },
        { type: 'squares', fen: '8/8/8/8/3B4/8/8/8 w - - 0 1', movesOf: 'd4', text: 'Click every square the bishop can move to.' },
        {
          type: 'stars',
          fen: '8/8/8/8/8/8/8/2B5 w - - 0 1',
          stars: ['e3', 'g5', 'd8'],
          par: 3,
          text: 'Collect the stars with the bishop.',
        },
        {
          type: 'quiz',
          text: 'A bishop starts on a dark square. Can it ever reach a light square?',
          options: ['Yes', 'No'],
          answer: 1,
          explain: 'Moving diagonally never changes the colour of the square.',
        },
      ],
    },
    {
      id: 's2-queen',
      title: 'The queen',
      summary: 'Rook + bishop: the strongest piece.',
      steps: [
        {
          type: 'learn',
          fen: '8/8/8/8/3Q4/8/8/8 w - - 0 1',
          text: 'The **queen** moves like a rook **and** a bishop: straight or diagonal, as far as she likes. That makes her the strongest piece.',
        },
        { type: 'squares', fen: '8/8/8/8/3Q4/8/8/8 w - - 0 1', movesOf: 'd4', text: 'Click every square the queen can move to. (There are lots!)' },
        {
          type: 'stars',
          fen: '8/8/8/8/8/8/8/3Q4 w - - 0 1',
          stars: ['d5', 'h5', 'e8'],
          par: 3,
          text: 'Collect the stars with the queen.',
        },
      ],
    },
    {
      id: 's2-knight',
      title: 'The knight',
      summary: 'The L-shaped jumper.',
      steps: [
        {
          type: 'learn',
          fen: '8/8/8/8/3N4/8/8/8 w - - 0 1',
          arrows: [
            { from: 'd4', to: 'e6', color: 'green' },
            { from: 'd4', to: 'f5', color: 'green' },
            { from: 'd4', to: 'b3', color: 'green' },
          ],
          text: 'The **knight** moves in an **L**: two squares one way, then one square to the side. It is the only piece that can **jump over** other pieces.',
        },
        { type: 'squares', fen: '8/8/8/8/3N4/8/8/8 w - - 0 1', movesOf: 'd4', text: 'Click every square the knight can jump to.' },
        {
          type: 'stars',
          fen: '8/8/8/8/8/8/8/1N6 w - - 0 1',
          stars: ['c3', 'e4', 'f6'],
          par: 3,
          text: 'Collect the stars with the knight.',
        },
        {
          type: 'quiz',
          fen: '8/8/8/8/2PPP3/2PNP3/2PPP3/8 w - - 0 1',
          text: 'The knight is surrounded by its own pawns. Can it still move?',
          options: ['Yes, it jumps over them', 'No, it is trapped'],
          answer: 0,
          explain: 'Knights jump. Pieces in between do not stop them.',
        },
      ],
    },
    {
      id: 's2-king',
      title: 'The king',
      summary: 'One step in any direction.',
      steps: [
        {
          type: 'learn',
          fen: '8/8/8/8/3K4/8/8/8 w - - 0 1',
          text: 'The **king** moves one square in any direction. He is slow, but he is the most important piece: protect him!',
        },
        { type: 'squares', fen: '8/8/8/8/3K4/8/8/8 w - - 0 1', movesOf: 'd4', text: 'Click every square the king can step to.' },
        {
          type: 'stars',
          fen: '8/8/8/8/8/8/8/4K3 w - - 0 1',
          stars: ['e2', 'f3', 'g4'],
          par: 3,
          text: 'Walk the king to all the stars.',
        },
      ],
    },
    {
      id: 's2-pawn',
      title: 'The pawn',
      summary: 'Forward one (or two), captures diagonally.',
      steps: [
        {
          type: 'learn',
          fen: '8/8/8/8/8/8/4P3/8 w - - 0 1',
          arrows: [{ from: 'e2', to: 'e4', color: 'green' }],
          text: 'The **pawn** moves straight forward one square. On its **first move** it may go **two** squares. It never moves backwards.',
        },
        {
          type: 'learn',
          fen: '8/8/8/3n1p2/4P3/8/8/8 w - - 0 1',
          arrows: [
            { from: 'e4', to: 'd5', color: 'red' },
            { from: 'e4', to: 'f5', color: 'red' },
          ],
          text: 'Pawns **capture diagonally**, one square forward. This pawn can take the knight on d5 or the pawn on f5.',
        },
        {
          type: 'stars',
          fen: '8/8/8/8/8/8/4P3/8 w - - 0 1',
          stars: ['e4', 'e6'],
          par: 3,
          text: 'Collect the stars with the pawn. Use the double step!',
        },
        {
          type: 'move',
          fen: '8/8/8/3n4/4P3/8/8/8 w - - 0 1',
          goal: { kind: 'any', moves: ['e4d5'] },
          engineCheck: false,
          text: 'Capture the knight with the pawn.',
          success: 'Pawns capture diagonally. A pawn for a knight: great trade!',
        },
        {
          type: 'quiz',
          fen: '8/8/8/4p3/4P3/8/8/8 w - - 0 1',
          text: 'Can the white pawn on e4 move?',
          options: ['Yes, it captures e5', 'No, it is blocked'],
          answer: 1,
          explain: 'Pawns capture diagonally, not straight ahead. A pawn in front blocks it.',
        },
      ],
    },
  ],
};
