import { useRef, useState, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/** A password field with an eye in it: a click shows what was typed, another one hides it again. */
export default function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  inputClass,
  aside,
  autoFocus,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
  inputClass: string;
  /** What stands at the end of the row of the label ("Forgot password?"). */
  aside?: ReactNode;
  autoFocus?: boolean;
}) {
  const [shown, setShown] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const toggle = () => {
    const field = input.current;
    const typing = field !== null && document.activeElement === field;
    const at = field?.selectionStart ?? null;
    setShown(!shown);
    // Browsers put the cursor at the start when the kind of the field changes: someone who is typing goes on where they were.
    if (typing && at !== null) requestAnimationFrame(() => field.setSelectionRange(at, at));
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-bold text-white">
          {label}
        </label>
        {aside}
      </div>
      <div className="relative">
        <input
          ref={input}
          id={id}
          data-testid={id}
          type={shown ? 'text' : 'password'}
          autoComplete={autoComplete}
          // Shown as text it is still a password: no capital at the start, no corrections, no spelling service.
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="At least 6 characters"
          autoFocus={autoFocus}
          className={`${inputClass} !pe-24 [&::-ms-reveal]:hidden`}
        />
        <button
          type="button"
          // The field keeps the cursor (and a phone its keyboard) while the eye is pressed.
          onMouseDown={(e) => e.preventDefault()}
          onClick={toggle}
          aria-label={shown ? 'Hide password' : 'Show password'}
          title={shown ? 'Hide password' : 'Show password'}
          aria-controls={id}
          data-testid={`${id}-eye`}
          className="absolute inset-y-0 end-0 px-3.5 inline-flex items-center justify-center gap-1.5 rounded-e-xl text-[13px] font-bold text-white/85 hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#39ff88]"
        >
          {shown ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
          <span aria-hidden="true">{shown ? 'Hide' : 'Show'}</span>
        </button>
      </div>
    </div>
  );
}
