import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CRORE, formatINR } from '../format';
import type { YearRow } from '../model/engine';
import { usePlanStore } from '../store';

function ChartCard({
  title,
  subtitle,
  data,
  color,
  markAge,
  markLabel,
}: {
  title: string;
  subtitle: string;
  data: { age: number; Corpus: number }[];
  color: string;
  markAge?: number;
  markLabel?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      <div className="mb-2">
        <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={`g-${title}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.5} />
                <stop offset="100%" stopColor={color} stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="age" stroke="#64748b" tick={{ fontSize: 12 }} />
            <YAxis
              stroke="#64748b"
              tick={{ fontSize: 12 }}
              tickFormatter={(v: number) => `${v}`}
            />
            <Tooltip
              contentStyle={{ background: '#0f172a', border: '1px solid #334155' }}
              formatter={(v: number) => [formatINR(v * CRORE), 'Corpus']}
              labelFormatter={(a) => `Age ${a}`}
            />
            {markAge !== undefined ? (
              <ReferenceLine x={markAge} stroke={color} strokeDasharray="4 4" label={{ value: markLabel, fill: color, fontSize: 11, position: 'insideTopRight' }} />
            ) : null}
            <Area type="monotone" dataKey="Corpus" stroke={color} strokeWidth={2.5} fill={`url(#g-${title})`} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function PhasedChart({ rows, retireAge }: { rows: YearRow[]; retireAge: number | null }) {
  const inflation = usePlanStore((s) => s.params.macro.inflation);
  const [real, setReal] = useState(false);
  const deflate = (v: number, i: number) => (real ? v / Math.pow(1 + inflation, i) : v);

  const all = rows.map((r, i) => ({ age: r.age, Corpus: +(deflate(r.liquidEnd, i) / CRORE).toFixed(2) }));
  const pre = retireAge === null ? all : all.filter((d) => d.age <= retireAge);
  const post = retireAge === null ? [] : all.filter((d) => d.age >= retireAge);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-300">
          Wealth projection{real ? " (today's money)" : ''}
        </h3>
        <div className="flex gap-1 rounded-full border border-slate-700 p-0.5 text-xs">
          {(['Nominal', "Today's ₹"] as const).map((label, i) => {
            const active = (i === 1) === real;
            return (
              <button
                key={label}
                onClick={() => setReal(i === 1)}
                className={`rounded-full px-3 py-1 transition ${active ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-slate-200'}`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard
          title={`Till Power Age${retireAge !== null ? ` (${retireAge})` : ''}`}
          subtitle="Accumulation — your corpus builds while you work"
          data={pre}
          color="#38bdf8"
          markAge={retireAge ?? undefined}
          markLabel="Retire"
        />
        {retireAge !== null ? (
          <ChartCard
            title="After Power Age"
            subtitle="Decumulation — you spend the corpus down"
            data={post}
            color="#f472b6"
          />
        ) : null}
      </div>
    </div>
  );
}
