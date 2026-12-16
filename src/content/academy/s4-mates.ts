import type { Section } from '../../training/types';

export const S4: Section = {
  id: 's4',
  number: 4,
  title: 'First Checkmates',
  icon: '👑',
  description: 'Queen mate, rook mate, the ladder, the back rank, and mate-in-one drills.',
  badge: 'Mate Maker',
  lessons: [
    {
      id: 's4-queen-mate',
      title: 'Queen and king',
      summary: 'Push the king to the edge, then mate.',
      steps: [
        {
          type: 'learn',
          fen: '8/8/8/3k4/8/8/2Q5/4K3 w - - 0 1',
          text: 'With a queen you can always win. Use the queen to **make the king’s box smaller**, a knight’s jump away, until the king is on the **edge**. Then bring your own king close and give mate.',
        },
        {
          type: 'learn',
          fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1',
          text: 'Careful near the end: always leave the king **one square to move**, or it is stalemate. Here Black has no move: draw!',
        },
        {
          type: 'move',
          fen: 'k7/8/1K6/8/8/8/8/7Q w - - 0 1',
          goal: { kind: 'mate' },
          text: 'Mate in one.',
          hint: 'Your king already guards a7 and b7. Attack the 8th rank.',
        },
        {
          type: 'move',
          fen: '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1',
          goal: { kind: 'mate' },
          text: 'Mate in one. Your king can protect the queen.',
          hint: 'Put the queen right next to the black king, where your king guards her.',
        },
      ],
    },
    {
      id: 's4-rook-mate',
      title: 'Rook and king',
      summary: 'The king helps the rook.',
      steps: [
        {
          type: 'learn',
          fen: '4k3/8/4K3/8/8/8/8/R7 w - - 0 1',
          text: 'A rook alone cannot mate, but **rook + king** can. Put your king **opposite** the enemy king, then the rook gives check along the edge.',
        },
        {
          type: 'move',
          fen: '4k3/8/4K3/8/8/8/8/R7 w - - 0 1',
          goal: { kind: 'mate' },
          text: 'Mate in one.',
          hint: 'Your king covers d7, e7 and f7.',
        },
        {
          type: 'move',
          fen: 'k7/8/1K6/8/8/8/8/7R w - - 0 1',
          goal: { kind: 'mate' },
          text: 'Mate in one.',
        },
      ],
    },
    {
      id: 's4-ladder',
      title: 'The ladder mate',
      summary: 'Two rooks walk the king to the edge.',
      steps: [
        {
          type: 'learn',
          fen: '8/8/8/8/3k4/8/R7/1R4K1 w - - 0 1',
          text: 'Two rooks mate without any help from the king. One rook cuts off a rank, the other gives check on the next rank, and they take turns, **like climbing a ladder**.',
        },
        {
          type: 'move',
          fen: '6k1/1R6/8/8/8/8/8/R5K1 w - - 0 1',
          goal: { kind: 'mate' },
          text: 'The rook on b7 already guards the 7th rank. Finish with mate in one.',
        },
        {
          type: 'quiz',
          text: 'In the ladder mate, what does the king do?',
          options: ['It must help', 'Nothing: the rooks mate alone'],
          answer: 1,
          explain: 'Two rooks are enough. Just keep them far from the enemy king so it cannot attack them.',
        },
      ],
    },
    {
      id: 's4-back-rank',
      title: 'The back-rank mate',
      summary: 'A king trapped by its own pawns.',
      steps: [
        {
          type: 'learn',
          fen: '6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1',
          text: 'A castled king behind three pawns has no escape square. A rook or queen on the **back rank** gives mate. This is one of the most common ways games end!',
        },
        { type: 'move', fen: '6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1', goal: { kind: 'mate' }, text: 'White to play: back-rank mate in one.' },
        { type: 'move', fen: '3r2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1', goal: { kind: 'mate' }, text: 'Now you are Black. Mate in one.' },
        {
          type: 'quiz',
          fen: '6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1',
          text: 'How can White protect against a back-rank mate in the future?',
          options: ['Move a pawn, like h3, to give the king an escape square', 'Move the king to the corner', 'Do nothing'],
          answer: 0,
          explain: 'A little "window" (called luft) such as h3 or g3 lets the king escape.',
        },
      ],
    },
    {
      id: 's4-mate-in-one',
      title: 'Mate-in-one drills',
      summary: 'Spot the finishing blow.',
      steps: [
        {
          type: 'move',
          play: 'f3 e5 g4',
          goal: { kind: 'mate' },
          text: 'Black to play. White has weakened the king badly. Mate in one!',
          hint: 'The queen can reach the h4–e1 diagonal.',
          success: 'Fool’s mate: the fastest checkmate in chess.',
        },
        {
          type: 'move',
          play: 'e4 e5 Bc4 Nc6 Qh5 Nf6',
          goal: { kind: 'mate' },
          text: 'White to play. Black missed the threat. Mate in one!',
          success: 'Scholar’s mate: queen and bishop attack f7 together.',
        },
        {
          type: 'move',
          fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1',
          goal: { kind: 'mate' },
          text: 'The black king is surrounded by its own pieces. Mate with the knight!',
          success: 'A smothered mate: the king is trapped by its own army.',
        },
        {
          type: 'move',
          play: 'e4 e5 Bc4 Nc6 Qf3 Nd4',
          goal: { kind: 'mate' },
          text: 'White to play. Mate in one.',
        },
      ],
    },
  ],
};
