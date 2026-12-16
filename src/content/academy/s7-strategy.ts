import type { Section } from '../../training/types';

export const S7: Section = {
  id: 's7',
  number: 7,
  title: 'Middlegame Strategy',
  icon: '🧠',
  description: 'Pawn structure, outposts, open files, good and bad bishops, king safety and plans.',
  badge: 'Strategist',
  lessons: [
    {
      id: 's7-pawns',
      title: 'Pawn structure',
      summary: 'Passed, isolated and doubled pawns.',
      steps: [
        {
          type: 'learn',
          fen: '4k3/pp4pp/8/3P4/8/8/PP4PP/4K3 w - - 0 1',
          marks: [{ square: 'd5', kind: 'focus' }],
          text: 'A **passed pawn** has no enemy pawns in front of it or on the files next to it. Nothing can stop it with a pawn, so it can run to promotion. "Passed pawns must be pushed!"',
        },
        { type: 'squares', fen: '4k3/pp4pp/8/3P4/8/8/PP4PP/4K3 w - - 0 1', answer: ['d5'], text: 'Click White’s **passed pawn**.' },
        {
          type: 'learn',
          fen: '4k3/pp4pp/8/8/8/2P5/2P2PPP/4K3 w - - 0 1',
          text: '**Doubled pawns** stand on the same file and cannot protect each other. An **isolated pawn** has no friendly pawns on the files next to it. Both are weaknesses your opponent can attack.',
        },
        { type: 'squares', fen: '4k3/pp4pp/8/8/8/2P5/2P2PPP/4K3 w - - 0 1', answer: ['c2', 'c3'], text: 'Click White’s **doubled pawns**.' },
      ],
    },
    {
      id: 's7-outposts',
      title: 'Outposts',
      summary: 'A safe home for a knight.',
      steps: [
        {
          type: 'learn',
          fen: 'r4rk1/pp3ppp/3p4/2pNp3/2P1P3/8/PP3PPP/R4RK1 w - - 0 1',
          marks: [{ square: 'd5', kind: 'focus' }],
          text: 'An **outpost** is a square in the enemy half that no enemy pawn can attack. A knight there, protected by a pawn, is a monster: it attacks deep into the enemy camp and can never be chased away by a pawn.',
        },
        {
          type: 'quiz',
          fen: 'r4rk1/pp3ppp/3p4/2pNp3/2P1P3/8/PP3PPP/R4RK1 w - - 0 1',
          text: 'Why is d5 a strong square for the white knight?',
          options: ['No black pawn can attack it', 'It is in the corner', 'It attacks the king'],
          answer: 0,
          explain: 'Black’s c- and e-pawns have moved past d5, so no pawn can ever kick the knight out.',
        },
      ],
    },
    {
      id: 's7-open-files',
      title: 'Open files',
      summary: 'Rooks love open files.',
      steps: [
        {
          type: 'learn',
          text: 'An **open file** has no pawns on it. Rooks are strongest there: they can travel all the way into the enemy position, often to the 7th rank.',
        },
        {
          type: 'quiz',
          fen: '4r1k1/pp3ppp/2p5/8/8/2P5/PP3PPP/R5K1 w - - 0 1',
          text: 'Where should White’s rook go?',
          options: ['d1 or e1, onto an open file', 'Stay on a1', 'b1'],
          answer: 0,
          explain: 'The d- and e-files are open. Black’s rook already owns the e-file, so challenge it, or take the d-file.',
        },
      ],
    },
    {
      id: 's7-bishops',
      title: 'Good and bad bishops',
      summary: 'Pawns on your bishop’s colour block it.',
      steps: [
        {
          type: 'learn',
          fen: '4k3/8/8/2p1p3/2P1P3/3B4/8/4K3 w - - 0 1',
          text: 'A **bad bishop** is blocked by its own pawns on the same colour squares. A **good bishop** moves freely because its pawns stand on the other colour. Put your pawns on the opposite colour to your bishop.',
        },
        {
          type: 'quiz',
          fen: '4k3/8/8/2p1p3/2P1P3/3B4/8/4K3 w - - 0 1',
          text: 'Is the white bishop good or bad here?',
          options: ['Good', 'Bad'],
          answer: 1,
          explain: 'White’s pawns on c4 and e4 stand on light squares, the same as the bishop, and block it.',
        },
      ],
    },
    {
      id: 's7-king-safety',
      title: 'King safety',
      summary: 'Keep the pawns in front of your king.',
      steps: [
        {
          type: 'learn',
          fen: 'r4rk1/ppp2ppp/8/8/8/8/PPP2PPP/R4RK1 w - - 0 1',
          text: 'After castling, the three pawns in front of your king are its **shield**. Each pawn move there makes holes that enemy pieces can use. Move them only for a good reason.',
        },
        {
          type: 'quiz',
          fen: 'r4rk1/ppp2ppp/8/8/8/8/PPP2PPP/R4RK1 w - - 0 1',
          text: 'Which move weakens White’s king the most?',
          options: ['g4', 'a3', 'c3'],
          answer: 0,
          explain: 'g4 tears open the shield and leaves holes on f4 and h4.',
        },
      ],
    },
    {
      id: 's7-plan',
      title: 'Making a plan',
      summary: 'What to do when there is no tactic.',
      steps: [
        {
          type: 'learn',
          text: 'When there is no tactic, make a **plan** in three questions: **1.** Which of my pieces is the **worst**? Improve it. **2.** What is the opponent’s **weakness**? Attack it. **3.** What does the opponent **want**? Stop it.',
        },
        {
          type: 'quiz',
          text: 'Your knight is stuck on the edge and does nothing. What is a good plan?',
          options: ['Bring it to a central outpost', 'Leave it, it is fine', 'Trade your queen'],
          answer: 0,
          explain: 'Improving your worst piece is one of the simplest, strongest plans.',
        },
        {
          type: 'quiz',
          text: 'You are ahead by a piece. What should you trade?',
          options: ['Pieces', 'Pawns', 'Nothing'],
          answer: 0,
          explain: 'When ahead, trade pieces, not pawns. Fewer pieces make your extra piece count more.',
        },
      ],
    },
  ],
};
