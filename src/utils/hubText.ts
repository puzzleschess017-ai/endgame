// The titles and descriptions of the pages with cards (src/pages/HubPage.tsx), for the browser tab and the search engines (server/seo.ts).
export const HUB_TITLES: Record<string, string> = {
  '/puzzles': 'Chess Puzzles and Challenges: 10 Ways to Train | Chess Tactics Guide',
  '/blindfold': 'Blindfold Chess Training: Tactics and Drills | Chess Tactics Guide',
  '/tools': 'Chess Tools: Analysis Board and Board Editor | Chess Tactics Guide',
};

export const HUB_DESCRIPTIONS: Record<string, string> = {
  '/puzzles': "Free chess puzzles at your level, others that get harder, and games to play alone: Spot the Blunder, Chess Eval, Pawn Memory, Memory Cards, Knight's Tour and 8 Queens.",
  '/blindfold': 'Free blindfold chess training: find mates without seeing the pieces, learn the squares, train with short drills and play a whole game blindfold.',
  '/tools': 'A free analysis board with Stockfish, a board editor, a chess clock, puzzles from your own games, and short lessons on tactics and the world champions.',
};
