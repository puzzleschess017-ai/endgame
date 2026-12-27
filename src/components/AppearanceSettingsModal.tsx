import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { AppearanceSettings } from '../types';
import { BOARD_THEME_PALETTES, BOARD_THEMES, PIECE_SETS, saveAppearanceSettings } from '../utils/appearance';

interface AppearanceSettingsModalProps {
  open: boolean;
  settings: AppearanceSettings;
  onChange: (next: AppearanceSettings) => void;
  onClose: () => void;
}

export default function AppearanceSettingsModal({
  open,
  settings,
  onChange,
  onClose,
}: AppearanceSettingsModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  const palette = BOARD_THEME_PALETTES[settings.boardTheme] ?? BOARD_THEME_PALETTES.green;

  const handleSelectTheme = (themeId: typeof settings.boardTheme) => {
    const next = { ...settings, boardTheme: themeId };
    onChange(next);
    saveAppearanceSettings(next);
  };

  const handleSelectPieceSet = (pieceSetId: typeof settings.pieceSet) => {
    const next = { ...settings, pieceSet: pieceSetId };
    onChange(next);
    saveAppearanceSettings(next);
  };

  const handleDone = () => {
    saveAppearanceSettings(settings);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#000000]/75 backdrop-blur-[2px] p-4"
      onClick={handleDone}
      role="dialog"
      aria-modal="true"
      aria-labelledby="board-settings-title"
    >
      {/* Small enough for the window of a laptop: the board behind it shows every choice at once. */}
      <div
        className="w-full max-w-[420px] max-h-full overflow-y-auto bg-[#171717] border border-white/15 rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.6)] px-4 pt-2 pb-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="board-settings-title" className="text-base font-bold text-white">
            Board Appearance
          </h2>
          <button
            type="button"
            onClick={handleDone}
            className="-me-2 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h3 className="mt-1 text-[13px] font-semibold text-white/70">Board colours</h3>
        {/* A colour needs no word under it: the name is there for a screen reader and under the mouse. On a phone two squares each, as wide as a finger. */}
        <div className="mt-2 grid grid-cols-9 max-sm:grid-cols-5 gap-2">
          {BOARD_THEMES.map((theme) => {
            const active = settings.boardTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => handleSelectTheme(theme.id)}
                aria-pressed={active}
                aria-label={theme.name}
                title={theme.name}
                data-testid={`board-theme-${theme.id}`}
                className={`aspect-square max-sm:aspect-[2/1] rounded-lg overflow-hidden grid grid-cols-2 grid-rows-2 max-sm:grid-rows-1 max-sm:[&>span:nth-child(n+3)]:hidden cursor-pointer outline-2 outline-offset-2 focus-visible:outline-white ${
                  active ? 'outline-[#39ff88]' : 'outline-transparent hover:outline-white/40'
                }`}
              >
                <span className={theme.lightClass} />
                <span className={theme.darkClass} />
                <span className={theme.darkClass} />
                <span className={theme.lightClass} />
              </button>
            );
          })}
        </div>

        <h3 className="mt-4 text-[13px] font-semibold text-white/70">Piece Set</h3>
        <div className="mt-2 grid grid-cols-5 gap-1.5">
          {PIECE_SETS.map((set) => {
            const active = settings.pieceSet === set.id;
            return (
              <button
                key={set.id}
                type="button"
                onClick={() => handleSelectPieceSet(set.id)}
                aria-pressed={active}
                data-testid={`piece-set-${set.id}`}
                className={`min-w-0 flex flex-col items-center gap-1 p-1 rounded-lg border cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
                  active ? 'bg-[#39ff88]/15 border-[#39ff88] text-white' : 'bg-[#0d0d0d] border-white/10 text-white/80 hover:border-white/40 hover:text-white'
                }`}
              >
                {/* On two squares of the player's own board: a black piece could not be seen on the dark button. */}
                <span className="grid grid-cols-2 w-full rounded overflow-hidden" aria-hidden="true">
                  <span style={{ backgroundColor: palette.dark }}>
                    <img src={`/pieces/${set.id}/wN.svg`} alt="" className="block w-full aspect-square object-contain select-none" draggable={false} />
                  </span>
                  <span style={{ backgroundColor: palette.light }}>
                    <img src={`/pieces/${set.id}/bQ.svg`} alt="" className="block w-full aspect-square object-contain select-none" draggable={false} />
                  </span>
                </span>
                <span className="max-[359px]:sr-only text-[11px] leading-tight font-semibold whitespace-nowrap">{set.name}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleDone}
          className="mt-4 ms-auto block px-5 rounded-xl btn-shine bg-[#39ff88] hover:bg-[#5cff9d] text-[#0d0d0d] text-sm font-bold transition-all duration-150 cursor-pointer min-h-[40px]"
        >
          Done
        </button>
      </div>
    </div>
  );
}
