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
      <div
        className="w-full max-w-[500px] bg-[#171717] border border-white/15 rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.6)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h2 id="board-settings-title" className="text-base font-bold text-white">
            Board Appearance
          </h2>
          <button
            type="button"
            onClick={handleDone}
            className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Board Colors */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold text-white">Board colours</h3>
            <div className="grid grid-cols-3 gap-2.5">
              {BOARD_THEMES.map((theme) => {
                const active = settings.boardTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => handleSelectTheme(theme.id)}
                    aria-pressed={active}
                    className={`min-w-0 flex items-center gap-2.5 p-2.5 max-sm:flex-col max-sm:gap-1 max-sm:p-2 rounded-xl border text-left transition-all duration-150 cursor-pointer min-h-[46px] focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
                      active
                        ? 'bg-[#39ff88]/15 border-[#39ff88] text-white'
                        : 'bg-[#0d0d0d] border-white/10 text-white/85 hover:border-white/40 hover:text-white'
                    }`}
                  >
                    <span
                      className="w-7 h-7 rounded-md overflow-hidden grid grid-cols-2 grid-rows-2 shrink-0 border border-black/25"
                      aria-hidden="true"
                    >
                      <span className={theme.lightClass} />
                      <span className={theme.darkClass} />
                      <span className={theme.darkClass} />
                      <span className={theme.lightClass} />
                    </span>
                    <span className="fit-text block w-full max-sm:text-center whitespace-nowrap overflow-hidden text-[13px] sm:text-sm font-semibold">{theme.name}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Piece Sets */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold text-white">Piece Set</h3>
            <div className="grid grid-cols-3 gap-2.5">
              {PIECE_SETS.map((set) => {
                const active = settings.pieceSet === set.id;
                return (
                  <button
                    key={set.id}
                    type="button"
                    onClick={() => handleSelectPieceSet(set.id)}
                    aria-pressed={active}
                    data-testid={`piece-set-${set.id}`}
                    className={`min-w-0 flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
                      active
                        ? 'bg-[#39ff88]/15 border-[#39ff88] text-white'
                        : 'bg-[#0d0d0d] border-white/10 text-white/85 hover:border-white/40 hover:text-white'
                    }`}
                  >
                    {/* On two squares of the player's own board: a black piece could not be seen on the dark button. */}
                    <span className="grid grid-cols-2 w-full max-w-[96px] rounded-lg overflow-hidden" aria-hidden="true">
                      <span style={{ backgroundColor: palette.dark }}>
                        <img src={`/pieces/${set.id}/wN.svg`} alt="" className="block w-full aspect-square object-contain select-none" draggable={false} />
                      </span>
                      <span style={{ backgroundColor: palette.light }}>
                        <img src={`/pieces/${set.id}/bQ.svg`} alt="" className="block w-full aspect-square object-contain select-none" draggable={false} />
                      </span>
                    </span>
                    <span className="fit-text block w-full text-center whitespace-nowrap overflow-hidden text-[13px] sm:text-sm font-semibold">{set.name}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="px-5 py-3.5 border-t border-white/10 bg-[#141414] flex justify-end">
          <button
            type="button"
            onClick={handleDone}
            className="px-5 py-2.5 rounded-xl btn-shine bg-[#39ff88] hover:bg-[#5cff9d] text-[#0d0d0d] text-sm font-bold transition-all duration-150 cursor-pointer min-h-[40px]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
