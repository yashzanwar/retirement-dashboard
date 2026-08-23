import { useMemo } from 'react';
import { usePlanStore } from '../store';
import { expandGoals } from '../model/goals';
import { formatINR } from '../format';

export function GoalTimeline() {
  const p = usePlanStore((s) => s.params);
  const flows = useMemo(() => expandGoals(p), [p]);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      <h3 className="mb-3 text-sm font-semibold text-slate-300">Goal timeline</h3>
      <div className="relative max-h-72 space-y-0 overflow-auto pr-2">
        {flows.map((f, i) => (
          <div key={i} className="relative flex gap-3 pb-4 pl-5">
            <span className="absolute left-0 top-1 h-full w-px bg-slate-700" />
            <span className="absolute left-[-4px] top-1 h-2 w-2 rounded-full bg-indigo-400" />
            <div className="text-xs text-slate-500 w-14 shrink-0">{f.year}</div>
            <div className="flex-1 text-xs text-slate-300">{f.label}</div>
            <div className="text-xs font-medium text-slate-200">
              {f.amount > 0 ? formatINR(f.amount) : '—'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
