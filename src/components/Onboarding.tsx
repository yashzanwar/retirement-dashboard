import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePlanStore } from '../store';
import { WizardField } from './WizardField';
import { RupeeField } from './RupeeField';
import type { ScenarioName, EducationLevel } from '../model/params';
import { scenarioOverrides } from '../model/params';

interface Step {
  key: string;
  emoji: string;
  title: string;
  subtitle: string;
}

const STEPS: Step[] = [
  { key: 'welcome', emoji: '👋', title: "Let's find your Power Age", subtitle: 'Answer a few quick questions. Everything stays tweakable later.' },
  { key: 'age', emoji: '🎂', title: 'About you', subtitle: 'Your current age and spouse\u2019s age.' },
  { key: 'income', emoji: '💼', title: 'Your income', subtitle: 'Monthly take-home and ESOP vesting.' },
  { key: 'corpus', emoji: '💰', title: 'Current wealth', subtitle: 'Liquid investments and ESOP holdings.' },
  { key: 'home', emoji: '🏠', title: 'Your home', subtitle: 'Value, loan and the upgrade you\u2019re planning.' },
  { key: 'expenses', emoji: '✈️', title: 'Lifestyle', subtitle: 'Monthly spending and yearly travel.' },
  { key: 'children', emoji: '👶', title: 'Children', subtitle: 'Birth years and wedding budget per child.' },
  { key: 'goals', emoji: '🚗', title: 'Other goals', subtitle: 'Big one-time purchases coming up.' },
  { key: 'risk', emoji: '📈', title: 'Risk appetite', subtitle: 'How aggressively do your investments grow?' },
];

