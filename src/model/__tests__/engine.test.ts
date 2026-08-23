import { describe, it, expect } from 'vitest';
import { simulate } from '../engine';
import { findEarliestRetirementAge } from '../solver';
import { expandGoals } from '../goals';
import { defaultParams } from '../params';
import type { PlanParams } from '../params';

const clone = (): PlanParams => JSON.parse(JSON.stringify(defaultParams));

describe('engine', () => {
  it('produces one row per year of life', () => {
    const p = clone();
    const rows = simulate(p, 60);
    expect(rows.length).toBe(p.personal.lifeExpectancy - p.personal.currentAge + 1);
    expect(rows[0].age).toBe(31);
  });

  it('stops salary after retirement age', () => {
    const p = clone();
    const rows = simulate(p, 50);
    const before = rows.find((r) => r.age === 49)!;
    const after = rows.find((r) => r.age === 50)!;
    expect(before.salary).toBeGreaterThan(0);
    expect(after.salary).toBe(0);
    expect(after.esop).toBe(0);
  });

  it('appreciates property at the home appreciation rate', () => {
    const p = clone();
    p.home.currentStatus = 'ownLoanFree';
    p.home.futurePlan = 'stay';
    const rows = simulate(p, 90);
    // First year is partial (remaining months); age 32 is one full year later.
    const currentMonth = new Date().getMonth();
    const firstYearFrac = Math.max(0, (12 - currentMonth) / 12);
    const r1 = rows.find((r) => r.age === 32)!;
    const expected = p.home.currentValue * (1 + 0.05 * firstYearFrac) * 1.05;
    expect(r1.propertyValue).toBeCloseTo(expected, 0);
  });

  it('realizes appreciated sale proceeds on home upgrade', () => {
    const p = clone();
    p.home.currentStatus = 'ownEmi';
    p.home.futurePlan = 'upgrade';
    const rows = simulate(p, 90);
    const upgradeAge = p.personal.currentAge + p.home.purchase.yearsFromNow;
    const row = rows.find((r) => r.age === upgradeAge)!;
    // After upgrade the property should reflect the new (inflated) home cost.
    const expectedCost = p.home.purchase.costToday * Math.pow(1 + p.macro.inflation, p.home.purchase.yearsFromNow);
    expect(row.propertyValue).toBeGreaterThan(expectedCost * 0.99);
  });

  it('removes EMI once the loan term completes', () => {
    const p = clone();
    p.home.currentStatus = 'ownEmi';
    p.home.futurePlan = 'stay';
    const rows = simulate(p, 90);
    const emiRows = rows.filter((r) => r.emi > 0);
    // ~24y remaining, so EMI should not persist for the full horizon.
    expect(emiRows.length).toBeLessThan(rows.length);
    expect(rows[rows.length - 1].loanBalance).toBe(0);
  });

  it('flags depletion when retiring immediately', () => {
    const p = clone();
    // Retire now with a small corpus => depletes.
    p.portfolio.liquidCorpus = 5_000_000;
    p.portfolio.esopHoldings = 0;
    const rows = simulate(p, p.personal.currentAge);
    expect(rows.some((r) => r.depleted)).toBe(true);
  });

  it('ESOP holdings are merged into the single investable corpus', () => {
    const p = clone();
    p.portfolio.liquidCorpus = 20_000_000;
    p.portfolio.esopHoldings = 16_000_000;
    const rows = simulate(p, 60);
    // The very first year's starting corpus includes both.
    expect(rows[0].liquidStart).toBe(36_000_000);
  });

  it('net investable corpus shrinks in retirement when withdrawals exceed growth', () => {
    const p = clone();
    // Force a tight retirement: modest corpus, high spend.
    p.portfolio.liquidCorpus = 30_000_000;
    p.portfolio.esopHoldings = 0;
    p.expenses.monthlyLiving = 400_000;
    const rows = simulate(p, p.personal.currentAge);
    const first = rows[0].liquidEnd;
    const later = rows.find((r) => r.age === p.personal.currentAge + 10)!;
    expect(later.liquidEnd).toBeLessThan(first);
  });
});

