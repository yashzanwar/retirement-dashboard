import { formatINR } from '../format';
import type { YearRow } from '../model/engine';

export function CashflowTable({ rows }: { rows: YearRow[] }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900">
      <h3 className="px-4 pt-4 text-sm font-semibold text-slate-300">Year-by-year cashflow</h3>
      <div className="mt-2 max-h-96 overflow-auto">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-slate-900 text-slate-400">
            <tr>
              <th className="px-3 py-2">Age</th>
              <th className="px-3 py-2">Year</th>
              <th className="px-3 py-2">Phase</th>
              <th className="px-3 py-2 text-right">Income</th>
              <th className="px-3 py-2 text-right">Expenses</th>
              <th className="px-3 py-2 text-right">Goals</th>
              <th className="px-3 py-2 text-right">EMI</th>
              <th className="px-3 py-2 text-right">Corpus</th>
              <th className="px-3 py-2 text-right">Property</th>
              <th className="px-3 py-2 text-right">Net worth</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.year}
                className={`border-t border-slate-800 ${r.depleted ? 'bg-rose-950/40 text-rose-200' : ''}`}
              >
                <td className="px-3 py-1.5">{r.age}</td>
                <td className="px-3 py-1.5 text-slate-400">{r.year}</td>
                <td className="px-3 py-1.5">{r.working ? 'Work' : 'Retired'}</td>
                <td className="px-3 py-1.5 text-right">{formatINR(r.salary + r.esop)}</td>
                <td className="px-3 py-1.5 text-right">{formatINR(r.livingExpenses + r.childCost + r.rent + r.travel)}</td>
                <td className="px-3 py-1.5 text-right">{r.goalOutflow ? formatINR(r.goalOutflow) : '—'}</td>
                <td className="px-3 py-1.5 text-right">{r.emi ? formatINR(r.emi) : '—'}</td>
                <td className="px-3 py-1.5 text-right">{formatINR(r.liquidEnd)}</td>
                <td className="px-3 py-1.5 text-right">{formatINR(r.propertyValue)}</td>
                <td className="px-3 py-1.5 text-right font-medium">{formatINR(r.netWorth)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
