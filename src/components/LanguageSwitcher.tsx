import { useEffect, useRef, useState } from 'react';
import { Check, Globe } from 'lucide-react';
import { LANGUAGES, currentLang, setLang, tr } from '../i18n';
import Flag from './Flag';

/** A small button with the language code; it opens a list of the nine languages. Choosing one reloads the page. */
export default function LanguageSwitcher({ compact = false, up = true }: { compact?: boolean; up?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement | null>(null);
  const current = LANGUAGES.find((l) => l.code === currentLang) ?? LANGUAGES[0];

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        data-testid="language-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${current.short}, ${tr('Language')}: ${current.native}`}
        title={tr('Language')}
        onClick={() => setOpen((v) => !v)}
        className={`rounded-xl text-white/85 hover:text-[#39ff88] hover:bg-[#16233b] border border-transparent hover:border-white/15 cursor-pointer flex items-center justify-center gap-1.5 text-xs font-bold min-h-[40px] focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
          compact ? 'min-w-[40px] px-1.5' : 'px-2.5'
        }`}
      >
        {/* In the narrow top bar of a phone "EN" alone says it; the globe comes back from 640 px. */}
        <Globe className={`w-4 h-4 ${compact ? 'hidden sm:block' : ''}`} aria-hidden="true" />
        {current.short}
      </button>
      {open && (
        <ul
          role="listbox"
          data-testid="language-list"
          className={`absolute z-[400] w-[200px] max-h-[70vh] overflow-y-auto ${compact || !up ? 'right-0' : 'left-0'} ${
            up && !compact ? 'bottom-full mb-2' : 'top-full mt-2'
          } bg-[#16233b] border border-white/15 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.6)] p-2 flex flex-col gap-0.5`}
        >
          {LANGUAGES.map((l) => (
            <li key={l.code} role="option" aria-selected={l.code === currentLang}>
              <button
                type="button"
                data-testid={`language-${l.code}`}
                onClick={() => (l.code === currentLang ? setOpen(false) : setLang(l.code))}
                className={`flex items-center justify-between gap-2 w-full px-3 py-2 rounded-lg text-sm font-semibold cursor-pointer text-left hover:bg-white/5 ${
                  l.code === currentLang ? 'text-[#39ff88]' : 'text-white/85'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Flag code={l.code} />
                  <span>{l.native}</span>
                </span>
                {l.code === currentLang && <Check className="w-4 h-4" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
