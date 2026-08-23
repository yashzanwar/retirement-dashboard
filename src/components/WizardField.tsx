interface Props {
  label: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  step?: number;
  autoFocus?: boolean;
}

// Large, touch-friendly numeric input used in the onboarding wizard.
export function WizardField({ label, value, onChange, suffix, step = 1, autoFocus }: Props) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm text-slate-400">{label}</span>
      <div className="flex items-baseline gap-2 rounded-2xl border border-slate-700 bg-slate-800/60 px-4 py-3 focus-within:border-sky-400">
        <input
          type="number"
          inputMode="decimal"
          autoFocus={autoFocus}
          className="w-full bg-transparent text-3xl font-bold text-white focus:outline-none"
          value={Number.isFinite(value) ? value : 0}
          step={step}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            onChange(Number.isFinite(v) ? v : 0);
          }}
        />
        {suffix ? <span className="text-lg text-slate-400">{suffix}</span> : null}
      </div>
    </label>
  );
}
