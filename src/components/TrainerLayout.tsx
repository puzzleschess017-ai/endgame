import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Minus, Plus, Settings } from 'lucide-react';
import type { AppearanceSettings } from '../types';
import { boardSizeClassFor, stepBoardSize } from '../utils/appearance';
import AppShell from './AppShell';
import AppearanceSettingsModal from './AppearanceSettingsModal';
import PageAbout from './PageAbout';
import { currentPath } from './Sidebar';
import { useAuth } from '../auth';
import { TRAINING_TEXTS } from '../utils/pageText';

interface TrainerLayoutProps {
  username?: string;
  /** Board size, colours and piece set (from `useAppearance`). */
  appearance: AppearanceSettings;
  onAppearanceChange: (next: AppearanceSettings) => void;
  /** The board itself. */
  board: ReactNode;
  /** Right-hand panel (setup, run info, results). */
  panel: ReactNode;
  /** Under the board and its size buttons, in the same column (it does not scroll with the panel). */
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
  /** No board size or board settings buttons (pages without a chessboard, like the blindfold drills). */
  hideBoardControls?: boolean;
  /** On a wide screen the panel stays in view while the page scrolls (for short panels with a clock, like Coordinates). */
  stickyPanel?: boolean;
}

const ROUND_BUTTON_CLASS =
  'p-2 rounded-xl bg-[#16233b] border border-white/15 hover:border-[#39ff88] hover:text-[#39ff88] disabled:opacity-40 disabled:cursor-not-allowed text-white transition-all duration-150 shadow-sm cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center';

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
  belowBoard,
  footer,
  children,
  setupFirst = false,
  hideBoardControls = false,
  stickyPanel = false,
}: TrainerLayoutProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { session } = useAuth();
  // The page's own heading and, for a visitor without an account, what the mode is (src/utils/pageText.ts).
  const text = TRAINING_TEXTS[currentPath().replace(/\/+$/, '') || '/'];

  const smaller = stepBoardSize(appearance.boardSize, -1);
  const larger = stepBoardSize(appearance.boardSize, 1);
  const resize = (boardSize: number) => onAppearanceChange({ ...appearance, boardSize });

  // The run has just started on a phone: the board moved back above the panel, so bring it into view.
  const boardRef = useRef<HTMLElement | null>(null);
  const wasSetup = useRef(setupFirst);
  useEffect(() => {
    const started = wasSetup.current && !setupFirst;
    wasSetup.current = setupFirst;
    if (!started || !window.matchMedia?.('(max-width: 1023px)').matches) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    boardRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }, [setupFirst]);

  return (
    <>
      <AppShell username={username}>
        {/* The board is the page, so the heading is for screen readers and search engines; the text under the trainer repeats it. */}
        {text && <h1 className="sr-only">{text.h1}</h1>}
        <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6 lg:gap-8 pt-1 xl:pt-0">
          <section
            ref={boardRef}
            className={`scroll-mt-3 w-full ${boardSizeClassFor(appearance.boardSize)} transition-[max-width] duration-200 ease-out flex flex-col gap-3 shrink-0`}
          >
            {board}

            {!hideBoardControls && (
            <div className="flex items-center justify-between px-0.5">
              <div className="flex items-center gap-2" role="group" aria-label="Board size">
                <button
                  type="button"
                  onClick={() => resize(smaller)}
                  disabled={smaller === appearance.boardSize}
                  className={ROUND_BUTTON_CLASS}
                  aria-label="Decrease board size"
                  title="Decrease board size"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => resize(larger)}
                  disabled={larger === appearance.boardSize}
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

            {belowBoard}
          </section>

          <aside
            // Before a run (the setup): on big screens the panel never runs below the screen. A long setup scrolls inside
            // the panel and its Start button stays at the bottom, so everything is on one screen without scrolling the page;
            // the questions and answers of the page come below.
            className={`w-full max-w-[560px] lg:w-[370px] shrink-0 ${
              setupFirst ? 'max-lg:order-first lg:max-h-[calc(100dvh-136px)] xl:max-h-[calc(100dvh-124px)] lg:overflow-y-auto lg:rounded-2xl setup-scroll' : ''
            } ${
              stickyPanel ? 'lg:sticky lg:top-3 xl:top-[92px] lg:self-start' : ''
            }`}
          >{panel}</aside>
        </div>
        {text && !session && <PageAbout text={text} />}
        {footer}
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
