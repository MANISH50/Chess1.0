import type { Section } from '../../training/types';

export const S5: Section = {
  id: 's5',
  number: 5,
  title: 'Opening Principles',
  icon: '🚀',
  description: 'Centre, development, castling, the early queen, and four beginner openings.',
  badge: 'Opening Expert',
  lessons: [
    {
      id: 's5-centre',
      title: 'Control the centre',
      summary: 'The four middle squares matter most.',
      steps: [
        {
          type: 'learn',
          marks: [
            { square: 'd4', kind: 'focus' },
            { square: 'e4', kind: 'focus' },
            { square: 'd5', kind: 'focus' },
            { square: 'e5', kind: 'focus' },
          ],
          text: 'The **centre** squares d4, e4, d5 and e5 are the most important. Pieces in the centre reach more squares, and pawns in the centre push the enemy pieces back.',
        },
        {
          type: 'move',
          goal: { kind: 'any', moves: ['e2e4', 'd2d4'] },
          text: 'Make a first move that puts a pawn in the centre.',
          success: 'A great start: the pawn claims the centre and opens lines for your pieces.',
        },
        {
          type: 'quiz',
          text: 'Which first move does the least for the centre?',
          options: ['1. e4', '1. d4', '1. h4'],
          answer: 2,
          explain: 'A pawn on the edge does nothing for the centre.',
        },
      ],
    },
    {
      id: 's5-develop',
      title: 'Develop your pieces',
      summary: 'Knights and bishops out early.',
      steps: [
        {
          type: 'learn',
          play: 'e4 e5 Nf3 Nc6 Bc4 Bc5',
          text: '**Developing** means bringing your knights and bishops off the back rank, toward the centre. Try to move each piece once before you move one twice.',
        },
        {
          type: 'move',
          play: 'e4 e5',
          goal: { kind: 'any', moves: ['g1f3', 'b1c3', 'f1c4'] },
          text: 'Develop a knight or a bishop.',
        },
        {
          type: 'quiz',
          play: 'e4 e5',
          text: 'Which knight move is better?',
          options: ['Nf3', 'Nh3'],
          answer: 0,
          explain: '"A knight on the rim is dim": on the edge it controls fewer squares.',
          arrows: [
            { from: 'g1', to: 'f3', color: 'green' },
            { from: 'g1', to: 'h3', color: 'red' },
          ],
        },
      ],
    },
    {
      id: 's5-castle',
      title: 'Castle early',
      summary: 'King safe, rook active.',
      steps: [
        {
          type: 'learn',
          text: 'Once your knight and bishop are out, **castle**. Your king hides behind pawns, and your rook comes toward the centre.',
        },
        {
          type: 'move',
          play: 'e4 e5 Nf3 Nc6 Bc4 Bc5',
          goal: { kind: 'any', moves: ['e1g1'] },
          text: 'Your pieces are developed. Make your king safe.',
          success: 'Castled! Your king is safe and your rook is ready.',
        },
      ],
    },
    {
      id: 's5-early-queen',
      title: 'The early queen (and Scholar’s mate)',
      summary: 'Why not to rush the queen, and how to stop the trap.',
      steps: [
        {
          type: 'learn',
          play: 'e4 e5 Qh5',
          text: 'Bringing the **queen out early** is tempting, but the opponent can attack her with smaller pieces and gain time. Beginners often use her for a quick trap: **Scholar’s mate** on f7.',
        },
        {
          type: 'move',
          play: 'e4 e5 Bc4 Nc6 Qh5',
          goal: { kind: 'any', moves: ['g7g6', 'd8e7', 'd8f6'] },
          text: 'You are Black. White threatens **Qxf7 mate**. Defend!',
          hint: 'Block the queen’s line to f7, or protect f7 with your queen.',
          success: 'Saved! Now develop your pieces and use the attacks on White’s queen to gain time.',
        },
        {
          type: 'quiz',
          text: 'Why is an early queen move often bad?',
          options: ['The queen can be chased and you lose time', 'The queen is weak', 'It is against the rules'],
          answer: 0,
          explain: 'Every time she runs away, your opponent develops another piece.',
        },
      ],
    },
    {
      id: 's5-openings',
      title: 'Four beginner openings',
      summary: 'Italian, London, Queen’s Gambit and Sicilian, by their ideas.',
      steps: [
        {
          type: 'learn',
          play: 'e4 e5 Nf3 Nc6 Bc4',
          text: '**Italian Game** (1.e4 e5 2.Nf3 Nc6 3.Bc4): quick development, the bishop aims at f7, and White castles fast.',
        },
        {
          type: 'learn',
          play: 'd4 d5 Bf4',
          text: '**London System** (1.d4 and 2.Bf4): a calm, solid set-up. The bishop goes out before e3 so it is not shut in.',
        },
        {
          type: 'learn',
          play: 'd4 d5 c4',
          text: '**Queen’s Gambit** (1.d4 d5 2.c4): White offers a side pawn to win the centre. If Black takes it, White gets e4 in.',
        },
        {
          type: 'learn',
          play: 'e4 c5',
          text: '**Sicilian Defence** (1.e4 c5): Black fights for d4 from the side, so the position becomes unbalanced and full of chances for both sides.',
        },
        {
          type: 'quiz',
          play: 'd4 d5 c4',
          text: 'What is this opening called?',
          options: ['Italian Game', 'Queen’s Gambit', 'Sicilian Defence'],
          answer: 1,
          explain: '1.d4 d5 2.c4: White "gambits" the c-pawn.',
        },
        {
          type: 'quiz',
          play: 'e4 c5',
          text: 'And this one?',
          options: ['London System', 'Sicilian Defence', 'Italian Game'],
          answer: 1,
          explain: '1.e4 c5 is the Sicilian Defence, the most popular reply to 1.e4.',
        },
      ],
    },
  ],
};
