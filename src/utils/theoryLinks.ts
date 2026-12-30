// The endgames and the openings are two pages each: the trainer, which the menu opens, and the lessons about the same thing. Every position
// and every opening leads to its own lesson; one link under the boards leads to the list of them all, and one over that list leads back.
export interface PageLink {
  href: string;
  label: string;
}

const PAIRS: ReadonlyArray<{ trainer: PageLink; theory: PageLink }> = [
  { trainer: { href: '/endgame-trainer', label: 'Endgame Trainer' }, theory: { href: '/endgames', label: 'Endgame Theory' } },
  { trainer: { href: '/opening-trainer', label: 'Opening Trainer' }, theory: { href: '/openings', label: 'Opening Theory' } },
];

/** The lessons of a trainer. */
export function theoryOf(trainer: string): PageLink | undefined {
  return PAIRS.find((pair) => pair.trainer.href === trainer)?.theory;
}

/** The trainer of a list of lessons: none for the motifs and the guides. */
export function trainerOf(theory: string): PageLink | undefined {
  return PAIRS.find((pair) => pair.theory.href === theory)?.trainer;
}
