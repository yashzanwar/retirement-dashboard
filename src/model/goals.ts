import type { PlanParams, EducationLevel } from './params';

export interface GoalCashflow {
  year: number;
  amount: number; // rupees in that future year's money
  label: string;
}

const grow = (todayAmount: number, rate: number, years: number) =>
  todayAmount * Math.pow(1 + rate, years);

const COLLEGE_AGE: Record<Exclude<EducationLevel, 'none'>, number> = { undergrad: 18, overseasMasters: 22 };
const COLLEGE_LABEL: Record<Exclude<EducationLevel, 'none'>, string> = { undergrad: 'College (UG)', overseasMasters: 'Overseas Masters' };

export function expandGoals(p: PlanParams): GoalCashflow[] {
  const flows: GoalCashflow[] = [];
  const { currentYear, macro, children, extraGoals, home } = p;

  children.forEach((child, idx) => {
    const name = `Child ${idx + 1}`;
    const since = (age: number) => child.birthYear + age - currentYear;

    // One-time higher-education cost, only if funded beyond 'none'.
    if (child.educationLevel !== 'none' && child.collegeCostToday > 0) {
      const level = child.educationLevel;
      const age = COLLEGE_AGE[level];
      flows.push({
        year: child.birthYear + age,
        amount: grow(child.collegeCostToday, macro.educationInflation, since(age)),
        label: `${name}: ${COLLEGE_LABEL[level]}`,
      });
    }

    if (child.weddingAmountToday > 0) {
      const weddingAge = 27;
      flows.push({
        year: child.birthYear + weddingAge,
        amount: grow(child.weddingAmountToday, macro.inflation, since(weddingAge)),
        label: `${name}: Wedding`,
      });
    }
  });

  for (const g of extraGoals) {
    flows.push({
      year: currentYear + g.yearsFromNow,
      amount: grow(g.amountToday, macro.inflation, g.yearsFromNow),
      label: g.label,
    });
  }

  if (home.futurePlan !== 'stay') {
    // Show the real cash impact that year: the down payment from the corpus.
    // The home's price grows at the home-appreciation rate, not CPI.
    const cost = grow(home.purchase.costToday, home.appreciationRate, home.purchase.yearsFromNow);
    const downPayment = cost * home.purchase.downPaymentPct;
    const planLabel =
      home.futurePlan === 'upgrade' ? 'Upgrade home (down payment)'
      : home.futurePlan === 'buyFirst' ? 'Buy first home (down payment)'
      : 'Buy additional home (down payment)';
    flows.push({
      year: currentYear + home.purchase.yearsFromNow,
      amount: downPayment,
      label: planLabel,
    });
  }

  return flows.sort((a, b) => a.year - b.year);
}
