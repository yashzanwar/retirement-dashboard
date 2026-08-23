import { useState } from 'react';
import { usePlanStore } from '../store';
import { NumField } from './NumField';
import { RupeeField } from './RupeeField';
import type { EducationLevel, CurrentHomeStatus, FutureHomePlan } from '../model/params';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900">
      <button
        className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm font-semibold text-slate-200"
        onClick={() => setOpen((o) => !o)}
      >
        {title}
        <span className="text-slate-500">{open ? '−' : '+'}</span>
      </button>
      {open ? <div className="grid grid-cols-2 gap-3 px-4 pb-4">{children}</div> : null}
    </div>
  );
}

const EDU_OPTIONS: [EducationLevel, string][] = [
  ['none', 'None'],
  ['undergrad', 'College (UG)'],
  ['overseasMasters', 'Overseas MS'],
];

const CURRENT_HOME_OPTIONS: [CurrentHomeStatus, string][] = [
  ['rent', '🔑 Rent'],
  ['ownLoanFree', '🏠 Own (no loan)'],
  ['ownEmi', '🏠 Own (on EMI)'],
];

const FUTURE_HOME_OPTIONS: [FutureHomePlan, string][] = [
  ['stay', 'Stay put'],
  ['upgrade', '⬆️ Upgrade'],
  ['buyFirst', '🏗️ Buy first home'],
  ['buyAdditional', '➕ Buy another'],
];

