import type { Section } from '../../training/types';

const EMPTY = '8/8/8/8/8/8/8/8 w - - 0 1';

export const S1: Section = {
  id: 's1',
  number: 1,
  title: 'Meet the Board',
  icon: '🏁',
  description: 'Squares, coordinates, where the pieces start and what they are worth.',
  badge: 'Board Explorer',
  lessons: [
    {
      id: 's1-board',
      title: 'The chessboard',
      summary: '64 squares, and which corner is light.',
      steps: [
        {
          type: 'learn',
          fen: EMPTY,
          text: 'Chess is played on a board of **64 squares**: 8 rows of 8, light and dark one after the other. White sits at the bottom, Black at the top.',
        },
        {
          type: 'learn',
          fen: EMPTY,
          marks: [{ square: 'h1', kind: 'focus' }],
          text: 'Turn the board so that each player has a **light square in the bottom-right corner**. Remember: "light on the right".',
        },
        { type: 'squares', fen: EMPTY, answer: ['h1'], text: 'Click the bottom-right corner square for White.' },
        {
          type: 'quiz',
          text: 'How many squares are on a chessboard?',
          options: ['32', '64', '100'],
          answer: 1,
          explain: '8 rows × 8 columns = 64 squares.',
        },
      ],
    },
    {
      id: 's1-coordinates',
      title: 'Files, ranks and coordinates',
      summary: 'Every square has a name like e4.',
      steps: [
        {
          type: 'learn',
          fen: EMPTY,
          marks: ['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8'].map((s) => ({ square: s as 'e1', kind: 'focus' as const })),
          text: 'The columns are called **files** and have letters **a to h**. This is the e-file.',
        },
        {
          type: 'learn',
          fen: EMPTY,
          marks: ['a4', 'b4', 'c4', 'd4', 'e4', 'f4', 'g4', 'h4'].map((s) => ({ square: s as 'a4', kind: 'focus' as const })),
          text: 'The rows are called **ranks** and have numbers **1 to 8**. This is the 4th rank. A square is named by its file and then its rank: where they meet is **e4**.',
        },
        { type: 'squares', fen: EMPTY, answer: ['e4'], text: 'Click the square **e4**.' },
        { type: 'squares', fen: EMPTY, answer: ['b7'], text: 'Click the square **b7**.' },
        { type: 'squares', fen: EMPTY, answer: ['a1', 'h8'], text: 'Click **a1** and **h8**, the two corners on the long light-to-dark diagonal.' },
        {
          type: 'quiz',
          text: 'Which square is in White’s bottom-left corner?',
          options: ['h1', 'a1', 'a8'],
          answer: 1,
          explain: 'Files start at "a" on White’s left, and ranks start at 1 on White’s side, so the corner is a1.',
        },
      ],
    },
    {
      id: 's1-setup',
      title: 'Setting up the pieces',
      summary: 'Where every piece starts.',
      steps: [
        {
          type: 'learn',
          fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
          text: 'This is how every game starts. Pawns fill the 2nd and 7th ranks. Behind them, from the corners in: **rook, knight, bishop**, then the **queen and king** in the middle.',
        },
        {
          type: 'learn',
          marks: [
            { square: 'd1', kind: 'focus' },
            { square: 'd8', kind: 'focus' },
          ],
          text: 'The **queen goes on her own colour**: the white queen on the light square d1, the black queen on the dark square d8. The kings stand next to them on e1 and e8.',
        },
        { type: 'squares', answer: ['e1'], text: 'Click the **white king**.' },
        { type: 'squares', answer: ['b8', 'g8'], text: 'Click both **black knights**.' },
        {
          type: 'quiz',
          text: 'Where does the white queen start?',
          options: ['e1', 'd1', 'c1'],
          answer: 1,
          explain: 'Queen on her own colour: d1 is a light square.',
        },
      ],
    },
    {
      id: 's1-values',
      title: 'What the pieces are worth',
      summary: 'Pawn 1, knight 3, bishop 3, rook 5, queen 9.',
      steps: [
        {
          type: 'learn',
          fen: '8/8/8/8/1PNBRQK1/8/8/8 w - - 0 1',
          text: 'Pieces have points, so you can tell a good trade from a bad one: **pawn 1, knight 3, bishop 3, rook 5, queen 9**. The king has no points, because losing it loses the game.',
        },
        {
          type: 'quiz',
          text: 'Which is worth more?',
          options: ['A rook', 'A knight', 'They are equal'],
          answer: 0,
          explain: 'A rook is worth 5, a knight 3.',
        },
        {
          type: 'quiz',
          text: 'You can give your bishop to take your opponent’s queen. Is that a good trade?',
          options: ['Yes', 'No'],
          answer: 0,
          explain: 'You give 3 points and get 9. Always count before you trade!',
        },
        {
          type: 'quiz',
          text: 'Which side has more points: two rooks, or one queen?',
          options: ['Two rooks', 'One queen', 'Equal'],
          answer: 0,
          explain: 'Two rooks are 5 + 5 = 10, a queen is 9.',
        },
      ],
    },
  ],
};
