import { useEffect, useRef, useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { SECONDARY_BUTTON_CLASS } from './panelUi';

/**
 * Shares a short text: the phone's share sheet where there is one (WhatsApp, Instagram, …), else it is copied
 * to the clipboard and the button says so.
 */
export default function ShareButton({ text, label = 'Share result' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  const share = async () => {
    setFailed(false);
    const touch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    if (touch && typeof navigator.share === 'function') {
      try {
        await navigator.share({ text });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return; // closed the share sheet
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setFailed(true);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={() => void share()}
        data-testid="share-result"
        className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2`}
      >
        {copied ? <Check className="w-4 h-4 text-[#4ade80]" aria-hidden="true" /> : <Share2 className="w-4 h-4" aria-hidden="true" />}
        {copied ? 'Copied! Paste it anywhere' : label}
      </button>
      <span className="sr-only" aria-live="polite">{copied ? 'Result copied to the clipboard' : ''}</span>
      {failed && (
        <p className="text-xs font-medium text-white/70 whitespace-pre-line select-all bg-[#252e3b] rounded-lg p-2.5" data-testid="share-text">
          {text}
        </p>
      )}
    </div>
  );
}
