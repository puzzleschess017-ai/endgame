# Chess Tactics Guide — Endgame Woodpecker

Chess endgame training with the Woodpecker Method: solve the same set of puzzles
over several cycles and watch your speed and accuracy improve. Puzzles come from
the [Lichess puzzle database](https://database.lichess.org/#puzzles).

## Run locally

Requirements: Node.js 22.18 or newer.

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>. The terminal should print
`Chess Tactics Guide server listening on http://0.0.0.0:3000`.

No API keys or `.env` file are needed.

If `npm install` stops with a `node-gyp` or Python error, run `npm install --ignore-scripts`
instead: `better-sqlite3` ships prebuilt binaries for Windows, macOS and Linux, so nothing
needs to be compiled.

This is not a plain Vite app: `npm run dev` starts `server.ts` (an Express server
that exposes the puzzle API and serves the Vite dev server as middleware). Running
`vite` on its own, or opening `index.html` directly, shows the page without puzzles.

## Project layout

| Path | What it is |
| --- | --- |
| `src/` | React frontend (`App.tsx` is the Woodpecker trainer, `pages/` has one component per extra page such as `/coordinates` or `/editor`, plus `components/` and `utils/`) |
| `server.ts` | Express server: `/api/puzzles/sample`, `/api/puzzles/ladder`, `/api/puzzles`, `/api/stats`, `/api/health` |
| `server/ladder.ts` | Builds the easy-to-hard puzzle ladder for Streak, Survival and Sprint |
| `endgame.db` | SQLite database with about 120,000 Lichess puzzles, 28 MB (read-only at runtime) |
| `scripts/build-endgame-db.mjs` | Original build of the database from the Lichess CSV dump |
| `scripts/extend-db.mjs` | Adds more puzzles to the existing database (see "What is in the database") |
| `scripts/lib/endgame-rule.mjs` | The material rule that decides what counts as a real endgame (used by both scripts) |
| `public/` | Piece sets and fonts |

## Puzzle selection

Woodpecker has two puzzle types, chosen above the difficulty: *Endgame* (the default) draws only from
real endgames, *Classic* draws from every puzzle in the database (endgames included, about 60 % of the
rows, the rest are opening, middlegame and tactics puzzles). The API takes `mode=classic|endgame`
(`GET /api/puzzles/sample?count=50&difficulty=mixed&mode=classic`, endgame when `mode` is missing).

Puzzles are sampled at random for the chosen difficulty (rating ranges: easy < 1200,
medium 1200–1699, hard 1700–2199, expert 2200+). *Mixed* takes an even share from each of the four
ranges and shuffles them together (10 puzzles = 2 or 3 from each; the extra ones go to randomly
chosen ranges, see `server/woodpecker.ts`). In the Endgame type only puzzles flagged `is_endgame = 1`
are used. The flag is computed with the material rule in
`applyFirstMoveAndCheckEndgame` (`scripts/lib/endgame-rule.mjs`); the Lichess
`endgame` tag alone is much too loose and also matches positions with many pieces.
If the database has no `is_endgame` column, the server falls back to the tag.

## What is in the database

| Rows | What |
| --- | --- |
| 47,851 with `is_endgame = 1` | Real endgames. The only puzzles in the Endgame type of Woodpecker (Classic uses all rows) |
| about 32,000 with `is_endgame = 0` | Puzzles of every other kind (opening, middlegame, tactics) plus endgame-tagged puzzles with too much material. Used by Classic Woodpecker, Streak, Sprint and Blindfold, which use every row |
| 10,445 one-move mates | Puzzles with exactly two moves (mate in 1); 4,419 of them have at most 10 pieces, for Blindfold |

The database is kept small on purpose because the site runs on free hosting (about 230 bytes
per puzzle). To add puzzles, download `lichess_db_puzzle.csv.zst` from
https://database.lichess.org/#puzzles and run
`node scripts/extend-db.mjs lichess_db_puzzle.csv.zst --dry` to see how many candidates there are, then
without `--dry` to write them. Existing rows are never changed, the choice is deterministic and
the new rows must pass the same quality filter (popularity at least 95, rating deviation at most 120).

## Production

```bash
npm run build
NODE_ENV=production npm start
```

In production `server.ts` serves the built files from `dist/` and falls back to
`index.html` for every other path.

Render builds with `bun install --frozen-lockfile && bun run build`, so
`bun.lock` must always match `package.json`. After adding, removing or updating
a dependency, run `bun install` and commit `bun.lock` together with
`package.json` and `package-lock.json`; otherwise the Render build fails.

## Pages

| Path | What it is |
| --- | --- |
| `/` | Home, a dashboard: a *Daily goal* card on top (puzzles solved today out of a goal of 10, 20, 30, 50 or 100, and the days in a row on which the goal was reached; the goal is a setting of the device, `ctg_daily_goal_v1`, and progress comes from the activity log, so it grows when a run or a Woodpecker cycle ends; `src/utils/goal.ts`), then six overview tiles (puzzles solved, total training time and sessions, daily streak, average accuracy, best Puzzle Streak, Woodpecker cycles) and four bar charts (sessions, minutes, puzzles, accuracy per day) with a 7 / 30 / 90 days switch. Everything is read from the browser. Unknown paths show Home too |
| `/woodpecker` | Woodpecker endgame trainer (it used to be on `/`). When a cycle ends, the next one starts only when the person presses *Start Cycle N* (there is no countdown). After every cycle a *Review* box offers the puzzles that were missed (a wrong move or the arrow) and the slowest ones (at least five in all); "Practise these" starts ONE cycle of only them (`src/utils/review.ts`). The run it came from waits inside the review session (`resume`) and comes back afterwards ("Continue with Cycle N" goes straight on, "Leave review" returns to the screen it was left at), so a review is never one of the set's cycles; it is kept out of the cycle history, but its time and puzzles still count as training of the day. The per-puzzle record (`attempts`) is kept for the latest cycle of the saved session only. With Premium a set can be put away and gone on with later on any device, as many as the player likes (`src/utils/savedSets.ts`, `ctg_woodpecker_sets_v1`, on the account): of a puzzle only its id is kept, and `POST /api/puzzles/set` gives the puzzles back. A saved set that is being played gets its place written every five puzzles, at the end of a cycle and when the page is left, and never backwards |
| `/statistics` | Statistics: personal records of every mode, a *Woodpecker progress* section and the last Woodpecker cycles. Progress shows two line charts (seconds per puzzle and accuracy) for cycle 1, 2, 3... of one set of puzzles, with a selector for the last 20 sets; cycles are grouped by the session id in the history key (`src/utils/progress.ts`, `src/components/LineChart.tsx`) |
| `/coordinates` | Coordinates trainer: click the named square against the clock (30 s, or Infinite: no clock, you finish the run yourself and it makes no record; playing as White or Black). The board has no labels, on purpose. Records saved for the old 60 s option are kept and still show in the statistics |
| `/daily` | Daily puzzle: the same mate in 2 for everybody each UTC day, from `GET /api/puzzles/daily` (`server/daily.ts`: rating 1200-1800, popularity 90+, Lichess tag `mateIn2`, picked by a hash of the date). Also shown on Home under the introduction (on a phone the two phone screenshots are hidden so the puzzle comes right after it) and on the dashboard. The result of the day is kept in the browser (`src/utils/daily.ts`). Not in the sidebar menu: reached from Home or a direct link (the page to link from Instagram and YouTube) |
| `/rated-puzzles` | Rated Puzzles (`src/pages/RatedPuzzlesPage.tsx`): puzzles within about 75 points of the player's rating (`src/utils/ratedFeed.ts`, from the ladder of the server), no clock, no end, free for everybody. Each one changes the puzzle rating (`src/utils/rating.ts`), and so does the daily puzzle; no other mode does. Home shows the rating to everybody with an account, also before the first rated puzzle: 1200? |
| `/streak` | Puzzle Streak: puzzles from the whole database, easy to hard, one wrong move ends the run, one skip allowed, best streak saved in the browser |
| `/games` | From Your Games: type a username on Lichess or Chess.com and the engine makes puzzles of the combinations in the newest games, in three groups: those the player missed, those the player found and those the opponent had. What counts is in `src/utils/combination.ts`: one move wins and no other one does, the chance has just come up, and it is more than taking what hangs or taking back. The whole combination is played, for as long as there is one right move, and it may end with taking what was won (then other last moves that win as well are right too, `alternatives`). A mate says in how many moves, as only the fastest one is right. After a miss the page shows what happened in the game, both scores when another move was played, and the line on the board; a solved puzzle goes on to the next one by itself after a moment (`AUTO_NEXT_MS`, as in Review), and opened again under *Solved* it stays with the same details. On a low screen (up to 760 px) the whole panel fits without scrolling: the offer, the links and the lines under an open one make room for it (`GIVES_WAY`). Puzzles found by older rules (`RULES`) are looked at again in the browser (`recheckPuzzle`) and are not shown until then. The page shows one player at a time (one on each site, `onlySite`); a player can be removed on every device (`removePlayer` leaves the time of it in the store, so that a sync does not bring the games back). The server only loads the public games (`GET /api/own-games`, `server/ownGames.ts`: up to 100, up to 12 months back on Chess.com, one request to Lichess at a time; with `since` only the games played after that moment); the search runs in the browser (`src/utils/gameScan.ts`: every position at a low depth first, a deeper look only where a chance may have come up or a move may have been a blunder), with several engines side by side (`enginesFor` in `src/pages/OwnGamesPage.tsx`: half the cores, at most four, two on a phone). With Premium the page looks for new games by itself, at most once an hour: what was found before is on the screen from the start, and new games take one line under it while they are searched. What is kept (`ctg_own_games_v4`, on the account too) and the weekly report (blunders per game) are in `src/utils/ownGames.ts`. One button for each group starts its puzzles, one after another; what it was (a fork, a pin) is said only once the puzzle is over, so nobody is told what to look for. Guests see the positions. A free account searches its 10 newest games once a week (`searchOpensAt`; a search that finds no new game does not count, and neither does one left in the middle) and solves everything found. Premium searches up to 100 games on any day and trains them in Woodpecker cycles (`src/utils/ownTraining.ts`; see *What each plan may use*). Home and the dashboard ask for the username as well (`src/components/GamesSearch.tsx`), and the search then starts by itself |
| `/review` | Review Mistakes: the puzzles missed in any mode come back after 1, 3 and 7 days (`src/utils/mistakeReview.ts`, `ctg_review_v1`). Without Premium the 50 newest mistakes are open, with it all of them; the older ones wait and open as others are learned, so nothing is lost by the limit. Up to 1,200 are kept, written as one short line each because a row of the account's data may not pass 200 kB. Reached from the button beside the level in the top bar |
| `/sprint` | Puzzle Sprint: as many puzzles as possible in 3 or 5 minutes; a wrong move costs 10 seconds, a row of right answers fills the combo bar and gives time back (`src/utils/sprint.ts`). Best score for each time saved in the browser |
| `/spot-the-blunder` | Spot the Blunder (`src/pages/SpotBlunderPage.tsx`, rules in `src/utils/spotBlunder.ts`): ten positions, two moves on the board, one of them the blunder that was really played. The positions (`src/utils/blunderPositions.ts`) are the first moves of Lichess puzzles, with another move of the same kind (both captures or both not) that Stockfish finds fine. After an answer the board plays the punishment. Rounds like in Chess Eval: one for a guest, one a day with a free account, no limit with Premium |
| `/mate-in-2` | Mate in 2 - Extreme: 2142 mates in 2, the first 166 of them from the Instagram reels, each checked by computer (exactly one first move). A guest may open any of them and play one: a puzzle solved, missed or shown counts, a miss is kept in `ctg_mate2_missed_v1`, and then the page asks for a free account (`isLocked`). A free account plays 10 new ones a day (`ctg_mate2_today_v1`), Premium all of them. A solved puzzle goes on by itself to the next one without a mark (`nextIndex`), unless that one is closed. Under the buttons a free account always reads how many of its 10 it has played (Premium is offered only after the tenth), and the list of numbers stays when a puzzle is over. Which ones were solved is kept in the browser (`src/matein2/progress.ts`, `ctg_mate2_v1`) and on the account |
| `/opening-trainer` | Opening Trainer: 83 lines of 24 openings learned by playing them, repeated just before they would be forgotten (`src/utils/openingTrainer.ts`). It starts with the openings as small boards, then come the lines of the chosen one, then the big board; what is open is in the address (`?opening=...&line=...`, `src/utils/pageSteps.ts`), so the Back button goes one step back. The first line of every opening needs no account, a free account opens all of them |
| `/chess-clock` | Chess Clock (`src/pages/ChessClockPage.tsx`, `src/utils/chessClock.ts`): two times for a game over the board, over the whole window, with added seconds, pause, and Space on a computer. Free for everybody; the last chosen time is kept in the browser |
| `/world-champions` | Chess World Champions (`src/legends/`): the reigns on a timeline (on phones and tablets a list), a page for each champion and one for each of their best games, with a board to step through and moves to guess. Paul Morphy and Judit Polgár, who never held the title, stand in a row under the timeline |
| `/login` | Sign in, create an account or play as a guest; the account page (name, email, plan, Sign out) for someone signed in |
| `/blindfold` | Blindfold: *Checkmate* (mate in 1, 2 or 3: memorize a position for 5, 10 or 15 s, or a list of its pieces for 1, 2 or 3 min, the pieces vanish, type the checkmate in algebraic notation; in a mate in 2 or 3 you type your moves one at a time, the opponent's reply is shown as text after each right one and the board stays empty; checkmate always counts, other moves must be the puzzle's own; levels by number of pieces: up to 6, 7, 8, 10 or any; a round is 10 puzzles; a best score for each length and level) and *Drills* (without a board, for 60 s or with no time limit (Premium): the endless run is practice, "Finish and save" adds the answers to Statistics but keeps no record;  square color, check or not, attacked or not (a piece and a square, or two squares at once, sometimes with a piece in the way), same diagonal, knight route, moves needed (king, rook or bishop; a bishop trip to the other colour is "impossible"), count the squares (how many a piece attacks on an empty board, or how many lie between two squares: a typed number), square and opposition (the rule of the square for a lone pawn, and who has the opposition), follow the moves (the moves are given as text: say what is on a square, where a piece that started on a square went, typed as a square such as f3, or whether it is check); and *Rebuild position*: a real position is shown for 10, 20 or 30 s, the board is emptied and you put the pieces back by dragging them in or picking a piece and tapping squares; 5 positions per round, up to 6, 7, 8 or 10 pieces, scored by perfect rebuilds; the positions come from the same mate-in-1 puzzles as Blindfold). Best scores saved in the browser |
| `/editor` | Board Editor: set up any position by dragging pieces in from the palette (or choosing a piece and tapping squares), moving them, or dragging them off the board; side to move, castling rights and en passant; load or copy a FEN; "Check in Board Analysis" opens it on the Board Analysis page. The button is only on when the position is legal (both kings, no pawns on the first or last rank, the side not to move is not in check) |
| `/analysis` | Board Analysis: play on the board, step through the game (buttons, arrow keys, Home/End), open a game from its link (also typed on Home, `GameLinkBox.tsx`; free and without a limit for everybody; book moves come from `src/utils/openingBookData.ts`, made by `scripts/build-opening-book.ts`; `/api/game-link`: a Lichess link alone, a Chess.com link with the name of one of the players, because its public API gives games only by player), load a FEN, import and copy a PGN (all sit under the board, on a phone under the moves, and are always visible). It opens on the starting position. `?fen=...` starts from a position and `?pgn=...` from a line of moves (the opening lessons use it). **Check with engine** (for everybody, no account needed): a switch that runs Stockfish in the browser on the position of the board and shows the score for White, a bar, the three best lines (click one to play its first move) and an arrow for the best move; it works for any number of pieces (see *Chess engine* below). A second engine meanwhile rates every move of the game (`src/hooks/useMoveRatings.ts`, the rules in `src/utils/moveRating.ts`): brilliant, great, best, excellent, good, book (the lines of the Opening Trainer), inaccuracy, mistake, missed chance, blunder or the only move, as a mark on the board, beside the move in the list and above it in words, and at the end the accuracy of both sides. Importing a PGN switches the engine on. The old address `/tablebase` redirects here (301, the `?fen=` is kept) |
| `/endgames` | Endgame theory: an index of lessons (under three buttons, Openings, Tactics and Endgames: see `src/utils/theoryParts.ts`) and one page per lesson (`/endgames/lucena-position`, `philidor-position`, `king-and-pawn-opposition`, `king-and-rook-vs-king`, `king-and-queen-vs-king`, `wrong-colored-bishop`, `rule-of-the-square`, `queen-vs-pawn-on-the-seventh`, `bishop-and-knight-mate`, `two-bishops-mate`, `two-knights-vs-king`, `stalemate-tricks`). The index shows the lessons as cards (with a small board) under the group headings of `groups` in each collection; a lesson names its group in `group`. The text, diagrams (FEN plus arrows) and the "Practise this" position of every lesson are in `src/theory/endgames.ts`; `src/components/DiagramBoard.tsx` draws a diagram as plain SVG with the piece images of `public/pieces`. The pages are public (no welcome window) and article pages in the sitemap. Practise opens the position in Board Analysis (`?fen=`) |
| `/openings` | Opening theory, built like the endgame lessons from `src/theory/openings.ts` and the same page (`src/pages/theory/TheoryPage.tsx`): `italian-game`, `ruy-lopez`, `sicilian-defense`, `french-defense`, `caro-kann-defense`, `queens-gambit`, `scotch-game`, `scandinavian-defense`, `london-system`, `kings-indian-defense`, `nimzo-indian-defense`, `english-opening`. A lesson is written as lines of moves; the diagrams and the position of the Practise button are computed from them with chess.js, and Practise opens the whole line in Board Analysis (`?pgn=`), ready to step through |
| `/tactics` | Tactics lessons from `src/theory/tactics.ts`, shown by the same page as the endgames and openings, and one of its three buttons: `fork`, `pin`, `skewer`, `discovered-attack`, `double-check`, `deflection`, `attraction`, `zugzwang`, `back-rank-mate`, `smothered-mate`. Every diagram is a FEN (or a line of moves for a real game) that was checked with chess.js and Stockfish, and `src/theory/tactics.test.ts` plays the tactic of each lesson out (the mates are mates, the queen is really lost). The Practise box opens the position in Board Analysis and links to Puzzle Streak and Puzzle Sprint (`training` in the collection) |

Every path is served by the same app (`main.tsx` picks the page from the URL). Logic that can be
tested without a browser lives in `src/utils/`; run all its tests with
`npx tsx --test src/utils/*.test.ts`.

Blindfold gets random mate puzzles from `GET /api/puzzles/blindfold?maxPieces=8&count=10&mateIn=2` (`mateIn` is 1, 2 or 3 and 1 when missing: a mate in N is a puzzle with 2N moves, and for 2 and 3 also with Lichess's `mateInN` tag, about 9,200 and 3,300 puzzles, no new data; `maxPieces` is 6, 7, 8, 10 or 32 = any; pieces are counted after the opponent's first move; the list of eligible ids is built once in memory by `server/blindfold.ts`). Run its tests with `npx tsx --test server/*.test.ts`.

Streak, Survival and Sprint get their puzzles from `GET /api/puzzles/ladder`: one random puzzle per rung, easy first, from every
puzzle in the database. The rungs are the numbers of the puzzles in a run, and a curve says how hard each one is
(`src/utils/curve.ts`). Streak and Survival have the same one (`curve=streak&start=1&step=1&count=30`, `STREAK_CURVE` in
`src/utils/streak.ts`): the first puzzle is aimed at 800, the 10th at 1050, the 50th at 1830 and the 100th at 2340, each may be 40
easier or harder (`STREAK_SPREAD`), and the texts of both pages take their numbers from the curve. Sprint climbs more slowly
(`curve=sprint`, `SPRINT_CURVE` in `src/utils/sprint.ts`): from 800 to 1600 at the 40th puzzle, 2000 at the 80th, 2200 at the 120th
and 2400 at the 200th, each 50 easier or harder at most. Without a curve the rungs are ratings (`start=600&step=30`: 600, 630, ...).
`src/utils/ladderFeed.ts` asks for the next batch before the current one runs out, and
`src/hooks/usePuzzleSolver.ts` plays a puzzle on the board (opponent's replies, promotion, first
wrong move reported to the page).

**Challenge a friend** (`src/utils/challenge.ts`, `src/components/Challenge.tsx`): every run of Streak and Sprint has a seed, sent to
the ladder as `&seed=…`, and the same seed always gives the same puzzles. At the end of a run the button copies or shares a link such as
`/sprint?vs=k3f9a2-3-14` (seed, minutes, score to beat; Streak has no minutes). Everything is in the link: nothing is stored on the
server and no account is needed. Only the first try of a challenge counts (`ctg_challenge_runs_v1` in the browser), and the preview of
the link names the score to beat (`challengePreview`, used in `server.ts`).

### Adding a new mode

Every mode must look the same as Woodpecker: build the page with `TrainerLayout`
(`src/components/TrainerLayout.tsx`: the menu on the left, then the board column and the
right-hand panel in fixed places), draw the board inside an element that uses `BOARD_FRAME_CLASS`
and whose side comes from `snapBoardSize` (both in `src/utils/appearance.ts`), add the page to
`NAV_GROUPS` in `src/components/menuItems.tsx` (pick a group, an icon and its colour) and to `PAGES`
in `src/main.tsx`. That keeps the board size, corners and panel position identical on every page.
Get the board size, colours and pieces from `useAppearance()` (`src/hooks/useAppearance.ts`) and pass
them to `TrainerLayout` as `appearance` / `onAppearanceChange`: the layout then shows the board size
buttons (+ / −) and the board settings button under the board, so every mode can resize its board and
the choice is saved once for all pages (`endgame_woodpecker_appearance_v1`).
On a phone the panel is under the board and, before a run, above it. Tell the layout which it is with `setupFirst` (the setup
with the Start button is shown) and `playing` (the player is at the board): after "Start", "Play again", "Next puzzle" or
"Change settings" it then brings the right part into view (`src/utils/phoneView.ts`).
To show the mode's records on the Statistics page, add its lines to `collectHomeStats` in
`src/utils/stats.ts`. To make its runs count in the Home dashboard, call `recordActivity` from
`src/utils/activity.ts` when a run ends (`mode`, time spent in ms, correct and wrong answers, puzzles).
Build the panel of a run from `RunHead` and `RunEnd` (`src/components/RunPanels.tsx`), so that the run ends the same way
everywhere: the result, the invitation for a guest, "Play again" and the way back.

The menu (`Sidebar.tsx`) is a narrow rail of big icons on the left from 1280 px width: Home (the Dashboard of someone signed in), Mate in 2, Woodpecker, Blindfold, Puzzles, Your Games, Tools, Library and Premium (the tabs of a phone have the same order). Premium stands alone at the bottom. Home has no tab on a phone, the logo leads there. Puzzles,
Blindfold and Learn (Theory, the guides and the champions, and under a line Board Analysis and the Board Editor) open a panel beside the rail
when pointed at (or with Enter); the others are links. Theory is one entry for `/openings`, `/tactics` and `/endgames`: those three
pages have the same three buttons on top, and from one to the other only the lessons under them change (`src/main.tsx`). Every icon has a colour of its own (`RailIcons.tsx`), and so have the small icons in the panel it opens. On smaller screens it is a bar on top of the page with the same entries as tabs in the same order:
on a phone the row scrolls sideways (with a finger, or with the arrow at its edge) and opens with the tab of the page in the middle. Every page sits inside
`AppShell.tsx`, so the menu never moves.

A guest has **Log in** and **Sign up** in the top bar of every page (`TopLogin` in `Sidebar.tsx`), and at the end of a run,
a set, a line or the daily puzzle an invitation to keep the result (`src/components/GuestTrialEnd.tsx`).

The panel beside the board during a run and at its end is the same in every mode: `RunHead` (the XP of the run and the way
out) and `RunEnd` (the result, what comes next) in `src/components/RunPanels.tsx`. Keep them low: at 1300x680, the window of
a laptop, nobody should have to scroll to reach "Play again", also not a guest, who sees the invitation above it.

The home page of a visitor who has not trained yet (`src/components/WelcomeIntro.tsx`) shows a short introduction with two phone screenshots (`public/welcome/`, plain files: retake them when those pages change a lot) and the three plans. The plans (`src/components/PricingPlans.tsx`) are shared with the Pricing page: a Free card and a Premium card with a switch between Yearly (chosen at first) and Monthly. The font of the whole site is Inter (`@fontsource-variable/inter`, served from this site).

Home and Statistics read the browser's data only:
`ctg_activity_v1` holds one total per day (sessions, time, answers, puzzles; the last 400 days) and
feeds the tiles and charts, it starts empty the first time the site is opened after this feature;
finished Woodpecker cycles are also kept in `ctg_woodpecker_history_v1` (last 300).

### Sound

Sounds are made with the Web Audio API in `src/utils/sound.ts` (no audio files): short electronic
blips. The speaker button in the menu (`src/components/SoundMenu.tsx`) opens a bubble with the volume
slider and a mute switch; letting go of the slider plays one sound so the level can be heard. Volume
and mute are one setting for the whole site, saved in `ctg_sound_v1` and read with
`useSoundSettings()`. Pages just call `playMoveSound('move' | 'capture' | 'check' | 'error' |
'success')`; nothing needs to pass a muted flag around. In the volume slider 50 % is the loudness
the site always had and 100 % is twice that.

A phone allows sound only after a tap has ended, so the first tap on a page opens it, and a sound asked for a moment
too early (a move made with two taps is played when the finger comes down) waits for it. The speaker button is in the top
bar of every page, on phones too (`src/components/Sidebar.tsx`).

### Board Editor and Board Analysis

The two tools are for bigger screens: below 640 px (phones) they are not in the top menu, and opening `/editor` or
`/analysis` there shows a short note with a link Home (`BigScreenOnly`; the tool code is not even downloaded).
On phones the top menu also scrolls so the current page's entry sits in the middle and stays highlighted. From one page to
another it glides there from where it stood (`MobileTabs` in `src/components/Sidebar.tsx`).

The two tools share the board component with the trainers. `ChessboardPanel` has an optional `edit`
prop that turns it into an editor (free movement, a piece dragged off the board is deleted, new
pieces can be dragged in with chessground's `dragNewPiece`). The logic that needs no browser lives in
`src/utils/editor.ts` (building, reading and validating FENs: castling rights and en passant are only
written when they are possible), `src/utils/analysis.ts` (the game being looked at: moves, going
back and forth, replacing a line, status text, PGN in and out) and `src/utils/tablebase.ts` (what can be looked up in the tablebase and how the
answer is worded). All are covered by unit tests.

The Board Analysis page used to show Lichess tablebase answers; it now has only the engine. The server part is still
there, unused by the page: `GET /api/tablebase?fen=...` (`server/tablebase.ts`) checks the FEN (legal, 7 pieces or
fewer, no castling rights), asks `https://tablebase.lichess.org/standard` (set `TABLEBASE_URL` to use another host) and
keeps every answer for a day, with a ceiling of 240 requests per minute to Lichess in total. It can be deleted together
with `server/tablebase.ts` and the tablebase functions of `src/utils/tablebase.ts` if it is not going to be used.

### Search engines (SEO)

`server/seo.ts` holds the title, description and "may be listed" flag of every page (`PAGES`). In
production the server puts them into `index.html` for the path asked for (title, description, canonical
link, robots, Open Graph and Twitter tags, JSON-LD), because not every crawler runs the app. It also
serves `/robots.txt` and `/sitemap.xml` (the indexable pages). `/statistics` is personal, so it is
`noindex` and not in the sitemap; a path the app does not have shows Home with status 404.
`SITE_URL` (default `https://chesstacticsguide.com`) is the address used in canonical links and the
sitemap. **A new page needs one entry in `PAGES`** (plus its route in `src/main.tsx`). Descriptions
should stay 50-170 characters and titles under 70; `server/seo.test.ts` checks that.

The theory pages (`/endgames`, `/openings`, `/tactics` and every lesson) also get their text in the HTML: `server/prerender.ts`
builds the headings, paragraphs, lists and links of the lesson from `src/theory` and the server writes it into the
empty `<div id="root">`, so a crawler that has not run the JavaScript yet still reads the lesson. The app replaces it
when it starts. A visitor with JavaScript never sees it: `index.html` adds a `js` class to `<html>` in the head and hides
`[data-prerendered]` from the first paint (otherwise the plain text would flash before the app loads). Nothing to do when you edit a lesson, but **bump `THEORY_LASTMOD` in `server/seo.ts`** (the `<lastmod>`
of those pages in the sitemap) to the day you changed one; the other pages have no `<lastmod>` on purpose.

The training pages (`/`, `/woodpecker`, `/streak`, `/coordinates`, `/blindfold`, `/analysis`, `/editor`
and `/pricing`) get a short text the same way, written in `appTexts()` of `server/prerender.ts` (the
Pricing table comes from the same data as the page). When you rename a mode or change what a page does, change its text
there too; `server/prerender.test.ts` checks that every page has its own heading and links to the others. The `<noscript>`
list in `index.html` is for visitors without JavaScript and has to name the same pages.

Every page except Home is loaded with `import()` (`src/main.tsx`), which used to leave a blank screen while the browser
found out, one request after another, which files the page needs. `server/preload.ts` reads the Vite manifest
(`dist/.vite/manifest.json`, `build.manifest` in `vite.config.ts`) and writes `<link rel="modulepreload">` for the files
of the page asked for into the head, so the page loads in parallel with the main bundle. It also writes one short list,
`<meta name="ctg-pages">`: which files every other page needs. `src/utils/pageFiles.ts` uses it: the files of a page are
asked for as soon as somebody points at a link to it (or touches it), and the rest comes later in the background, one file
at a time, only on a good connection and never while somebody is about to open a page. (Asking for all pages at once right
after loading took the connection away from the page that was wanted: the menu felt slow.) **A new page needs a line in
`ROUTE_SOURCES`** (`server/preload.ts`); `server/preload.test.ts` compares the table with `src/main.tsx`. React, chess.js,
the board and the icons are files of their own (`codeSplitting` in `vite.config.ts`), so a new version of the site does not
download them again.

A click on a link to another page of the app does not load the site again: `src/main.tsx` handles it (`internalTarget` in
`src/utils/navigation.ts` decides which clicks are its own: not a new tab, a download, another site, `/api/...` or the
redirected `/tablebase`), changes the address with `history.pushState` and mounts the new page from scratch inside a React
transition, so the old page stays on the screen until the new one and its files are ready (no blank screen between tabs);
when that takes longer than a moment, a thin green line runs along the top (`.page-wait` in `src/index.css`).
Consequences for a page: it must set its own `document.title` in an effect (the server writes the title only for the first
load), read `window.location` when it mounts (it is mounted again for every address, query included) and clean up its
listeners, timers and workers when it unmounts. A page file that cannot be loaded (a tab left open over a deploy) makes the
site reload once. A new page needs its line in `PAGES` of `src/main.tsx` and nothing else.

### About, Privacy, Contact and cookies

To add an endgame lesson: add an object to `LESSONS` in `src/theory/endgames.ts` (check every position in the Lichess
tablebase or with Stockfish first: a unit test already checks that the FENs are legal, have at most 7 pieces and that the
stalemate and mate diagrams are real). To add an opening lesson, add an object to `OPENING_LESSONS` in
`src/theory/openings.ts` and write its diagrams and practice line as moves (`board('1. e4 e5 ...', caption)`), so an
illegal move fails the test. Both kinds also need an entry in `PAGES` of `server/seo.ts` with the same title (`<lesson title> | Chess Tactics Guide`)
and a description of at least 100 characters; a test fails if one of the two is missing.
To add a tactics lesson, add it to `TACTICS_LESSONS` in `src/theory/tactics.ts` the same way (two or three diagrams as FENs, about 400-650 words), check the position with chess.js and Stockfish, and add a test for its tactic to `src/theory/tactics.test.ts`.

`/about`, `/privacy` and `/contact` live in `src/pages/legal/` (shared frame: `LegalLayout`). They are never covered
by the welcome window (`isInfoPath` in `src/site.ts`). The contact e-mail address is `CONTACT_EMAIL` in
`src/site.ts`; while it is empty the Contact page says the address is coming. Change `PRIVACY_UPDATED` there when
the privacy text changes.

Google Tag Manager / Google Analytics is **not** in `index.html`: `src/utils/consent.ts` adds the script only after
the visitor pressed Accept in the cookie banner (`CookieBanner`, shown after the welcome window). The choice is saved
as `ctg_consent_v1`; declining removes the `_ga*` cookies. The "Cookies" link in the footer (and the buttons on the
Privacy page) let a visitor change it.

### Accounts (sign-in)

Sign-in uses [Supabase](https://supabase.com) (project address and public key in `src/auth/project.ts`;
they are public by design, the data is protected by row level security; `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY` override them). There is no extra package: `src/auth/client.ts` talks to
Supabase with `fetch`, `src/auth/store.ts` keeps who is signed in (saved in `ctg_auth_v1`, token refreshed
before it ends, other tabs follow) and `useAuth()` gives a page `tier`: `guest` (nobody signed in), `free`
or `premium`. The page `/login` has sign in, create account and "Play as a guest"; for someone signed in it
shows the account and Sign out. `?next=/streak` sends the visitor back to that page afterwards.

`supabase/schema.sql` is pasted once into Supabase (SQL Editor) and makes the `profiles` table (name and
plan, one row per account, created by a trigger). People can read their row and change their name only;
the plan (`free` or `premium`) is changed by hand in the Supabase Table Editor until payments exist.

Premium is bought on Dodo Payments (`server/payments.ts`, settings in `.env.example`). The webhook sets the plan and saves
the id of the subscription in the `app_metadata` of the Supabase user (`dodo_subscription_id`, written with the service role
key; nothing to add to the SQL). The first subscription of an account starts with
`PREMIUM_TRIAL_DAYS` free days (`src/utils/premium.ts`; sent to Dodo as `trial_period_days` with the checkout, so nothing has to be
set on the products). Who already has a saved subscription id gets no second trial: `GET /api/premium` tells the page how many free days this
person has, and `POST /api/checkout` answers 409 when the page promised free days that are used up. A person with Premium sees "Your subscription" on `/pricing`: `GET /api/subscription` says
when it renews, and the Cancel button calls `POST /api/subscription/cancel`, which asks Dodo to stop at the end of the paid
period (`cancel_at_next_billing_date`). The server first checks in Dodo that the subscription names this person. Premium stays
until the period ends, then Dodo's `subscription.expired` event turns it off. There is no "resume" button: after a cancel
the person buys Premium again once it has ended. Premium given by hand has no subscription, so the card says there is nothing to cancel. The end of a subscription turns Premium off once (`dodo_subscription_ended` in the app_metadata of the user): Premium given by hand after that stays.

A new account gets one row `ctg_arrival_v1` in `user_data` with where the player came from, the first page opened and how the account was
made (`src/utils/arrival.ts`), for example `{"from":"lichess.org","page":"/woodpecker","by":"google"}`.

#### Welcome window

The welcome window is **switched off** (`WELCOME_WINDOW = false` in `src/site.ts`): everybody lands on the page they
opened, as a guest until they sign in, and the cookie banner shows straight away. Set it to `true` to bring it back:
a visitor who has neither signed in nor chosen "Play as a guest" then sees a window over every page (the page behind
it is blurred and cannot be used): create a free account, sign in, or play as a guest
(`src/components/AccessGate.tsx`, drawn by `AppShell`). `/login` itself is never covered. The guest choice is
remembered in this browser (`ctg_guest_v1`, `src/auth/guest.ts`). Someone who signs out is not a new visitor: signing out
sets the guest choice, so they land on Home as a guest and the window does not come back.

#### What each plan may use

`src/utils/access.ts` is the one table of rules, used by the pages and by the server.

| | Guest | Signed in (free) | Premium |
|---|---|---|---|
| Woodpecker type | Classic | Classic | Classic and Endgame |
| Difficulty | Easy, Medium | Easy, Medium, Hard, Expert | also Mixed |
| Puzzles per cycle | 5 (one trial set) | 20, 50, 100, 200, 300 | also 500 and 1000 |
| Cycles | 2 | 3 to 9 | 3 to 9 |
| Blindfold mate in 1 | one trial round of 5, up to 6 pieces, 15 s | up to 6 or 7 pieces, 10 and 15 s | all levels, 5, 10 and 15 s |
| Blindfold with a list of the pieces instead of the board | no | 2 and 3 min | 1, 2 and 3 min |
| Blindfold mate in 2 and 3 | locked | locked | yes |
| Blindfold drills | page visible, every choice locked | square colours | all ten: also Check or not, Attacked or not, diagonals, knight routes, Moves needed, Count the squares, Square and opposition, Follow the moves and Rebuild position |
| Blindfold drills, no time limit | locked | locked | yes |
| Review Mistakes | the 50 newest mistakes | the 50 newest mistakes | all of them |
| From Your Games: games searched | the last 10 | the last 10 | up to 100, new ones by themselves |
| From Your Games: a search | 10 games | 10 games, once a week | up to 100 games, any day, new games by themselves |
| From Your Games: the puzzles | the positions | all to solve | all to solve, in Woodpecker cycles, with a weekly report |
| Mate in 2 | any one | 10 new ones a day | all 2142 |
| Opening Trainer | the first line of every opening | every line | every line |
| Endgame Trainer (`/endgame-trainer`) | one of the free ones | the basic checkmates (with two knights, which only draw) and one endgame of every other chapter (`FREE_ENDGAMES`) | all 100 |
| Streak, Sprint, Coordinates, Board Editor, Board Analysis with Check with engine, Statistics | yes | yes | yes |

Under a result (missed chances, the end of a Woodpecker set, a blindfold round, a drill, an endgame) somebody signed in without
Premium sees what Premium would add there (`src/components/PremiumOffer.tsx`); its link carries `?from=...`, so the site's statistics show
which place brings people to `/pricing`.

Choices a visitor may not use stay visible with a small lock; clicking one says to sign in or that it is
Premium (`src/components/locks.tsx`). A guest who opens Blindfold sees the same page as everybody, with every choice locked and "Create a free account to play" instead of Start. The server checks the rest: `/api/puzzles/sample` (type, difficulty, number of puzzles) and
`/api/puzzles/blindfold` (pieces, and mate in 2 or 3) read the sign-in token from the `Authorization` header, ask Supabase who it
is and which plan the account has (`server/tier.ts`, answers kept for a minute) and answer `403` with
`{ error, needs }` when the plan is too low, `401` when the token has expired. If Supabase cannot be
reached a signed-in visitor counts as free. The number of cycles, the memorize time, the drills, the drill time limit, the Endgame Trainer and the engine never
reach the server, so those are locked in the browser only. `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`
can override the project on the server too.

#### Results on the account (sync)

Results follow the account to every device (`src/sync/`). The pages still write their results to
`localStorage` as before; the sync watches only the keys in `src/sync/data.ts` (daily activity, finished
Woodpecker cycles, solved Mate in 2 puzzles, personal bests of Streak, Sprint, Coordinates, Blindfold and Drills). Settings such as board
colours and sound stay on the device. On the server they are one row per key in the table `user_data`
(created by `supabase/schema.sql`, protected so everybody sees only their own rows).

- **Signing in:** the account's results are read into this browser. What was done as a guest (results, and a run that is not
  finished) is put aside at that moment: a *new* account, one with no results yet, gets it with its first sync, once; an account
  that has results does not, so whoever logs in finds it as they left it. The one exception are the games a guest searched, which
  join an account that has no player for that site yet. Later syncs of the same account never add anything twice (`reconcile`:
  the larger value of each day wins).
- **While signed in:** a changed result is saved within about 5 seconds; the account is read again when the
  tab comes back, after reconnecting and every 5 minutes, so results from another device show up (Home and
  Statistics redraw by themselves).
- **Signing out:** the results are saved first (waits 4 seconds at most), then removed from this browser, so the
  next visitor is a guest who starts from nothing. Results that could not be saved are put aside for that account
  (`ctg_sync_aside_v1`) and go on it at its next sign-in here; nobody else gets them. So are its unfinished runs (the
  Woodpecker set and the Puzzle Streak in progress, `src/utils/runOwner.ts`), which are only kept in this browser: the
  account goes on with them when it signs in here again.
- **When saving fails** (offline, or the table is missing) nothing in the browser changes; the account page
  says so and the sync tries again after a minute.
- Known limit: two devices that train on the same day while offline both count that day; when they meet, the
  larger day total is kept, so a few sessions of that day can be missed.

## Forgot password

The login page has "Forgot password?" once `RESEND_API_KEY` is set (`server/passwordReset.ts`). `POST /api/auth/reset` asks Supabase
for a one-time recovery token and sends the link with [Resend](https://resend.com), in the language of the page; the answer is the
same whether the address has an account or not, and one address gets one email a minute and five a day. The link opens
`/login#reset=<token>`, where the page saves the new password (`src/auth/reset.ts`) and signs the person in.

## Emails to a new account: the thanks and the daily puzzle

With the same two keys (`SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`) every new account gets one email that says thanks for signing up,
at once, and then the daily puzzle by email (`server/dailyMail.ts`; how they look is in `server/emails.ts`).

"Email me the daily puzzle" is ticked in the sign-up form; an account made with Google or Lichess from the Log in tab, which has no such
box, is asked once on the screen after it. Later "Remind me by email" turns it on, under the last of the free puzzles of the day in
Mate in 2 (`src/components/RemindByEmail.tsx`). The link in every email turns it off (`/unsubscribe`), and so does the *Unsubscribe*
button of Gmail and others. The thanks go out with that answer, also when it is no; then they say nothing about
the daily puzzle. At most half as many thanks as daily puzzles go out in a day, should somebody make accounts by the hundred.

- **What is sent**: the position of the day as a picture (`server/boardImage.ts`, inside the email), in the language of the player.
  The button opens `/daily/<day>`, which is the daily puzzle on that day and its page in the archive later. An account without
  Premium also reads that its new free puzzles of Mate in 2 are open, with a link to them.
- **When**: once a day, from 9 to 21 o'clock where the player lives, but not when the puzzle of the day is solved already, and not to
  somebody who has not been on the site for 30 days (it goes on with the next visit).
- **Where it is kept**: in the `app_metadata` of the account (`ctg_daily_mail`), so no table is needed. The page of a signed-in
  player says about twice a day that the player is here (`src/utils/dailyMail.ts`), and so does the link in the email.
- **How many**: at most 90 a day, because Resend sends 100 a day for free and the password emails need some of them; those who were
  here last come first. With a paid plan set `DAILY_MAIL_LIMIT`.
- **Who starts it**: the server looks every half hour. So that it also happens while nobody is on the site and the server sleeps,
  `.github/workflows/daily-mail.yml` calls `POST /api/daily-mail/run` every hour. Anybody may call it: it only sends what is due.

## Premium as a gift, by a link

`/gift/<code>` gives a signed-in account Premium for some days, without a card; it goes back to Free by itself. The gifts are the lines of
`GIFTS` in `server/gifts.ts`: how many people, until when, for how many days, and the SHA-256 of the code in small letters (never the code
itself, this repository is public). Who took one is kept with the account (`ctg_gift` in its app_metadata). It needs only
`SUPABASE_SERVICE_ROLE_KEY`.

## Sign in with Lichess

The login page has "Continue with Lichess". Supabase has no Lichess provider, so `server/lichess.ts` does the OAuth 2 + PKCE
part (public client: no secret, no registration; the client id is the host of `SITE_URL`, the redirect is
`SITE_URL/auth/lichess/callback`). It reads the Lichess username and email (`email:read`), revokes the Lichess token, makes
sure a confirmed Supabase user with that email exists (the name is the Lichess username), asks Supabase for a one-time
magic-link token (`admin/generate_link`, never emailed) and sends the browser to `/login#lichess=<token>`; the page trades it
for a normal session (`/auth/v1/verify`). The email decides which site account it is. The table `public.lichess_links`
(`supabase/schema.sql`) is not in the database of the site; where it exists, the server remembers in it which Lichess account is
which site account, so a changed Lichess email does not matter.
It needs only `SUPABASE_SERVICE_ROLE_KEY` (already used by the payment webhook) and a correct `SITE_URL`. Without the key the
button sends people back to the login page with a message.

## Saved progress

Training sessions and settings are stored in the browser (`localStorage`). Results (not settings or the
unfinished Woodpecker set) are also saved on the account when someone is signed in; as a guest they live in the
browser only and are lost if site data is cleared.

## Chess engine (Check with engine)

The engine is Stockfish compiled to WebAssembly, run in a Web Worker in the visitor's browser (no server cost, nothing
is sent anywhere). Code: `src/engine/` (`uci.ts` reads the engine's answers, `client.ts` talks to the worker one search
at a time, `files.ts` picks the build, `fakeEngine.ts` is a pretend engine for tests), `src/hooks/useEngine.ts` and
`src/components/EnginePanel.tsx`. The switch is free for everybody, guests included (`ENGINE_TIER = 'guest'` in `src/utils/access.ts`; the engine runs on the
visitor's computer, so a tier limit would only be a lock on the page, not a server-side protection). The files are downloaded only the first
time the switch is turned on.

**Setting it up.** The site serves the engine from `/engine/` (folder `public/engine`, not in git). `npm install` and
`npm run build` run `scripts/copy-engine.mjs`, which copies the light single-thread build (and writes
`public/engine/manifest.json`) out of the `stockfish` npm package. The package has to be added once with
`npm install stockfish`, and `package.json` and `package-lock.json` committed. Until then the script only prints a note,
and "Check with engine" tells the visitor that the engine is not installed on the server. The light build is used
because it is small (a few MB) and needs no special server headers (several threads would need cross-origin isolation,
which can break analytics and images from other sites). The search depth is `ENGINE_DEPTH` in `useEngine.ts`.

Stockfish is under the GPL licence. The source of this site is public; keep it that way, and keep a link to Stockfish's
source on the About page.
