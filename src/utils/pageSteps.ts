// Pages with something to choose first (an endgame; an opening and then one of its lines) put what is open into the address, each
// time as one more step in the history of the browser: its Back button, and the one of a phone, leads to the choice again and not
// away from the page. An entry of the history knows the steps before it, so a button on the page can go back over them too.

/** These pages read their address themselves when it changes by a step; src/main.tsx leaves them as they are then. */
export const PAGES_WITH_STEPS: readonly string[] = ['/endgame-trainer', '/opening-trainer'];

const stepsBefore = (): string[] => {
  const steps: unknown = window.history.state?.steps;
  return Array.isArray(steps) ? steps : [];
};
/** `query`: the part of the address after the "?", or '' for the page as it starts. */
const addressOf = (query: string) => window.location.pathname + (query && `?${query}`);

/** One step further, from the one that is open now. */
export function stepTo(query: string, from: string): void {
  window.history.pushState({ steps: [...stepsBefore(), from] }, '', addressOf(query));
}

/** Another one in the place of this step: the next line, the next endgame. */
export function swapStep(query: string): void {
  window.history.replaceState(window.history.state, '', addressOf(query));
}

/**
 * Back to an earlier step. True: the browser goes there, and says so with `popstate`. False: there is no such step (a lesson has
 * led straight to an endgame), so the address has been changed and the page shows the rest.
 */
export function stepBack(query: string): boolean {
  const steps = stepsBefore();
  const at = steps.lastIndexOf(query);
  if (at < 0) swapStep(query);
  else window.history.go(at - steps.length);
  return at >= 0;
}

/** Calls `show` when the visitor goes back or forward to another step of this page. Returns the clean-up. */
export function onStep(show: () => void): () => void {
  const here = window.location.pathname;
  const onPop = () => {
    if (window.location.pathname === here) show();
  };
  window.addEventListener('popstate', onPop);
  return () => window.removeEventListener('popstate', onPop);
}
