import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Share2, type LucideIcon } from 'lucide-react';
import { SECONDARY_BUTTON_CLASS } from './panelUi';
import { renderShareCard, shareFileName, type ShareCardSpec } from '../utils/shareCard';

/** Copies with a hidden text box: works where the Clipboard API is blocked (in-app browsers, some settings). */
function copyWithTextarea(text: string): boolean {
  const box = document.createElement('textarea');
  box.value = text;
  box.setAttribute('readonly', '');
  box.style.position = 'fixed';
  box.style.top = '0';
  box.style.left = '0';
  box.style.opacity = '0';
  document.body.appendChild(box);
  box.focus();
  box.select();
  box.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(box);
  return ok;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // blocked: try the older way
  }
  return copyWithTextarea(text);
}

function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Shares a short text: the phone's share sheet where there is one (WhatsApp, Instagram, …), else it is copied
 * to the clipboard and the button says so. If nothing works, the text is shown, selected, to copy by hand.
 * With a `card`, a picture of the result goes along on a phone (for an Instagram story), and "Save picture"
 * downloads it anywhere.
 */
export default function ShareButton({ text, label = 'Share result', card, compact = false, icon: Icon = Share2, testId = 'share-result' }: { text: string; label?: string; card?: ShareCardSpec; compact?: boolean; icon?: LucideIcon; testId?: string }) {
  const [copied, setCopied] = useState(false);
  const [showText, setShowText] = useState(false);
  const timer = useRef<number | null>(null);
  const textRef = useRef<HTMLTextAreaElement | null>(null);
  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    if (showText) textRef.current?.select();
  }, [showText]);

  const flashCopied = () => {
    setCopied(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2500);
  };

  const pictureFile = async (): Promise<File | null> => {
    if (!card) return null;
    const blob = await renderShareCard(card);
    return blob ? new File([blob], shareFileName(card.kicker), { type: 'image/png' }) : null;
  };

  const savePicture = async () => {
    const file = await pictureFile();
    if (file) download(file, file.name);
  };

  const share = async () => {
    const phone = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    if (phone && card && typeof navigator.share === 'function' && typeof navigator.canShare === 'function') {
      const file = await pictureFile();
      if (file && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], text });
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          // sharing a picture is not allowed here: share the text
        }
      }
    }
    if (phone && typeof navigator.share === 'function') {
      try {
        await navigator.share({ text });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return; // the share sheet was closed
        // the share sheet is not allowed here: copy instead
      }
    }
    if (await copyText(text)) {
      flashCopied();
      setShowText(false);
    } else {
      setShowText(true);
    }
  };

  const copyOnly = async () => {
    if (await copyText(text)) flashCopied();
    else setShowText(true);
  };

  // compact: two small links side by side ("Share result · Save as picture"), under a screen that has its own big button.
  const linkClass = 'inline-flex items-center gap-1.5 text-sm font-semibold text-white/70 hover:text-white underline underline-offset-4 cursor-pointer';
  return (
    <div className="flex flex-col gap-2">
      {compact && (
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <button type="button" onClick={() => void share()} data-testid={testId} className={linkClass}>
            {copied ? <Check className="w-4 h-4 text-[#39ff88]" aria-hidden="true" /> : <Icon className="w-4 h-4" aria-hidden="true" />}
            {copied ? 'Copied! Paste it anywhere' : label}
          </button>
          {card && (
            <button type="button" onClick={() => void savePicture()} data-testid="save-picture" className={linkClass}>
              <Download className="w-4 h-4" aria-hidden="true" /> Save as picture
            </button>
          )}
        </div>
      )}
      {!compact && (
      <button
        type="button"
        onClick={() => void share()}
        data-testid={testId}
        className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2`}
      >
        {copied ? <Check className="w-4 h-4 text-[#39ff88]" aria-hidden="true" /> : <Icon className="w-4 h-4" aria-hidden="true" />}
        {copied ? 'Copied! Paste it anywhere' : label}
      </button>
      )}
      {card && !compact && (
        <button
          type="button"
          onClick={() => void savePicture()}
          data-testid="save-picture"
          className="self-center inline-flex items-center gap-1.5 text-sm font-semibold text-white/70 hover:text-white underline underline-offset-4 cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" /> Save as picture
        </button>
      )}
      <span className="sr-only" aria-live="polite">{copied ? 'Result copied to the clipboard' : ''}</span>
      {showText && (
        <div className="flex flex-col gap-1.5" data-testid="share-text">
          <label htmlFor="share-text-box" className="text-xs font-semibold text-white/70">
            Copy this and paste it anywhere:
          </label>
          <textarea
            id="share-text-box"
            ref={textRef}
            readOnly
            rows={3}
            value={text}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full resize-none rounded-lg bg-[#101b2f] border border-white/10 p-2.5 text-xs font-medium text-white/85"
          />
          <button type="button" onClick={() => void copyOnly()} className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white underline underline-offset-4">
            <Copy className="w-3.5 h-3.5" aria-hidden="true" /> Try copying again
          </button>
        </div>
      )}
    </div>
  );
}
