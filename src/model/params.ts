// All monetary values are in rupees internally.
export interface PersonalParams {
  currentAge: number;
  spouseAge: number;
  lifeExpectancy: number;
  legacyAmount: number; // today's money you want left at life expectancy (0 = die broke)
}

export interface IncomeParams {
  monthlyTakeHome: number; // rupees/month
  monthlyEsop: number; // rupees/month, post-tax, vests until retirement
  salaryGrowthRate: number; // annual, fraction
}

export interface PortfolioParams {
  liquidCorpus: number; // stocks + MF + EPF + gratuity (rupees)
  esopHoldings: number; // vested company stock (rupees) — merged into corpus
}

export type CurrentHomeStatus = 'rent' | 'ownLoanFree' | 'ownEmi';
export type FutureHomePlan = 'stay' | 'upgrade' | 'buyFirst' | 'buyAdditional';

// A single property purchase event (upgrade / first home / additional).
export interface HomePurchase {
  costToday: number; // today's money
  yearsFromNow: number;
  downPaymentPct: number; // 0-1 fraction paid up front from corpus; rest is a loan
  monthlyRentIncome: number; // optional rental income (additional/investment property)
  sellCurrent: boolean; // for 'upgrade': sell the current home to fund it
}

export interface HomeParams {
  // Present situation
  currentStatus: CurrentHomeStatus;
  monthlyRent: number; // when currentStatus === 'rent'
  currentValue: number; // when owning
  loanOutstanding: number; // when currentStatus === 'ownEmi'
  loanYearsRemaining: number; // years left on the current EMI loan
  interestRate: number; // annual fraction
  emiMonthly: number; // current EMI when on a loan
  appreciationRate: number; // annual fraction
  // Future plan ('stay' means none)
  futurePlan: FutureHomePlan;
  purchase: HomePurchase;
}

export interface ExpenseParams {
  monthlyLiving: number; // rupees/month (excludes EMI)
  annualTravel: number; // rupees/year, today's money
}

export type EducationLevel = 'none' | 'undergrad' | 'overseasMasters';

export interface ChildParams {
  id: string;
  birthYear: number; // calendar year
  extraMonthlyAtBirth: number; // recurring monthly cost from birth (today's money)
  educationLevel: EducationLevel; // how far to fund higher education
  collegeCostToday: number; // one-time higher-ed cost (today's money)
  weddingAmountToday: number; // rupees
}

export interface ExtraGoal {
  id: string;
  label: string;
  amountToday: number; // rupees
  yearsFromNow: number;
}

export interface MacroParams {
  inflation: number; // annual fraction
  educationInflation: number; // annual fraction
  preRetirementReturn: number; // equity, annual fraction
  postRetirementReturn: number; // annual fraction
}

export interface PlanParams {
  personal: PersonalParams;
  income: IncomeParams;
  portfolio: PortfolioParams;
  home: HomeParams;
  expenses: ExpenseParams;
  children: ChildParams[];
  extraGoals: ExtraGoal[];
  macro: MacroParams;
  currentYear: number;
}

export const START_YEAR = new Date().getFullYear();

// Seeded from the user's confirmed data (rupees).
export const defaultParams: PlanParams = {
  personal: { currentAge: 31, spouseAge: 28, lifeExpectancy: 90, legacyAmount: 0 },
  income: {
    monthlyTakeHome: 320_000,
    monthlyEsop: 200_000,
    salaryGrowthRate: 0.08,
  },
  portfolio: {
    liquidCorpus: 20_000_000, // 2 Cr
    esopHoldings: 16_000_000, // 1.6 Cr — same pot as the rest
  },
  home: {
    currentStatus: 'ownEmi',
    monthlyRent: 0,
    currentValue: 10_000_000, // 1 Cr
    loanOutstanding: 9_100_000, // 91 L
    loanYearsRemaining: 24,
    interestRate: 0.075,
    emiMonthly: 68_000,
    appreciationRate: 0.05,
    futurePlan: 'upgrade',
    purchase: {
      costToday: 20_000_000, // 2 Cr bigger home
      yearsFromNow: 5,
      downPaymentPct: 0.2,
      monthlyRentIncome: 0,
      sellCurrent: true,
    },
  },
  expenses: {
    monthlyLiving: 120_000,
    annualTravel: 200_000,
  },
  children: [
    { id: 'child1', birthYear: START_YEAR + 1, extraMonthlyAtBirth: 25_000, educationLevel: 'overseasMasters', collegeCostToday: 8_000_000, weddingAmountToday: 7_500_000 },
    { id: 'child2', birthYear: START_YEAR + 5, extraMonthlyAtBirth: 25_000, educationLevel: 'overseasMasters', collegeCostToday: 8_000_000, weddingAmountToday: 7_500_000 },
  ],
  extraGoals: [{ id: 'car', label: 'Car', amountToday: 5_500_000, yearsFromNow: 4 }],
  macro: {
    inflation: 0.06,
    educationInflation: 0.07,
    preRetirementReturn: 0.11,
    postRetirementReturn: 0.08,
  },
  currentYear: START_YEAR,
};

export type ScenarioName = 'conservative' | 'base' | 'aggressive';

export const scenarioOverrides: Record<ScenarioName, Partial<MacroParams>> = {
  conservative: { inflation: 0.065, educationInflation: 0.08, preRetirementReturn: 0.095, postRetirementReturn: 0.07 },
  base: {},
  aggressive: { inflation: 0.055, educationInflation: 0.07, preRetirementReturn: 0.125, postRetirementReturn: 0.085 },
};
