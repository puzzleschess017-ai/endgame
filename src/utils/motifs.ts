// The tactical motifs a Woodpecker set can be drawn from. Each value is a Lichess puzzle theme (the `themes` column of
// the puzzle database lists them, separated by spaces), so a set of one motif is a plain filter on that column.
// Shared by the server (it checks the value) and the setup panel (it shows the labels).

export const MOTIFS = [
  { value: 'fork', label: 'Fork' },
  { value: 'pin', label: 'Pin' },
  { value: 'skewer', label: 'Skewer' },
  { value: 'discoveredAttack', label: 'Discovered attack' },
  { value: 'deflection', label: 'Deflection' },
  { value: 'attraction', label: 'Attraction' },
  { value: 'sacrifice', label: 'Sacrifice' },
  { value: 'hangingPiece', label: 'Hanging piece' },
  { value: 'exposedKing', label: 'Exposed king' },
  { value: 'kingsideAttack', label: 'Kingside attack' },
  { value: 'backRankMate', label: 'Back-rank mate' },
  { value: 'mateIn1', label: 'Mate in 1' },
  { value: 'mateIn2', label: 'Mate in 2' },
  { value: 'mateIn3', label: 'Mate in 3' },
  { value: 'promotion', label: 'Promotion' },
  { value: 'quietMove', label: 'Quiet move' },
  { value: 'defensiveMove', label: 'Defensive move' },
  { value: 'zugzwang', label: 'Zugzwang' },
] as const;

export type Motif = (typeof MOTIFS)[number]['value'];

export function isMotif(value: unknown): value is Motif {
  return typeof value === 'string' && MOTIFS.some((m) => m.value === value);
}

export function motifLabel(value: string | undefined): string | null {
  return MOTIFS.find((m) => m.value === value)?.label ?? null;
}

/** The LIKE pattern that finds a motif in the space-separated `themes` column (with a space added on both sides). */
export function motifPattern(motif: Motif): string {
  return `% ${motif} %`;
}
