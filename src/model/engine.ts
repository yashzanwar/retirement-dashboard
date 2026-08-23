import type { PlanParams } from './params';
import { expandGoals } from './goals';

export interface YearRow {
  year: number;
  age: number;
  working: boolean;
  salary: number;
  esop: number;
  livingExpenses: number;
  childCost: number; // recurring child expense (from birth), inflated
  rent: number; // rent when not owning a home
  travel: number;
  emi: number;
  goalOutflow: number;
  contribution: number; // net invested (working) or withdrawn (retired)
  liquidStart: number;
  liquidGrowth: number;
  liquidEnd: number;
  propertyValue: number;
  loanBalance: number;
  netWorth: number; // investable corpus + property - loan
  depleted: boolean;
}

const MONTHS = 12;

// Standard amortization: remaining balance after n payments.
function loanBalanceAfter(principal: number, annualRate: number, emiMonthly: number, monthsPaid: number): number {
  const r = annualRate / MONTHS;
  if (r === 0) return Math.max(0, principal - emiMonthly * monthsPaid);
  const bal = principal * Math.pow(1 + r, monthsPaid) - (emiMonthly * (Math.pow(1 + r, monthsPaid) - 1)) / r;
  return Math.max(0, bal);
}

// Months to fully repay given principal/emi/rate (approx via simulation).
function monthsToRepay(principal: number, annualRate: number, emiMonthly: number): number {
  if (principal <= 0) return 0;
  const r = annualRate / MONTHS;
  if (emiMonthly <= principal * r) return 600; // never repays meaningfully; cap at 50y
  let m = 0;
  let bal = principal;
  while (bal > 0 && m < 600) {
    bal = bal * (1 + r) - emiMonthly;
    m++;
  }
  return m;
}

