import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Minus, Plus, Settings } from 'lucide-react';
import type { AppearanceSettings } from '../types';
import { boardSteps, clampBoardSize } from '../utils/appearance';
import AppShell from './AppShell';
import AppearanceSettingsModal from './AppearanceSettingsModal';
import PageAbout from './PageAbout';
import { currentPath } from './Sidebar';
import { useAuth } from '../auth';
import { TRAINING_TEXTS } from '../utils/pageText';
import { partToShow, wayOnShift } from '../utils/phoneView';

interface TrainerLayoutProps {
  username?: string;
  /** Board size, colours and piece set (from `useAppearance`). */
  appearance: AppearanceSettings;
  onAppearanceChange: (next: AppearanceSettings) => void;
  /** The board itself. */
  board: ReactNode;
  /** Right-hand panel (setup, run info, results). */
  panel: ReactNode;
  /** One line above the board on phones and tablets while a run is on (src/components/PhoneBar.tsx). */
  phoneBar?: ReactNode;
  /**
   * Right under the board, over its size buttons, for phones: there the panel is lower down, off the screen, so what the player
   * needs next (the box to type a move in, "Next puzzle") stands here and not in the panel.
   */
  belowBoard?: ReactNode;
  /** Full width, under the board and the panel (the common questions of the page). */
  footer?: ReactNode;
  /** Modals and other overlays. */
  children?: ReactNode;
  /**
   * True before a run starts (the setup with the Start button). On a phone the panel then comes above the board,
   * so Start is on the first screen; once the run starts, the board is first again and comes into view.
   */
  setupFirst?: boolean;
  /**
   * True while the player is at the board. "Play again" and "Next puzzle" sit in the panel, under the board on a phone, and
   * go on without the setup: when this turns true again (or to another number, for a page that starts over while playing)
   * the board comes back into view there. False when the run is over, 0 when a puzzle is over and the run is not: then the page
   * goes down until the buttons of the next step are on the screen. They are marked with `data-way-on`, in `belowBoard` or in the
   * panel (there the last one marked counts).
   */
  playing?: boolean | number;
  /** No board size or board settings buttons (pages without a chessboard, like the blindfold drills). */
  hideBoardControls?: boolean;
  /** On a wide screen the panel stays in view while the page scrolls (for short panels with a clock, like Coordinates). */
  stickyPanel?: boolean;
  /** The size and the settings of the board stand right under it, above what `belowBoard` holds. */
  controlsFirst?: boolean;
  /** A page to choose from, in the whole width: while it is given, there is no board and no panel, and it has the heading (h1). */
  instead?: ReactNode;
}

const ROUND_BUTTON_CLASS =
  'p-2 rounded-xl bg-[#171717] border border-white/15 hover:border-[#39ff88] hover:text-[#39ff88] disabled:opacity-40 disabled:cursor-not-allowed text-white transition-all duration-150 shadow-sm cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center';

/**
 * Page frame shared by Woodpecker and every training mode: the menu on the left, then the board and
 * the right-hand panel, always in the same place and the same width. Under the board sit the board
 * size buttons and the board settings (colours, pieces), so every mode can resize its board.
 * New modes should use this too.
 */
