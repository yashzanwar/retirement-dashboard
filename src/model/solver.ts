import type { PlanParams } from './params';
import { simulate } from './engine';

export interface SolverResult {
  earliestAge: number | null; // null => never feasible within range
  leanAge: number | null; // die-broke boundary: earliest age that doesn't run dry
  corpusAtRetirement: number; // corpus NEEDED at the earliest age (exact-fit)
  accumulatedAtRetirement: number; // corpus actually accumulated by then
  rows: ReturnType<typeof simulate>; // exact-fit plan: corpus decumulates to legacy
  legacyTarget: number; // inflated amount to leave at life expectancy
  leftoverAtEnd: number; // corpus remaining at life expectancy (~legacy for exact-fit)
}

// Corpus needed at the start of `retireAge` to fund retirement and end at the
// (inflated) legacy target at life expectancy. Backward induction on the engine's
// forward recurrence liquidEnd = liquidStart*(1+r) - outflow.
function neededAtRetire(p: PlanParams, retireAge: number): number {
  const base: PlanParams = JSON.parse(JSON.stringify(p));
  base.portfolio.liquidCorpus = 0;
  base.portfolio.esopHoldings = 0;
  const rows = simulate(base, retireAge);
  const horizon = rows.length - 1;
  let needed = p.personal.legacyAmount * Math.pow(1 + p.macro.inflation, horizon);

  const r = p.macro.postRetirementReturn;
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i];
    if (!row.working) {
      const outflow = row.livingExpenses + row.travel + row.emi + row.goalOutflow;
      needed = (needed + outflow) / (1 + r);
    }
  }
  return needed;
}

// Corpus actually accumulated by `retireAge` under the real params.
function accumulatedAt(p: PlanParams, retireAge: number): number {
  const rows = simulate(p, retireAge);
  const atRetire = rows.find((x) => x.age === retireAge);
  return atRetire ? atRetire.liquidStart : 0;
}

// The exact corpus to pin at retirement so the plan depletes to the legacy target
// at life expectancy. Binary search over the pinned corpus; simulate is monotone
// in it, so this converges to the smallest corpus that never runs dry.
function exactCorpusAtRetirement(p: PlanParams, retireAge: number): number {
  const horizon = p.personal.lifeExpectancy - p.personal.currentAge;
  const legacyTarget = p.personal.legacyAmount * Math.pow(1 + p.macro.inflation, horizon);
  let lo = 0;
  let hi = 1e9; // 100 Cr upper bound
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    const rows = simulate(p, retireAge, mid);
    const last = rows[rows.length - 1];
    const ok = rows.every((r) => !r.depleted) && last.liquidEnd >= legacyTarget - 1;
    if (ok) hi = mid; else lo = mid;
  }
  return hi;
}

// Earliest age where accumulated corpus >= corpus needed to decumulate to legacy.
// Feasibility is judged by simulating the plan with the real accumulated corpus
// (floored to the needed corpus for the exact-fit display) and requiring it to
// survive to life expectancy without depleting.
export function findEarliestRetirementAge(p: PlanParams): SolverResult {
  const min = p.personal.currentAge;
  const max = p.personal.lifeExpectancy;
  const horizon = max - min;
  const legacyTarget = p.personal.legacyAmount * Math.pow(1 + p.macro.inflation, horizon);

  const survives = (age: number) => simulate(p, age).every((r) => !r.depleted);

  let best: number | null = null;
  for (let age = min; age <= max; age++) {
    if (survives(age)) { best = age; break; }
  }

  if (best === null) {
    const rows = simulate(p, max);
    const last = rows[rows.length - 1];
    return {
      earliestAge: null,
      leanAge: null,
      corpusAtRetirement: neededAtRetire(p, max),
      accumulatedAtRetirement: accumulatedAt(p, max),
      rows,
      legacyTarget,
      leftoverAtEnd: last ? last.liquidEnd : 0,
    };
  }

  const accumulated = accumulatedAt(p, best);
  // The corpus to display is the exact amount that depletes to the legacy target
  // at life expectancy — not the (possibly larger) accumulated corpus.
  const needed = exactCorpusAtRetirement(p, best);
  const rows = simulate(p, best, needed);
  const last = rows[rows.length - 1];

  return {
    earliestAge: best,
    leanAge: best,
    corpusAtRetirement: needed,
    accumulatedAtRetirement: accumulated,
    rows,
    legacyTarget,
    leftoverAtEnd: last ? last.liquidEnd : 0,
  };
}
