/** The top and bottom of something on the screen, in pixels from the top of the window. */
interface Box {
  top: number;
  bottom: number;
}

const GAP = 12;

/**
 * How far to scroll (down is positive) so that the board and the card with the question are both on the screen; 0 when they
 * already are. When the screen is too low for both, the card wins: without it there is nothing to answer.
 */
export function scrollToShow(board: Box, card: Box, windowHeight: number, header: number): number {
  const from = header + GAP;
  const to = windowHeight - GAP;
  const top = Math.min(board.top, card.top);
  const bottom = Math.max(board.bottom, card.bottom);
  let by = 0;
  if (top < from) by = top - from;
  if (bottom - by > to) by = bottom - to;
  // The bottom of the board may have pushed the card out at the top.
  if (card.top - by < from) by = card.top - from;
  return Math.round(by);
}
