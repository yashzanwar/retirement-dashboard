import { useMemo } from 'react';
import { usePlanStore } from '../store';
import { runAllScenarios } from '../model/scenarios';
import { formatINR } from '../format';

const LABEL: Record<string, string> = {
  conservative: 'Conservative',
  base: 'Base',
  aggressive: 'Aggressive',
};

export function ScenarioComparison() {
  const p = usePlanStore((s) => s.params);
  const results = useMemo(() => runAllScenarios(p), [p]);

  return (
    <div className="grid grid-cols-3 gap-3">
      {results.map((r) => (
        <div key={r.name} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <div className="text-xs uppercase tracking-wide text-slate-500">{LABEL[r.name]}</div>
          <div className="mt-2 text-3xl font-bold text-slate-100">
            {r.earliestAge === null ? '—' : `Age ${r.earliestAge}`}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {r.earliestAge === null
              ? 'Not feasible'
              : `Corpus ${formatINR(r.corpusAtRetirement)}`}
          </div>
        </div>
      ))}
    </div>
  );
}