export function simulate(p: PlanParams, retireAge: number, corpusAtRetireOverride?: number): YearRow[] {
  const rows: YearRow[] = [];
  const { currentYear, personal, income, portfolio, home, expenses, macro } = p;
  const startAge = personal.currentAge;
  const endAge = personal.lifeExpectancy;

  const goalFlows = expandGoals(p);
  const goalsByYear = new Map<number, number>();
  for (const f of goalFlows) {
    goalsByYear.set(f.year, (goalsByYear.get(f.year) ?? 0) + f.amount);
  }

  // ESOP is just company stock — treat it as part of the single investable
  // corpus. Vesting flows into the same pot and everything compounds together.
  const ownsNow = home.currentStatus === 'ownEmi' || home.currentStatus === 'ownLoanFree';
  let liquid = portfolio.liquidCorpus + portfolio.esopHoldings;
  let property = ownsNow ? home.currentValue : 0;
  let loan = home.currentStatus === 'ownEmi' ? home.loanOutstanding : 0;
  let currentEmi = home.currentStatus === 'ownEmi' ? home.emiMonthly : 0;

  const origLoanMonths = monthsToRepay(home.loanOutstanding, home.interestRate, home.emiMonthly);
  const origLoanPaidOffYear =
    home.currentStatus === 'ownEmi'
      ? currentYear + Math.max(1, Math.ceil(home.loanYearsRemaining))
      : currentYear + Math.ceil(origLoanMonths / MONTHS);
  const buyYear = home.futurePlan === 'stay' ? Infinity : currentYear + home.purchase.yearsFromNow;

  // The current year is partway through — only the remaining months count.
  // e.g. starting end of August => ~4/12 of the year's growth and cash flow.
  const currentMonth = new Date().getMonth(); // 0-indexed
  const firstYearFrac = Math.max(0, (12 - currentMonth) / 12);

  // Per-child extra monthly expense begins at birth and is inflated at CPI.
  const childMonthly = p.children.map((c) => ({ startYear: c.birthYear, monthly: c.extraMonthlyAtBirth }));

  let bought = false; // the future purchase has happened
  let newLoanMonthsLeft = 0;
  let rentalIncome = 0; // monthly rent from an additional property
  let prevYearHadEmi = true;

  for (let age = startAge; age <= endAge; age++) {
    const year = currentYear + (age - startAge);
    const t = age - startAge; // years from now
    const working = age < retireAge;
    const frac = t === 0 ? firstYearFrac : 1; // partial first year, full years after

    // Exact-fit plans pin the corpus at retirement to the required amount.
    if (age === retireAge && corpusAtRetireOverride !== undefined && corpusAtRetireOverride < liquid) {
      liquid = corpusAtRetireOverride;
    }
    const liquidStart = liquid;

    // Incomes (grown by salary growth), scaled to the months elapsed this year.
    const salary = working ? income.monthlyTakeHome * MONTHS * frac * Math.pow(1 + income.salaryGrowthRate, t) : 0;
    const esopVest = working ? income.monthlyEsop * MONTHS * frac * Math.pow(1 + income.salaryGrowthRate, t) : 0;

    // Expenses inflated at CPI, scaled to the months elapsed this year. Children
    // add a recurring monthly cost from birth; renters pay rent instead of an EMI.
    const living = expenses.monthlyLiving * MONTHS * frac * Math.pow(1 + macro.inflation, t);
    const travel = expenses.annualTravel * frac * Math.pow(1 + macro.inflation, t);
    const childCost = childMonthly
      .filter((c) => year >= c.startYear)
      .reduce((sum, c) => sum + c.monthly * MONTHS * frac * Math.pow(1 + macro.inflation, year - c.startYear), 0);
    // Rent applies while not owning a primary home; stops once we buy.
    const stillRenting = home.currentStatus === 'rent' && !bought;
    const rent = stillRenting ? home.monthlyRent * MONTHS * frac * Math.pow(1 + macro.inflation, t) : 0;
    // Rental income from an additional property (inflated).
    const rentIncome = rentalIncome * MONTHS * frac * Math.pow(1 + macro.inflation, t);

    // Future home purchase event (upgrade / first home / additional).
    if (!bought && year >= buyYear) {
      const { purchase } = home;
      // Property price grows at the home-appreciation rate, not general CPI.
      const cost = purchase.costToday * Math.pow(1 + home.appreciationRate, purchase.yearsFromNow);
      const isUpgradeSale = home.futurePlan === 'upgrade' && purchase.sellCurrent && ownsNow;

      // Cash available from selling the current home (value minus its loan).
      const saleProceeds = isUpgradeSale ? property - loan : 0;
      // The portion not covered by the sale is funded by corpus down payment + new loan.
      const remainingAfterSale = Math.max(0, cost - saleProceeds);
      const downFromCorpus = Math.min(remainingAfterSale, cost * purchase.downPaymentPct);
      let newLoan = Math.max(0, remainingAfterSale - downFromCorpus);

      if (isUpgradeSale) {
        property = cost; // old home sold, new home is the asset
        // Any sale surplus beyond the new cost returns to the corpus.
        if (saleProceeds > cost) liquid += saleProceeds - cost;
      } else if (home.futurePlan === 'buyAdditional') {
        property += cost; // keep current, add the new one
        rentalIncome = purchase.monthlyRentIncome;
        newLoan = Math.max(0, cost - downFromCorpus); // no sale proceeds
      } else {
        // buyFirst or upgrade-without-sale: corpus pays down payment, rest is a loan.
        property = home.futurePlan === 'buyFirst' ? cost : property + cost;
        newLoan = Math.max(0, cost - downFromCorpus);
      }

      loan = newLoan;
      // EMI on the new loan over a fresh 20y term at the same rate.
      const r = home.interestRate / MONTHS;
      const n = 20 * MONTHS;
      currentEmi = newLoan > 0 ? (newLoan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : 0;
      newLoanMonthsLeft = newLoan > 0 ? monthsToRepay(newLoan, home.interestRate, currentEmi) : 0;
      // Only the corpus-funded down payment leaves the corpus this year.
      liquid -= downFromCorpus;
      bought = true;
    }

    // EMI this year (only once a home is owned, only while a loan is outstanding).
    let emiPaid = 0;
    const hasHomeLoan = loan > 0 && (home.currentStatus === 'ownEmi' || bought);
    if (hasHomeLoan) {
      if (bought) {
        if (newLoanMonthsLeft > 0) {
          emiPaid = currentEmi * MONTHS * frac;
          newLoanMonthsLeft -= MONTHS * frac;
          loan = Math.max(0, loan * (1 + home.interestRate * frac) - emiPaid);
        } else {
          loan = 0;
        }
      } else if (year < origLoanPaidOffYear) {
        emiPaid = currentEmi * MONTHS * frac;
        loan = loanBalanceAfter(home.loanOutstanding, home.interestRate, home.emiMonthly, Math.round((t + frac) * MONTHS));
      } else {
        loan = 0;
      }
    }
    prevYearHadEmi = emiPaid > 0;

    // Goal lumpsums this year (excludes home upgrade marker of 0).
    const goalOutflow = goalsByYear.get(year) ?? 0;

    // Grow the single investable corpus at the (working/retired) portfolio rate,
    // scaled to the months elapsed this year.
    const retRate = working ? macro.preRetirementReturn : macro.postRetirementReturn;
    const liquidGrowth = liquidStart * retRate * frac;
    const liquidMid = liquidStart + liquidGrowth;

    // Property appreciates this year (scaled), only once a home is owned.
    property = ownsNow || bought ? property * (1 + home.appreciationRate * frac) : 0;

    // Cash flow. A deficit (spending > income) is withdrawn from the corpus, so
    // it can actually shrink in retirement; surplus is invested and compounds.
    const inflow = salary + esopVest + rentIncome;
    const outflow = living + childCost + rent + travel + emiPaid + goalOutflow;
    const net = inflow - outflow;
    const contribution = net;

    liquid = liquidMid + net;
    const depleted = liquid < 0;
    if (depleted) liquid = 0;

    const netWorth = liquid + property - loan;

    rows.push({
      year,
      age,
      working,
      salary,
      esop: esopVest,
      livingExpenses: living,
      childCost,
      rent,
      travel,
      emi: emiPaid,
      goalOutflow,
      contribution,
      liquidStart,
      liquidGrowth,
      liquidEnd: liquid,
      propertyValue: property,
      loanBalance: loan,
      netWorth,
      depleted,
    });
  }

  // touch to satisfy lint for now-unused helper
  void prevYearHadEmi;

  return rows;
}