export default function TrainerLayout({
  username,
  appearance,
  onAppearanceChange,
  board,
  panel,
  phoneBar,
  belowBoard,
  footer,
  children,
  setupFirst = false,
  playing = false,
  hideBoardControls = false,
  stickyPanel = false,
  controlsFirst = false,
  instead,
}: TrainerLayoutProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { session } = useAuth();
  // The page's own heading and, for a visitor without an account, what the mode is (src/utils/pageText.ts).
  const text = TRAINING_TEXTS[currentPath().replace(/\/+$/, '') || '/'];

  // How big the board can be here: as wide as its place, and on big screens no higher than the window (the class of the section).
  const [room, setRoom] = useState(Infinity);
  const { smaller, larger } = boardSteps(appearance.boardSize, room);
  const resize = (boardSize: number) => onAppearanceChange({ ...appearance, boardSize });

  const boardRef = useRef<HTMLElement | null>(null);
  const belowRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const measure = () => {
      const width = boardRef.current?.parentElement?.clientWidth || Infinity;
      setRoom(window.matchMedia?.('(min-width: 1280px)').matches ? Math.min(width, window.innerHeight - 228) : width);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [!instead]);
  // On a phone a button of the panel starts a run or goes back to the setup, and the end of a run puts new buttons under the
  // board: bring what comes next into view.
  const last = useRef({ setupFirst, playing });
  /** False until the first run since the page was opened. */
  const ran = useRef(!!playing);
  useEffect(() => {
    const before = last.current;
    const now = { setupFirst, playing };
    last.current = now;
    const firstRun = !ran.current && !!playing;
    if (playing) ran.current = true;
    const board = boardRef.current;
    const panel = panelRef.current;
    if (!board || !panel || !window.matchMedia?.('(max-width: 1023px)').matches) return;
    const behavior = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    const part = partToShow(before, now, board.getBoundingClientRect(), panel.getBoundingClientRect(), window.innerHeight, firstRun);
    if (part) {
      // Not returned from the effect: in newer browsers the scroll calls give back a promise, and React would take it for a clean-up.
      (part === 'board' ? board : panel).scrollIntoView({ behavior, block: 'start' });
      return;
    }
    if (now.playing || now.playing === before.playing) return;
    // Measured in the next frame: by then the text is in the language of the page, which can make the panel higher.
    const frame = window.requestAnimationFrame(() => {
      const under = belowRef.current?.querySelector('[data-way-on]');
      const wayOn = under ?? [...panel.querySelectorAll('[data-way-on]')].at(-1);
      if (!wayOn) return;
      const by = wayOnShift(
        ((under && belowRef.current) || panel).getBoundingClientRect(),
        wayOn.getBoundingClientRect(),
        window.innerHeight,
        // Between two puzzles the answer is on the board.
        playing === 0 ? board.getBoundingClientRect() : undefined,
      );
      if (by) window.scrollBy({ top: by, behavior });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [setupFirst, playing]);

  const under = belowBoard && <div ref={belowRef}>{belowBoard}</div>;

  return (
    <>
      <AppShell username={username} calm>
        {/* The board is the page, so the heading is for screen readers and search engines; the text under the trainer repeats it. */}
        {text && !instead && <h1 className="sr-only">{text.h1}</h1>}
        {instead ?? (
        <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6 lg:gap-8 pt-1 xl:pt-0">
          <section
            ref={boardRef}
            // On big screens the board (with its buttons under it) never runs below the screen, whatever size was chosen.
            style={{ ['--board-max' as string]: `${clampBoardSize(appearance.boardSize)}px` }}
            className="scroll-mt-3 w-full max-w-[var(--board-max)] xl:max-w-[min(var(--board-max),calc(100dvh-228px))] transition-[max-width] duration-200 ease-out flex flex-col gap-3 shrink-0"
          >
            {phoneBar && <div className="lg:hidden">{phoneBar}</div>}
            {board}
            {!controlsFirst && under}

            {!hideBoardControls && (
            <div className="flex items-center justify-between px-0.5">
              <div className="flex items-center gap-2" role="group" aria-label="Board size">
                <button
                  type="button"
                  onClick={() => smaller && resize(smaller)}
                  disabled={!smaller}
                  className={ROUND_BUTTON_CLASS}
                  aria-label="Decrease board size"
                  title="Decrease board size"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => larger && resize(larger)}
                  disabled={!larger}
                  className={ROUND_BUTTON_CLASS}
                  aria-label="Increase board size"
                  title="Increase board size"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className={ROUND_BUTTON_CLASS}
                aria-label="Board settings"
                title="Board settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
            )}
            {controlsFirst && under}
          </section>

          <aside
            ref={panelRef}
            className={`scroll-mt-3 w-full max-w-[560px] lg:w-[370px] xl:w-[400px] shrink-0 ${setupFirst ? 'max-lg:order-first' : ''} ${
              stickyPanel ? 'lg:sticky lg:top-3 xl:top-[92px] lg:self-start' : ''
            }`}
          >{panel}</aside>
        </div>
        )}
        {text && !session && <PageAbout text={text} />}
        {/* Not on a big screen: there the board, the panel and the links at the bottom fill the window without scrolling. */}
        {footer && <div className="xl:hidden">{footer}</div>}
      </AppShell>

      <AppearanceSettingsModal
        open={settingsOpen}
        settings={appearance}
        onChange={onAppearanceChange}
        onClose={() => setSettingsOpen(false)}
      />
      {children}
    </>
  );
}
