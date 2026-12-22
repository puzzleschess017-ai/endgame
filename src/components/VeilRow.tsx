import { SEGMENT_FRAME_CLASS, SettingRow, segmentClass } from './panelUi';
import { VEIL_LABEL, VEIL_OPTIONS, type Veil } from '../utils/veil';

/** "After hiding": the empty board, or the easier steps where something of the pieces stays. */
export default function VeilRow({ value, onChange, disabled }: { value: Veil; onChange: (veil: Veil) => void; disabled?: boolean }) {
  return (
    <SettingRow label="After hiding">
      <div className={`grid grid-cols-3 ${SEGMENT_FRAME_CLASS}`}>
        {VEIL_OPTIONS.map((veil) => (
          <button
            key={veil}
            type="button"
            data-testid={`veil-${veil}`}
            aria-pressed={value === veil}
            disabled={disabled}
            onClick={() => onChange(veil)}
            className={`${segmentClass(value === veil, true, true)} !whitespace-normal !text-[13px] leading-tight text-center`}
          >
            {VEIL_LABEL[veil]}
          </button>
        ))}
      </div>
    </SettingRow>
  );
}
