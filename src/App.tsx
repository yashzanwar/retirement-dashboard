import { useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePlanStore } from './store';
import { findEarliestRetirementAge } from './model/solver';
import { Onboarding } from './components/Onboarding';
import { PowerAgeHero } from './components/PowerAgeHero';
import { InputPanel } from './components/InputPanel';
import { PhasedChart } from './components/PhasedChart';
import { CashflowTable } from './components/CashflowTable';
import { GoalTimeline } from './components/GoalTimeline';
import { ScenarioComparison } from './components/ScenarioComparison';

const rise = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-40px' },
  transition: { duration: 0.45 },
};

export default function App() {
  const params = usePlanStore((s) => s.params);
  const onboarded = usePlanStore((s) => s.onboarded);
  const completeOnboarding = usePlanStore((s) => s.completeOnboarding);
  const result = useMemo(() => findEarliestRetirementAge(params), [params]);
  const logged = useRef(false);

  // Log the result once when the Power Age is first revealed.
  useEffect(() => {
    if (onboarded && result.earliestAge !== null && !logged.current) {
      logged.current = true;
      fetch('/api/log-power-age', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          powerAge: result.earliestAge,
          corpusAtRetirement: result.corpusAtRetirement,
          leftoverAtEnd: result.leftoverAtEnd,
          currentAge: params.personal.currentAge,
          monthlyTakeHome: params.income.monthlyTakeHome,
          monthlyEsop: params.income.monthlyEsop,
          liquidCorpus: params.portfolio.liquidCorpus,
          esopHoldings: params.portfolio.esopHoldings,
          homeStatus: params.home.currentStatus,
          futurePlan: params.home.futurePlan,
          children: params.children.length,
          monthlyLiving: params.expenses.monthlyLiving,
          annualTravel: params.expenses.annualTravel,
        }),
      }).catch(() => {}); // logging is best-effort
    }
  }, [onboarded, result, params]);

  return (
    <AnimatePresence mode="wait">
      {!onboarded ? (
        <motion.div key="wizard" exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.35 }}>
          <Onboarding onDone={completeOnboarding} />
        </motion.div>
      ) : (
        <motion.div
          key="dashboard"
          className="min-h-screen bg-slate-950 text-slate-100"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
        >
          <header className="border-b border-slate-800 px-6 py-4">
            <h1 className="text-xl font-bold">⚡ Retirement Planner</h1>
            <p className="text-xs text-slate-400">Tweak anything on the left — the plan recomputes live.</p>
          </header>

          <main className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-[380px_1fr]">
            <aside className="lg:sticky lg:top-6 lg:h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pr-2">
              <InputPanel />
            </aside>

            <section className="space-y-6">
              <PowerAgeHero result={result} />
              <motion.div {...rise}>
                <ScenarioComparison />
              </motion.div>
              <motion.div {...rise}>
                <PhasedChart rows={result.rows} retireAge={result.earliestAge} />
              </motion.div>
              <motion.div {...rise}>
                <GoalTimeline />
              </motion.div>
              <motion.div {...rise}>
                <CashflowTable rows={result.rows} />
              </motion.div>
            </section>
          </main>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
