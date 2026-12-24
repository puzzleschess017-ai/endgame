// The three parts of the theory, in the order of the buttons over the lessons (src/pages/theory/TheoryPage.tsx). The menu has
// one entry for all of them. The numbers of lessons are written here, so a page does not load the lessons of the other two
// parts only to count them (a test compares them with src/theory).
import type { RailIconName } from '../components/RailIcons';

export interface TheoryPart {
  /** The address of its lessons: every part keeps its own, search engines know them. */
  base: string;
  label: string;
  icon: RailIconName;
  lessons: number;
}

export const THEORY_PARTS: TheoryPart[] = [
  { base: '/openings', label: 'Openings', icon: 'openings', lessons: 24 },
  { base: '/tactics', label: 'Tactics', icon: 'tactics', lessons: 10 },
  { base: '/endgames', label: 'Endgames', icon: 'endgames', lessons: 12 },
];

/** True for the page of a part itself (/tactics), not for its lessons (/tactics/fork). */
export function isTheoryPart(path: string): boolean {
  return THEORY_PARTS.some((part) => part.base === path);
}

/** True for a part and for everything in it. */
export function isTheoryPath(path: string): boolean {
  return THEORY_PARTS.some((part) => path === part.base || path.startsWith(`${part.base}/`));
}
