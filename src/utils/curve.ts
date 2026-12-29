/** How hard the puzzles of a run are: the rating to aim at for some of them, in order. */
export type Curve = ReadonlyArray<readonly [puzzle: number, rating: number]>;

/** The rating to aim at for puzzle number `n` of a run: a straight line between two points of the curve, and after the last point as steep as before it. */
export function ratingAt(curve: Curve, n: number): number {
  const next = curve.findIndex(([puzzle]) => n <= puzzle);
  const to = next === -1 ? curve.length - 1 : Math.max(1, next);
  const [fromPuzzle, fromRating] = curve[to - 1];
  const [toPuzzle, toRating] = curve[to];
  return Math.round(fromRating + ((n - fromPuzzle) * (toRating - fromRating)) / (toPuzzle - fromPuzzle));
}
