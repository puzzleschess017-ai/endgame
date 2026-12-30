/**
 * What the end of a run says about a best that was not beaten: only when the run came near it. Far from it the number would only say
 * how bad the run was, and the best itself stands among the tiles anyway.
 */
export function nearBest(mine: number, best: number): string | null {
  const short = best - mine;
  if (best <= 0 || mine <= 0 || short < 0) return null;
  if (short === 0) return 'You matched your best';
  return short <= Math.max(3, Math.ceil(best * 0.25)) ? `${short} short of your best` : null;
}
