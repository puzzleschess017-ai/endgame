// On a phone the panel of a training page is under the board, and before a run it is above it (TrainerLayout). Its buttons
// change what the player has to look at, so after some of them the page has to move: which part, is decided here.

/** What TrainerLayout is told by the page (its props `setupFirst` and `playing`). */
export interface RunState {
  setupFirst: boolean;
  playing: boolean | number;
}

/** A part of the page, in pixels from the top of the screen. */
interface Place {
  top: number;
  bottom: number;
}

/**
 * The part to bring to the top of a phone's screen after a change, or null when the page stays where it is:
 * the board after Start (or when the page starts the first run itself, as "Start training" on Home has it), and after
 * "Play again" or "Next puzzle" when some of it is off the screen; the panel after "Change settings" or "Back", when its
 * heading is off the screen.
 */
export function partToShow(before: RunState, now: RunState, board: Place, panel: Place, screenHeight: number, firstRun = false): 'board' | 'panel' | null {
  if (before.setupFirst && !now.setupFirst) return 'board';
  if (!before.setupFirst && now.setupFirst) return panel.top < 0 ? 'panel' : null;
  if (!now.playing || now.playing === before.playing) return null;
  return firstRun || board.top < 0 || board.bottom > screenHeight ? 'board' : null;
}

/** The space left between the part brought in and the edge of the screen. */
const EDGE = 12;

/**
 * How far down the page has to go at the end of a run, so that the buttons of the next step ("Play again", "Start Cycle 2",
 * "Create a free account": `wayOn`) are on a phone's screen, and not under its lower edge. Only as far as needed, so the board
 * stays in view where there is room, and never past the top of the block they are in: the result is read first.
 *
 * `board` is given when the answer is on the board. A move typed (the keyboard was open) or a button far down in the panel leaves
 * the board pushed up: then the page goes back up (a negative number), as far as the buttons allow.
 */
export function wayOnShift(block: Place, wayOn: Place, screenHeight: number, board?: Place): number {
  const missing = wayOn.bottom + EDGE - screenHeight;
  if (missing > 0) return Math.max(0, Math.min(missing, block.top - EDGE));
  return board && board.top < EDGE ? Math.max(missing, board.top - EDGE) : 0;
}
