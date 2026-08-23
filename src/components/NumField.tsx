interface Props {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  suffix?: string;
  isPercent?: boolean;
  hint?: string;
}

export function NumField({ label, value, onChange, step = 1, suffix, isPercent, hint }: Props) {
  const display = isPercent ? +(value * 100).toFixed(2) : value;
  return (
    <label className="block">
      <span className="mb-1 flex items-center justify-between text-xs text-slate-400">
        <span>{label}</span>
        {hint ? <span className="text-slate-600">{hint}</span> : null}
      </span>
      <div className="flex items-center gap-1">
        <input
          type="number"
          className="w-full rounded-md border border-slate-700 bg-slate-800 px-2 py-1.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
          value={Number.isFinite(display) ? display : 0}
          step={step}
          onChange={(e) => {
            const raw = parseFloat(e.target.value);
            const v = Number.isFinite(raw) ? raw : 0;
            onChange(isPercent ? v / 100 : v);
          }}
        />
        {suffix ? <span className="text-xs text-slate-500">{suffix}</span> : null}
      </div>
    </label>
  );
}
