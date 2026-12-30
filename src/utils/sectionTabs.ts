// The endgames and the openings are two pages each: the trainer, and the lessons about the same thing. The menu has one entry for both, and
// two tabs over the page lead from one to the other (SectionTabs in components/gallery.tsx). Every page keeps its own address.
export interface SectionTab {
  href: string;
  label: string;
}

export const SECTIONS: SectionTab[][] = [
  [
    { href: '/endgame-trainer', label: 'Endgame Trainer' },
    { href: '/endgames', label: 'Endgame Theory' },
  ],
  [
    { href: '/opening-trainer', label: 'Opening Trainer' },
    { href: '/openings', label: 'Opening Theory' },
  ],
];

/** The tabs over a page: none on a lesson, which has its own way back to the list. */
export function tabsOf(path: string): SectionTab[] {
  return SECTIONS.find((tabs) => tabs.some((tab) => tab.href === path)) ?? [];
}

/** Whether two pages stand under the same tabs. */
export function sameSection(a: string, b: string): boolean {
  return a !== b && tabsOf(a).some((tab) => tab.href === b);
}
