import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { motifLabel } from '../utils/motifs';
import { puzzleIds, type SavedSet } from '../utils/savedSets';

const LEVELS: Record<string, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert', mixed: 'Mixed' };
const SMALL_BUTTON = 'min-h-[36px] shrink-0 rounded-lg px-3 text-[13px] font-bold cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]';

function Name({ set }: { set: SavedSet }) {
  const kind = set.own ? 'Your Games' : (motifLabel(set.config.motif) ?? (set.config.puzzleMode === 'endgame' ? 'Endgame' : null));
  return (
    <span className="flex flex-wrap gap-x-2 text-sm font-bold leading-snug text-white">
      {/* The puzzles of one's own games have no level. */}
      {!set.own && <span>{LEVELS[set.config.difficulty] ?? 'Mixed'}</span>}
      {kind && <span>{kind}</span>}
    </span>
  );
}

interface SavedSetsProps {
  sets: SavedSet[];
  /** The set that is being loaded. */
  opening: string | null;
  onOpen: (set: SavedSet) => void;
  onDelete: (id: string) => void;
}

/** The sets put away to go on with later, under the setup of Woodpecker. Deleting one asks once more in its own row. */
export default function SavedSets({ sets, opening, onOpen, onDelete }: SavedSetsProps) {
  const [asked, setAsked] = useState<string | null>(null);
  if (sets.length === 0) return null;
  return (
    <section aria-label="Saved sets" className="flex flex-col gap-2 border-t border-white/10 pt-3" data-testid="saved-sets">
      <h3 className="flex items-baseline justify-between text-sm font-bold text-white">
        <span>Saved sets</span>
        <span className="text-[13px] font-semibold text-white/65 tabular-nums">{sets.length}</span>
      </h3>
      <ul className="flex max-h-[236px] flex-col gap-1.5 overflow-y-auto" tabIndex={sets.length > 4 ? 0 : undefined}>
        {sets.map((set) => (
          <li key={set.id} className="flex min-h-[54px] shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-[#0d0d0d] px-3 py-1.5" data-testid="saved-set">
            {asked === set.id ? (
              <>
                <span className="min-w-0 flex-1 text-[13px] font-semibold text-[#ffd2cc]">Delete this set?</span>
                <button type="button" onClick={() => { setAsked(null); onDelete(set.id); }} className={`${SMALL_BUTTON} bg-[#8f3848] text-white hover:bg-[#a94255]`} data-testid="saved-set-delete">
                  Delete
                </button>
                <button type="button" onClick={() => setAsked(null)} className={`${SMALL_BUTTON} border border-white/20 text-white hover:border-white`}>
                  Cancel
                </button>
              </>
            ) : (
              <>
                <span className="flex min-w-0 flex-1 flex-col">
                  <Name set={set} />
                  <span className="flex flex-wrap gap-x-2 text-[12.5px] font-semibold text-white/65 tabular-nums">
                    {set.status === 'all_complete' ? (
                      <>
                        <span>{`All ${set.config.totalCycles} Cycles Finished`}</span>
                        <span>{`${puzzleIds(set).length} puzzles`}</span>
                      </>
                    ) : (
                      <>
                        <span>{`Cycle ${set.status === 'cycle_complete' ? set.cycle + 1 : set.cycle} of ${set.config.totalCycles}`}</span>
                        <span dir="ltr">{`${set.status === 'cycle_complete' ? 0 : set.index}/${puzzleIds(set).length}`}</span>
                      </>
                    )}
                  </span>
                </span>
                <button type="button" onClick={() => onOpen(set)} disabled={opening !== null} className={`${SMALL_BUTTON} bg-white text-[#0d0d0d] hover:bg-white/85`} data-testid="saved-set-open">
                  {opening === set.id ? 'Loading…' : set.status === 'all_complete' ? 'Open' : 'Continue'}
                </button>
                <button type="button" onClick={() => setAsked(set.id)} aria-label="Delete this set" title="Delete this set" className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/65 hover:text-white focus-visible:outline-2 focus-visible:outline-[#39ff88]" data-testid="saved-set-ask">
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
