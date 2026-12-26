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
 * the board after Start, and after "Play again" or "Next puzzle" when some of it is off the screen; the panel after
 * "Change settings" or "Back", when its heading is off the screen.
 */
export function partToShow(before: RunState, now: RunState, board: Place, panel: Place, screenHeight: number): 'board' | 'panel' | null {
  if (before.setupFirst && !now.setupFirst) return 'board';
  if (!before.setupFirst && now.setupFirst) return panel.top < 0 ? 'panel' : null;
  if (!now.playing || now.playing === before.playing) return null;
  return board.top < 0 || board.bottom > screenHeight ? 'board' : null;
}
