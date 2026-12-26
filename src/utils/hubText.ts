// The titles and descriptions of the pages with cards (src/pages/HubPage.tsx), for the browser tab and the search engines (server/seo.ts).
export const HUB_TITLES: Record<string, string> = {
  '/puzzles': 'Chess Puzzles: Four Ways to Train Tactics | Chess Tactics Guide',
  '/blindfold': 'Blindfold Chess Training: Tactics and Drills | Chess Tactics Guide',
  '/tools': 'Chess Tools: Board Analysis and Editor | Chess Tactics Guide',
  '/library': 'Chess Library: Openings, Endgames, Motifs | Chess Tactics Guide',
};

export const HUB_DESCRIPTIONS: Record<string, string> = {
  '/puzzles': 'Free chess puzzles in four modes: learn patterns with the Woodpecker method, then test them in Puzzle Streak, Puzzle Survival and Puzzle Sprint.',
  '/blindfold': 'Free blindfold chess training: find mates without seeing the pieces, learn the squares, train with short drills and play a whole game blindfold.',
  '/tools': 'Chess tools: a free board editor, a free analysis board with the Stockfish engine, and trainers for openings and endgames.',
  '/library': 'Free chess lessons with diagrams: openings, endgames, tactical motifs and the best games of the world champions.',
};
