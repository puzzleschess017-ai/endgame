// The text of /blindfold/guide: how to learn blindfold chess, step by step. The page (pages/BlindfoldGuidePage.tsx)
// and the HTML the server sends (server/prerender.ts) are both built from this, so they say the same thing.

export interface GuideSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  /** A link under the section: where to practise it on this site. */
  link?: { href: string; label: string };
}

export const BLINDFOLD_GUIDE = {
  title: 'How to Play Blindfold Chess: A Step-by-Step Guide',
  intro: [
    'Blindfold chess means playing without seeing the board: you hold the position in your head and say or type the moves. It sounds like a trick for grandmasters, but it can be learned in small steps, and it makes you better at normal chess too.',
    'This guide goes from the first step (knowing the squares) to whole blindfold games, with an exercise for every step that you can do right here, for free.',
  ],
  sections: [
    {
      heading: 'Why learn blindfold chess?',
      paragraphs: [
        'When you calculate a line in a normal game, the pieces on the board stay where they are, and you have to see in your head where they go. Blindfold training is exactly that skill, trained on purpose. Players who practise it find it easier to calculate longer lines, to keep track of the position after a series of captures, and to spot tactics a few moves deep.',
      ],
    },
    {
      heading: 'Step 1: Know every square without thinking',
      paragraphs: [
        'You cannot picture a move like Nf3 if f3 is not a clear place in your head. First learn the names of the squares and their colours: e4 is light, d4 is dark, a1 is always dark. Say the squares of a diagonal or a knight move aloud until it comes without counting.',
      ],
      link: { href: '/coordinates', label: 'Practise with the Coordinates Trainer' },
    },
    {
      heading: 'Step 2: Simple drills with no board at all',
      paragraphs: ['Before whole positions, train the small questions a blindfold player answers all the time:'],
      bullets: [
        'What colour is this square?',
        'Are these two squares on the same diagonal?',
        'How many moves does a knight need from b1 to f7?',
        'Is the king in check from this rook, or is a piece in the way?',
      ],
      link: { href: '/blindfold/drills', label: 'Open the blindfold drills' },
    },
    {
      heading: 'Step 3: Small positions, mate in one',
      paragraphs: [
        'Now look at a real position with just a few pieces for 10 or 15 seconds, then let the pieces vanish and find the checkmate. Start with 6 pieces and plenty of time. When you get most of them right, add pieces or shorten the time.',
      ],
      link: { href: '/blindfold/tactics', label: 'Start blindfold mate in 1' },
    },
    {
      heading: 'Step 4: Mates in two and three moves',
      paragraphs: [
        'A longer mate means keeping the position in your head while it changes: you play a move, the opponent answers, and you have to update the picture before your next move. This is the step that trains calculation the most.',
      ],
    },
    {
      heading: 'Step 5: Follow a game in your head',
      paragraphs: [
        'Read the moves of a short game, or of an opening you know, without a board, and try to keep track of where every piece is. At the end, check yourself: which piece stands on f6? Where did the knight from g1 go?',
      ],
    },
    {
      heading: 'Step 6: Play a whole game blindfold',
      paragraphs: [
        'When the steps above feel easy, play a full game against the computer with the pieces hidden. Choose a low level first, so that you can concentrate on the board in your head, not on the opponent. If you get lost, peek for a moment and carry on: that is part of learning.',
      ],
      link: { href: '/blindfold/play', label: 'Play blindfold chess vs the computer' },
    },
    {
      heading: 'Tips that help',
      bullets: [
        'Train a little every day: 10 minutes daily works better than an hour once a week.',
        'Say the moves aloud, with the square names: “knight from g1 to f3”.',
        'After a capture or a long series of moves, go over the whole position once again in your head.',
        'Keep the number of pieces small until it feels easy; only then add more.',
        'Use the daily blindfold puzzle as a short warm-up.',
      ],
      link: { href: '/blindfold/tactics', label: 'Train with blindfold puzzles' },
    },
  ] satisfies GuideSection[],
};
