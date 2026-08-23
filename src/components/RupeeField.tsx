import { useEffect, useState } from 'react';

// Formats a number with Indian digit grouping (1,00,000).
function group(n: number): string {
  if (!Number.isFinite(n)) return '';
  return Math.round(n).toLocaleString('en-IN');
}

// Parses a user-typed string that may contain commas/spaces into a number.
function parse(s: string): number {
  const cleaned = s.replace(/[₹,\s]/g, '');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

interface Props {
  label: string;
  value: number; // rupees
  onChange: (v: number) => void;
  hint?: string;
  autoFocus?: boolean;
  large?: boolean;
}

export function RupeeField({ label, value, onChange, hint, autoFocus, large }: Props) {
  const [text, setText] = useState(group(value));
  const [focused, setFocused] = useState(false);

  // Keep the field in sync when the value changes externally, but not while typing.
  useEffect(() => {
    if (!focused) setText(group(value));
  }, [value, focused]);

  return (
    <label className="block">
      <span className="mb-1 flex items-center justify-between text-xs text-slate-400">
        <span>{label}</span>
        {hint ? <span className="text-slate-600">{hint}</span> : null}
      </span>
      <div
        className={`flex items-baseline gap-2 rounded-md border border-slate-700 bg-slate-800 focus-within:border-indigo-500 ${
          large ? 'rounded-2xl bg-slate-800/60 px-4 py-3' : 'px-2 py-1.5'
        }`}
      >
        <span className={large ? 'text-lg text-slate-400' : 'text-xs text-slate-500'}>₹</span>
        <input
          type="text"
          inputMode="numeric"
          autoFocus={autoFocus}
          className={`w-full bg-transparent text-slate-100 focus:outline-none ${large ? 'text-3xl font-bold' : 'text-sm'}`}
          value={text}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => {
            setText(e.target.value);
            onChange(parse(e.target.value));
          }}
        />
      </div>
    </label>
  );
}
