import type { Section } from '../../training/types';

export const S8: Section = {
  id: 's8',
  number: 8,
  title: 'Endgames',
  icon: '🏆',
  description: 'King and pawn, opposition, the square of the pawn, rook endings and the active king.',
  badge: 'Endgame Expert',
  lessons: [
    {
      id: 's8-active-king',
      title: 'The active king',
      summary: 'In the endgame, the king is a fighter.',
      steps: [
        {
          type: 'learn',
          fen: '8/5k2/8/8/8/8/2K5/8 w - - 0 1',
          text: 'In the middlegame the king hides. In the **endgame**, with the queens gone, it becomes a strong piece. Bring it **to the centre** and into the fight.',
        },
        {
          type: 'quiz',
          text: 'Queens are traded and few pieces are left. Where does your king belong?',
          options: ['In the corner', 'In the centre'],
          answer: 1,
          explain: 'There is little danger now, and a central king supports pawns and attacks weaknesses.',
        },
      ],
    },
    {
      id: 's8-square',
      title: 'The square of the pawn',
      summary: 'Can the king catch the pawn?',
      steps: [
        {
          type: 'learn',
          fen: '8/8/8/8/P7/8/8/4k3 b - - 0 1',
          marks: (['a4', 'b4', 'c4', 'd4', 'a8', 'b8', 'c8', 'd8', 'a5', 'a6', 'a7', 'd5', 'd6', 'd7'] as const).map((s) => ({
            square: s,
            kind: 'focus' as const,
          })),
          text: 'Draw a square from the pawn to its promotion rank. If the defending king can **step into the square**, it catches the pawn. If not, the pawn promotes.',
        },
        {
          type: 'quiz',
          fen: '8/8/8/8/P7/8/8/4k3 b - - 0 1',
          text: 'Black to move. Can the king catch the pawn?',
          options: ['Yes', 'No'],
          answer: 1,
          explain: 'The best the king can reach is d2, which is outside the square a4–d4–d8–a8.',
        },
        {
          type: 'quiz',
          fen: '8/8/8/4k3/P7/8/8/8 b - - 0 1',
          text: 'And now? Black to move.',
          options: ['Yes', 'No'],
          answer: 0,
          explain: 'Kd5 steps into the square, and the king catches the pawn in time.',
        },
      ],
    },
    {
      id: 's8-king-pawn',
      title: 'King and pawn',
      summary: 'The king leads, the pawn follows.',
      steps: [
        {
          type: 'learn',
          fen: '8/8/4k3/8/4K3/8/4P3/8 w - - 0 1',
          text: 'With king and pawn against king, put your **king in front of the pawn**. The pawn alone cannot get through; the king clears the way.',
        },
        {
          type: 'quiz',
          text: 'Where should your king be, compared to your pawn?',
          options: ['In front of it', 'Behind it'],
          answer: 0,
          explain: 'The king in front pushes the enemy king away from the promotion square.',
        },
      ],
    },
    {
      id: 's8-opposition',
      title: 'The opposition',
      summary: 'Kings face to face: whoever must move loses ground.',
      steps: [
        {
          type: 'learn',
          fen: '8/8/4k3/8/4K3/8/4P3/8 w - - 0 1',
          text: 'Kings that face each other with one square between them are in **opposition**. Neither may step forward, so the side **to move** must give way. You want your opponent to move!',
        },
        {
          type: 'move',
          fen: '8/8/4k3/8/4K3/8/4P3/8 w - - 0 1',
          goal: { kind: 'any', moves: ['e2e3'] },
          text: 'White to move would have to give way. Use a **spare pawn move** to pass the turn to Black.',
          hint: 'Your pawn can take one small step.',
          success: 'Now Black must give way, and your king marches in.',
        },
      ],
    },
    {
      id: 's8-rook-endings',
      title: 'Rook endings: Lucena and Philidor',
      summary: 'The two positions every player should know.',
      steps: [
        {
          type: 'learn',
          fen: '1K1k4/1P6/8/8/8/8/r7/5R2 w - - 0 1',
          text: '**Lucena position** (winning): your king is in front of your pawn on the 7th rank. Check the enemy king away, then bring your rook to the 4th rank to **build a bridge** that blocks the checks.',
        },
        {
          type: 'learn',
          fen: '4k3/8/r7/3PK3/8/8/8/7R b - - 0 1',
          text: '**Philidor position** (drawing): the defender keeps the rook on the **6th rank** (its 3rd) so the enemy king cannot come forward. When the pawn moves to the 6th, the rook drops back to give checks from behind.',
        },
        {
          type: 'quiz',
          text: 'Defending a rook ending with the Philidor method, where does your rook go first?',
          options: ['On the 3rd rank in front of your king', 'Behind the enemy pawn right away', 'In the corner'],
          answer: 0,
          explain: 'The rook on that rank keeps the enemy king out. Only when the pawn advances does it go behind to check.',
        },
      ],
    },
  ],
};
