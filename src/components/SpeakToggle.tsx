import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { canSpeak, loadSpeakMoves, saveSpeakMoves } from '../utils/speech';

/** "Read moves aloud" on or off (blindfold training). Not shown in a browser that cannot speak. */
export default function SpeakToggle() {
  const [on, setOn] = useState(() => loadSpeakMoves());
  const [supported, setSupported] = useState(false);
  useEffect(() => setSupported(canSpeak()), []);
  if (!supported) return null;
  return (
    <button
      type="button"
      aria-pressed={on}
      data-testid="speak-toggle"
      onClick={() => {
        saveSpeakMoves(!on);
        setOn(!on);
      }}
      className={`inline-flex items-center justify-center gap-2 min-h-[38px] rounded-xl border px-3 text-sm font-bold transition-colors ${
        on ? 'border-[#39ff88]/50 bg-[#39ff88]/10 text-[#39ff88]' : 'border-white/15 bg-white/[0.04] text-white/80 hover:text-white'
      }`}
    >
      {on ? <Volume2 className="w-4 h-4" aria-hidden="true" /> : <VolumeX className="w-4 h-4" aria-hidden="true" />}
      {on ? 'Moves read aloud (English): on' : 'Read moves aloud (English)'}
    </button>
  );
}