export function Onboarding({ onDone }: { onDone: () => void }) {
  const p = usePlanStore((s) => s.params);
  const update = usePlanStore((s) => s.update);
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [computing, setComputing] = useState(false);

  const step = STEPS[index];
  const progress = useMemo(() => index / (STEPS.length - 1), [index]);

  const next = () => {
    setDirection(1);
    if (index < STEPS.length - 1) setIndex(index + 1);
    else {
      setComputing(true);
      setTimeout(onDone, 1600);
    }
  };
  const back = () => {
    setDirection(-1);
    if (index > 0) setIndex(index - 1);
  };

  const setRisk = (name: ScenarioName) =>
    update((d) => {
      d.macro = { ...d.macro, ...scenarioOverrides[name] };
    });

  const riskLabel: Record<ScenarioName, string> = {
    conservative: '🛡️ Conservative',
    base: '⚖️ Balanced',
    aggressive: '🚀 Aggressive',
  };

  const body = (() => {
    switch (step.key) {
      case 'welcome':
        return (
          <div className="text-center text-slate-300">
            <div className="mx-auto mb-4 text-7xl">🏖️</div>
            <p>Takes ~1 minute. Tap Next to begin.</p>
          </div>
        );
      case 'age':
        return (
          <div className="grid grid-cols-2 gap-4">
            <WizardField autoFocus label="Your age" value={p.personal.currentAge} onChange={(v) => update((d) => void (d.personal.currentAge = v))} />
            <WizardField label="Spouse age" value={p.personal.spouseAge} onChange={(v) => update((d) => void (d.personal.spouseAge = v))} />
            <WizardField label="Plan till age" value={p.personal.lifeExpectancy} onChange={(v) => update((d) => void (d.personal.lifeExpectancy = v))} />
            <RupeeField large label="Leave behind (today)" value={p.personal.legacyAmount} onChange={(v) => update((d) => void (d.personal.legacyAmount = v))} />
          </div>
        );
      case 'income':
        return (
          <div className="space-y-4">
            <RupeeField large autoFocus label="Take-home salary / month" value={p.income.monthlyTakeHome} onChange={(v) => update((d) => void (d.income.monthlyTakeHome = v))} />
            <RupeeField large label="ESOPs vesting / month" value={p.income.monthlyEsop} onChange={(v) => update((d) => void (d.income.monthlyEsop = v))} />
            <WizardField label="Expected salary growth" suffix="% / yr" step={0.5} value={p.income.salaryGrowthRate * 100} onChange={(v) => update((d) => void (d.income.salaryGrowthRate = v / 100))} />
          </div>
        );
      case 'corpus':
        return (
          <div className="space-y-4">
            <RupeeField large autoFocus label="Stocks + MF + EPF + gratuity" value={p.portfolio.liquidCorpus} onChange={(v) => update((d) => void (d.portfolio.liquidCorpus = v))} />
            <RupeeField large label="Vested ESOPs (company stock)" value={p.portfolio.esopHoldings} onChange={(v) => update((d) => void (d.portfolio.esopHoldings = v))} />
          </div>
        );
      case 'home':
        return (
          <div className="space-y-5">
            {/* Current situation */}
            <div>
              <span className="mb-2 block text-sm text-sky-100">Right now you…</span>
              <div className="grid grid-cols-3 gap-2">
                {([['rent', '🔑 Rent'], ['ownLoanFree', '🏠 Own, no loan'], ['ownEmi', '🏠 Own, on EMI']] as const).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => update((d) => void (d.home.currentStatus = val))}
                    className={`rounded-2xl border px-3 py-3 text-sm transition ${
                      p.home.currentStatus === val ? 'border-white bg-white/20 text-white' : 'border-white/30 text-sky-100 hover:border-white/60'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {p.home.currentStatus === 'rent' ? (
              <RupeeField large autoFocus label="Monthly rent" value={p.home.monthlyRent} onChange={(v) => update((d) => void (d.home.monthlyRent = v))} />
            ) : null}

            {p.home.currentStatus !== 'rent' ? (
              <RupeeField large autoFocus label="Home value" value={p.home.currentValue} onChange={(v) => update((d) => void (d.home.currentValue = v))} />
            ) : null}

            {p.home.currentStatus === 'ownEmi' ? (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <RupeeField large label="Loan outstanding" value={p.home.loanOutstanding} onChange={(v) => update((d) => void (d.home.loanOutstanding = v))} />
                  <RupeeField large label="EMI / month" value={p.home.emiMonthly} onChange={(v) => update((d) => void (d.home.emiMonthly = v))} />
                </div>
                <WizardField label="Years left on the loan" value={p.home.loanYearsRemaining} onChange={(v) => update((d) => void (d.home.loanYearsRemaining = v))} />
              </>
            ) : null}

            {/* Future plan — options depend on current situation */}
            <div>
              <span className="mb-2 block text-sm text-sky-100">Later you want to…</span>
              <div className="grid grid-cols-2 gap-2">
                {(() => {
                  const renting = p.home.currentStatus === 'rent';
                  const allowed: Record<string, boolean> = renting
                    ? { stay: true, buyFirst: true, upgrade: false, buyAdditional: false }
                    : { stay: true, upgrade: true, buyAdditional: true, buyFirst: false };
                  return ([['stay', 'Stay put'], ['upgrade', '⬆️ Upgrade'], ['buyFirst', '🏗️ Buy first home'], ['buyAdditional', '➕ Buy another']] as const).map(([val, label]) => {
                    const disabled = !allowed[val];
                    return (
                      <button
                        key={val}
                        disabled={disabled}
                        onClick={() => update((d) => void (d.home.futurePlan = val))}
                        className={`rounded-2xl border px-3 py-3 text-sm transition ${
                          p.home.futurePlan === val ? 'border-white bg-white/20 text-white' : 'border-white/30 text-sky-100 hover:border-white/60'
                        } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
                      >
                        {label}
                      </button>
                    );
                  });
                })()}
              </div>
            </div>

            {p.home.futurePlan !== 'stay' ? (
              <>
                <RupeeField large label="New home cost (today)" value={p.home.purchase.costToday} onChange={(v) => update((d) => void (d.home.purchase.costToday = v))} />
                <div className="grid grid-cols-2 gap-4">
                  <WizardField label="Buy in (years)" value={p.home.purchase.yearsFromNow} onChange={(v) => update((d) => void (d.home.purchase.yearsFromNow = v))} />
                  <WizardField label="Down payment %" value={p.home.purchase.downPaymentPct * 100} onChange={(v) => update((d) => void (d.home.purchase.downPaymentPct = v / 100))} />
                </div>
                {p.home.futurePlan === 'buyAdditional' ? (
                  <RupeeField large label="Rental income / month (optional)" value={p.home.purchase.monthlyRentIncome} onChange={(v) => update((d) => void (d.home.purchase.monthlyRentIncome = v))} />
                ) : null}
              </>
            ) : null}
          </div>
        );
      case 'expenses':
        return (
          <div className="space-y-4">
            <RupeeField large autoFocus label="Monthly living expenses" value={p.expenses.monthlyLiving} onChange={(v) => update((d) => void (d.expenses.monthlyLiving = v))} />
            <RupeeField large label="Travel / year (2 domestic + 1 intl)" value={p.expenses.annualTravel} onChange={(v) => update((d) => void (d.expenses.annualTravel = v))} />
          </div>
        );
      case 'children':
        return (
          <div className="space-y-4">
            {p.children.map((c, i) => (
              <div key={c.id} className="space-y-3 rounded-2xl border border-white/20 p-4">
                <div className="grid grid-cols-2 gap-4">
                  <WizardField autoFocus={i === 0} label={`Child ${i + 1} — birth year`} value={c.birthYear} onChange={(v) => update((d) => void (d.children[i].birthYear = v))} />
                  <RupeeField large label="Extra cost / month" value={c.extraMonthlyAtBirth} onChange={(v) => update((d) => void (d.children[i].extraMonthlyAtBirth = v))} />
                </div>
                <div>
                  <span className="mb-1 block text-sm text-sky-100">Fund education till</span>
                  <div className="grid grid-cols-3 gap-2">
                    {([['none', 'None'], ['undergrad', 'College'], ['overseasMasters', 'Overseas MS']] as [EducationLevel, string][]).map(([val, label]) => (
                      <button
                        key={val}
                        onClick={() => update((d) => void (d.children[i].educationLevel = val))}
                        className={`rounded-lg border px-2 py-1.5 text-sm transition ${
                          c.educationLevel === val ? 'border-white bg-white/20 text-white' : 'border-white/30 text-sky-100 hover:border-white/60'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                {c.educationLevel !== 'none' ? (
                  <RupeeField large label="Expected college cost (today)" value={c.collegeCostToday} onChange={(v) => update((d) => void (d.children[i].collegeCostToday = v))} />
                ) : null}
                <RupeeField large label="Wedding (today)" value={c.weddingAmountToday} onChange={(v) => update((d) => void (d.children[i].weddingAmountToday = v))} />
                <button onClick={() => update((d) => void d.children.splice(i, 1))} className="text-xs text-sky-200 underline">
                  Remove child {i + 1}
                </button>
              </div>
            ))}
            <div className="flex items-center gap-3">
              <button
                onClick={() =>
                  update((d) =>
                    void d.children.push({ id: `child${Date.now()}`, birthYear: d.currentYear + 3, extraMonthlyAtBirth: 20_000, educationLevel: 'undergrad', collegeCostToday: 3_000_000, weddingAmountToday: 5_000_000 })
                  )
                }
                className="rounded-full border border-dashed border-white/40 px-4 py-2 text-sm text-white hover:border-white"
              >
                + Add child
              </button>
              {p.children.length === 0 ? <span className="text-sm text-sky-100">No children? Just continue.</span> : null}
            </div>
          </div>
        );
      case 'goals':
        return (
          <div className="space-y-4">
            {p.extraGoals.map((g, i) => (
              <div key={g.id} className="grid grid-cols-2 gap-4">
                <RupeeField large autoFocus label={`${g.label} — cost (today)`} value={g.amountToday} onChange={(v) => update((d) => void (d.extraGoals[i].amountToday = v))} />
                <WizardField label="In (years)" value={g.yearsFromNow} onChange={(v) => update((d) => void (d.extraGoals[i].yearsFromNow = v))} />
              </div>
            ))}
          </div>
        );
      case 'risk':
        return (
          <div className="space-y-3">
            {(['conservative', 'base', 'aggressive'] as ScenarioName[]).map((name) => {
              const m = { ...p.macro, ...scenarioOverrides[name] };
              const active = p.macro.preRetirementReturn === m.preRetirementReturn;
              return (
                <button
                  key={name}
                  onClick={() => setRisk(name)}
                  className={`flex w-full items-center justify-between rounded-2xl border px-4 py-4 text-left transition ${
                    active ? 'border-sky-400 bg-sky-500/10' : 'border-slate-700 bg-slate-800/60 hover:border-slate-500'
                  }`}
                >
                  <span className="text-lg font-semibold text-white">{riskLabel[name]}</span>
                  <span className="text-sm text-slate-400">
                    {(m.preRetirementReturn * 100).toFixed(1)}% growth · {(m.inflation * 100).toFixed(1)}% inflation
                  </span>
                </button>
              );
            })}
          </div>
        );
      default:
        return null;
    }
  })();

  if (computing) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-b from-sky-500 to-sky-700">
        <motion.div
          className="text-7xl"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
        >
          ⚡
        </motion.div>
        <motion.div
          className="text-2xl font-semibold text-white"
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ repeat: Infinity, duration: 1.4 }}
        >
          Crunching your numbers…
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-sky-500 via-sky-600 to-slate-950">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-6 pt-10">
        <div className="mb-8 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
          <motion.div
            className="h-full rounded-full bg-white"
            animate={{ width: `${progress * 100}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          />
        </div>

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={step.key}
            custom={direction}
            initial={{ opacity: 0, x: 80 * direction, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -80 * direction, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            className="flex-1"
          >
            <div className="mb-2 text-5xl">{step.emoji}</div>
            <h1 className="text-3xl font-bold text-white">{step.title}</h1>
            <p className="mb-8 mt-1 text-sky-100">{step.subtitle}</p>
            {body}
          </motion.div>
        </AnimatePresence>

        <div className="flex items-center gap-3 py-8">
          {index > 0 ? (
            <button onClick={back} className="rounded-full border border-white/30 px-6 py-3 text-white transition hover:bg-white/10">
              Back
            </button>
          ) : null}
          <button
            onClick={next}
            className="flex-1 rounded-full bg-white px-6 py-3 text-lg font-bold text-sky-700 shadow-lg transition hover:scale-[1.02] active:scale-95"
          >
            {index === 0 ? "Let's go" : index === STEPS.length - 1 ? 'Reveal my Power Age ⚡' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}