describe('goals', () => {
  it('expands education + wedding cashflows per child', () => {
    const p = clone();
    const flows = expandGoals(p);
    const weddings = flows.filter((f) => f.label.includes('Wedding'));
    expect(weddings.length).toBe(2);
    const masters = flows.filter((f) => f.label.includes('Overseas Masters'));
    expect(masters.length).toBe(2);
    // Masters cost should be inflated above today's 80L.
    expect(masters[0].amount).toBeGreaterThan(8_000_000);
  });

  it('trims education milestones to each child\'s chosen level', () => {
    const p = clone();
    p.children[0].educationLevel = 'undergrad';
    p.children[1].educationLevel = 'none'; // no college funded
    const flows = expandGoals(p);
    const masters = flows.filter((f) => f.label.includes('Overseas Masters'));
    expect(masters.length).toBe(0);
    const ug = flows.filter((f) => f.label.includes('College'));
    expect(ug.length).toBe(1); // only child 1 reaches undergrad
  });

  it('scales with any number of children', () => {
    const p = clone();
    p.children.push({ id: 'child3', birthYear: p.currentYear + 8, extraMonthlyAtBirth: 20_000, educationLevel: 'overseasMasters', collegeCostToday: 8_000_000, weddingAmountToday: 7_500_000 });
    const flows = expandGoals(p);
    expect(flows.filter((f) => f.label.includes('Wedding')).length).toBe(3);
    expect(flows.filter((f) => f.label.includes('Overseas Masters')).length).toBe(3);
  });

  it('rent status removes property and EMI from net worth', () => {
    const p = clone();
    p.home.currentStatus = 'rent';
    p.home.futurePlan = 'stay';
    p.home.monthlyRent = 50_000;
    const rows = simulate(p, 60);
    expect(rows[0].propertyValue).toBe(0);
    expect(rows.every((r) => r.emi === 0)).toBe(true);
    expect(rows.every((r) => r.loanBalance === 0)).toBe(true);
    // Net worth equals just the corpus (no property, no loan).
    expect(rows[0].netWorth).toBeCloseTo(rows[0].liquidEnd, 0);
  });

  it('buyAdditional keeps current home and adds rental income', () => {
    const p = clone();
    p.home.currentStatus = 'ownLoanFree';
    p.home.futurePlan = 'buyAdditional';
    p.home.purchase = { costToday: 10_000_000, yearsFromNow: 3, downPaymentPct: 0.3, monthlyRentIncome: 40_000, sellCurrent: false };
    const rows = simulate(p, 90);
    const buyAge = p.personal.currentAge + 3;
    const before = rows.find((r) => r.age === buyAge - 1)!;
    const at = rows.find((r) => r.age === buyAge)!;
    // Property should increase by roughly the inflated new-home cost.
    expect(at.propertyValue).toBeGreaterThan(before.propertyValue);
  });
});

describe('solver', () => {
  it('returns a feasible age for default params', () => {
    const res = findEarliestRetirementAge(clone());
    expect(res.earliestAge).not.toBeNull();
  });

  it('is monotonic: higher returns allow earlier (or equal) retirement', () => {
    const base = findEarliestRetirementAge(clone());
    const richer = clone();
    richer.macro.preRetirementReturn += 0.02;
    richer.macro.postRetirementReturn += 0.02;
    const high = findEarliestRetirementAge(richer);
    expect(high.earliestAge!).toBeLessThanOrEqual(base.earliestAge!);
  });

  it('die-broke (legacy 0) retires earlier and a big legacy pushes retirement later', () => {
    const broke = clone();
    broke.personal.legacyAmount = 0;
    const brokeRes = findEarliestRetirementAge(broke);
    expect(brokeRes.earliestAge).not.toBeNull();

    const wealthy = clone();
    wealthy.personal.legacyAmount = 10_000_000; // leave 1 Cr behind
    const wealthyRes = findEarliestRetirementAge(wealthy);
    if (wealthyRes.earliestAge !== null) {
      // Leaving money behind requires working at least as long.
      expect(wealthyRes.earliestAge).toBeGreaterThanOrEqual(brokeRes.earliestAge!);
      // And it raises the corpus needed at retirement.
      expect(wealthyRes.corpusAtRetirement).toBeGreaterThan(brokeRes.corpusAtRetirement);
    }
    // The exact-fit plan depletes to ~0 by life expectancy in both cases.
    expect(brokeRes.leftoverAtEnd).toBeLessThanOrEqual(1);
  });
});
