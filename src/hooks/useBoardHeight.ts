/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState, type RefObject } from 'react';

/** A small board leaves less room than a list needs: then the panel may go down to the end of the buttons under the board. */
const SMALL_PANEL_PX = 400;

/**
 * The greatest height for a panel beside the board, so that a long list scrolls inside it and never runs below the board.
 * `board` is a wrapper around the board alone, put straight into the `board` of TrainerLayout. Null where the panel is not
 * beside the board (phones and tablets): there it may be as long as it needs to be.
 */
export function useBoardHeight(board: RefObject<HTMLElement | null>): number | null {
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    const element = board.current;
    const column = element?.parentElement;
    if (!element || !column || typeof ResizeObserver === 'undefined') return;
    const wide = window.matchMedia('(min-width: 1024px)');
    const update = () =>
      setHeight(
        wide.matches
          ? Math.round(Math.max(element.getBoundingClientRect().height, Math.min(column.getBoundingClientRect().height, SMALL_PANEL_PX)))
          : null,
      );
    update();
    const observer = new ResizeObserver(update);
    observer.observe(column);
    wide.addEventListener?.('change', update);
    return () => {
      observer.disconnect();
      wide.removeEventListener?.('change', update);
    };
  }, [board]);
  return height;
}