export function InputPanel() {
  const p = usePlanStore((s) => s.params);
  const update = usePlanStore((s) => s.update);
  const reset = usePlanStore((s) => s.reset);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Inputs</h2>
        <button
          onClick={reset}
          className="rounded-md border border-slate-700 px-3 py-1 text-xs text-slate-400 hover:bg-slate-800"
        >
          Reset
        </button>
      </div>

      <Section title="Personal">
        <NumField label="Your age" value={p.personal.currentAge} onChange={(v) => update((d) => void (d.personal.currentAge = v))} />
        <NumField label="Spouse age" value={p.personal.spouseAge} onChange={(v) => update((d) => void (d.personal.spouseAge = v))} />
        <NumField label="Life expectancy" value={p.personal.lifeExpectancy} onChange={(v) => update((d) => void (d.personal.lifeExpectancy = v))} />
        <RupeeField label="Leave behind (today)" value={p.personal.legacyAmount} hint="0 = die broke" onChange={(v) => update((d) => void (d.personal.legacyAmount = v))} />
      </Section>

      <Section title="Income">
        <RupeeField label="Take-home salary / month" value={p.income.monthlyTakeHome} onChange={(v) => update((d) => void (d.income.monthlyTakeHome = v))} />
        <RupeeField label="ESOPs vesting / month" value={p.income.monthlyEsop} onChange={(v) => update((d) => void (d.income.monthlyEsop = v))} />
        <NumField label="Salary growth" value={p.income.salaryGrowthRate} isPercent suffix="%" step={0.5} onChange={(v) => update((d) => void (d.income.salaryGrowthRate = v))} />
      </Section>

      <Section title="Portfolio">
        <RupeeField label="Liquid corpus (MF + stocks + EPF)" value={p.portfolio.liquidCorpus} onChange={(v) => update((d) => void (d.portfolio.liquidCorpus = v))} />
        <RupeeField label="ESOP holdings" value={p.portfolio.esopHoldings} onChange={(v) => update((d) => void (d.portfolio.esopHoldings = v))} />
      </Section>

      <Section title="Home">
        {/* Current situation */}
        <div className="col-span-2">
          <span className="mb-1 block text-xs text-slate-400">Current situation</span>
          <div className="grid grid-cols-3 gap-1">
            {CURRENT_HOME_OPTIONS.map(([val, label]) => (
              <button
                key={val}
                onClick={() => update((d) => void (d.home.currentStatus = val))}
                className={`rounded-md border px-2 py-1.5 text-[11px] transition ${
                  p.home.currentStatus === val ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200' : 'border-slate-700 text-slate-400 hover:border-slate-500'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {p.home.currentStatus === 'rent' ? (
          <RupeeField label="Monthly rent" value={p.home.monthlyRent} onChange={(v) => update((d) => void (d.home.monthlyRent = v))} />
        ) : null}

        {p.home.currentStatus !== 'rent' ? (
          <>
            <RupeeField label="Home value" value={p.home.currentValue} onChange={(v) => update((d) => void (d.home.currentValue = v))} />
            <NumField label="Appreciation" value={p.home.appreciationRate} isPercent suffix="%" step={0.5} onChange={(v) => update((d) => void (d.home.appreciationRate = v))} />
          </>
        ) : null}

        {p.home.currentStatus === 'ownEmi' ? (
          <>
            <RupeeField label="Loan outstanding" value={p.home.loanOutstanding} onChange={(v) => update((d) => void (d.home.loanOutstanding = v))} />
            <RupeeField label="EMI / month" value={p.home.emiMonthly} onChange={(v) => update((d) => void (d.home.emiMonthly = v))} />
            <NumField label="Loan years left" value={p.home.loanYearsRemaining} onChange={(v) => update((d) => void (d.home.loanYearsRemaining = v))} />
            <NumField label="Interest rate" value={p.home.interestRate} isPercent suffix="%" step={0.1} onChange={(v) => update((d) => void (d.home.interestRate = v))} />
          </>
        ) : null}

        {/* Future plan — options depend on current situation */}
        <div className="col-span-2">
          <span className="mb-1 block text-xs text-slate-400">Future plan</span>
          <div className="grid grid-cols-2 gap-1">
            {(() => {
              const renting = p.home.currentStatus === 'rent';
              // Renters: stay / buyFirst. Owners: stay / upgrade / buyAdditional.
              const allowed: Record<FutureHomePlan, boolean> = renting
                ? { stay: true, buyFirst: true, upgrade: false, buyAdditional: false }
                : { stay: true, upgrade: true, buyAdditional: true, buyFirst: false };
              return FUTURE_HOME_OPTIONS.map(([val, label]) => {
                const disabled = !allowed[val];
                return (
                  <button
                    key={val}
                    disabled={disabled}
                    onClick={() => update((d) => void (d.home.futurePlan = val))}
                    className={`rounded-md border px-2 py-1.5 text-[11px] transition ${
                      p.home.futurePlan === val ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200' : 'border-slate-700 text-slate-400 hover:border-slate-500'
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
            <RupeeField label="New home cost (today)" value={p.home.purchase.costToday} onChange={(v) => update((d) => void (d.home.purchase.costToday = v))} />
            <NumField label="Buy in (years)" value={p.home.purchase.yearsFromNow} onChange={(v) => update((d) => void (d.home.purchase.yearsFromNow = v))} />
            <NumField label="Down payment" value={p.home.purchase.downPaymentPct} isPercent suffix="%" step={5} onChange={(v) => update((d) => void (d.home.purchase.downPaymentPct = v))} />
            {p.home.futurePlan === 'buyAdditional' ? (
              <RupeeField label="Rental income / month" value={p.home.purchase.monthlyRentIncome} onChange={(v) => update((d) => void (d.home.purchase.monthlyRentIncome = v))} />
            ) : null}
            {p.home.futurePlan === 'upgrade' ? (
              <label className="col-span-2 flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={p.home.purchase.sellCurrent}
                  onChange={(e) => update((d) => void (d.home.purchase.sellCurrent = e.target.checked))}
                />
                Sell current home to fund it
              </label>
            ) : null}
          </>
        ) : null}
      </Section>

      <Section title="Expenses">
        <RupeeField label="Living / month" value={p.expenses.monthlyLiving} onChange={(v) => update((d) => void (d.expenses.monthlyLiving = v))} />
        <RupeeField label="Travel / year" value={p.expenses.annualTravel} onChange={(v) => update((d) => void (d.expenses.annualTravel = v))} />
      </Section>

      <Section title="Children">
        {p.children.map((c, i) => (
          <div key={c.id} className="col-span-2 space-y-3 rounded-md border border-slate-800 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">Child {i + 1}</span>
              <button onClick={() => update((d) => void d.children.splice(i, 1))} className="text-xs text-rose-400 hover:text-rose-300">
                Remove
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <NumField label="Birth year" value={c.birthYear} onChange={(v) => update((d) => void (d.children[i].birthYear = v))} />
              <RupeeField label="Extra cost / month (from birth)" value={c.extraMonthlyAtBirth} onChange={(v) => update((d) => void (d.children[i].extraMonthlyAtBirth = v))} />
            </div>
            <div>
              <span className="mb-1 block text-xs text-slate-400">Fund education till</span>
              <div className="grid grid-cols-3 gap-1">
                {EDU_OPTIONS.map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => update((d) => void (d.children[i].educationLevel = val))}
                    className={`rounded-md border px-2 py-1 text-[11px] transition ${
                      c.educationLevel === val ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200' : 'border-slate-700 text-slate-400 hover:border-slate-500'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {c.educationLevel !== 'none' ? (
              <RupeeField label="Expected college cost (today)" value={c.collegeCostToday} onChange={(v) => update((d) => void (d.children[i].collegeCostToday = v))} />
            ) : null}
            <RupeeField label="Wedding (today)" value={c.weddingAmountToday} onChange={(v) => update((d) => void (d.children[i].weddingAmountToday = v))} />
          </div>
        ))}
        <button
          onClick={() =>
            update((d) =>
              void d.children.push({
                id: `child${Date.now()}`,
                birthYear: d.currentYear + 3,
                extraMonthlyAtBirth: 20_000,
                educationLevel: 'undergrad',
                collegeCostToday: 3_000_000,
                weddingAmountToday: 5_000_000,
              })
            )
          }
          className="col-span-2 rounded-md border border-dashed border-slate-600 py-2 text-xs text-slate-300 hover:border-indigo-500 hover:text-indigo-300"
        >
          + Add child
        </button>
      </Section>

      <Section title="Other goals">
        {p.extraGoals.map((g, i) => (
          <div key={g.id} className="col-span-2 space-y-2 rounded-md border border-slate-800 p-3">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={g.label}
                onChange={(e) => update((d) => void (d.extraGoals[i].label = e.target.value))}
                className="w-full rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
              <button onClick={() => update((d) => void d.extraGoals.splice(i, 1))} className="shrink-0 text-xs text-rose-400 hover:text-rose-300">
                Remove
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <RupeeField label="Amount (today)" value={g.amountToday} onChange={(v) => update((d) => void (d.extraGoals[i].amountToday = v))} />
              <NumField label="In (yrs)" value={g.yearsFromNow} onChange={(v) => update((d) => void (d.extraGoals[i].yearsFromNow = v))} />
            </div>
          </div>
        ))}
        <button
          onClick={() => update((d) => void d.extraGoals.push({ id: `goal${Date.now()}`, label: 'New goal', amountToday: 1_000_000, yearsFromNow: 5 }))}
          className="col-span-2 rounded-md border border-dashed border-slate-600 py-2 text-xs text-slate-300 hover:border-indigo-500 hover:text-indigo-300"
        >
          + Add goal
        </button>
      </Section>

      <Section title="Macro (base)">
        <NumField label="Inflation" value={p.macro.inflation} isPercent suffix="%" step={0.25} onChange={(v) => update((d) => void (d.macro.inflation = v))} />
        <NumField label="Education infl." value={p.macro.educationInflation} isPercent suffix="%" step={0.25} onChange={(v) => update((d) => void (d.macro.educationInflation = v))} />
        <NumField label="Pre-ret return" value={p.macro.preRetirementReturn} isPercent suffix="%" step={0.5} onChange={(v) => update((d) => void (d.macro.preRetirementReturn = v))} />
        <NumField label="Post-ret return" value={p.macro.postRetirementReturn} isPercent suffix="%" step={0.5} onChange={(v) => update((d) => void (d.macro.postRetirementReturn = v))} />
      </Section>
    </div>
  );
}
