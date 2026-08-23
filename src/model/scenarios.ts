import type { PlanParams, ScenarioName } from './params';
import { scenarioOverrides } from './params';
import { findEarliestRetirementAge, type SolverResult } from './solver';

export interface ScenarioResult extends SolverResult {
  name: ScenarioName;
}

export function runScenario(p: PlanParams, name: ScenarioName): ScenarioResult {
  const macro = { ...p.macro, ...scenarioOverrides[name] };
  const params: PlanParams = { ...p, macro };
  return { name, ...findEarliestRetirementAge(params) };
}

export function runAllScenarios(p: PlanParams): ScenarioResult[] {
  return (['conservative', 'base', 'aggressive'] as ScenarioName[]).map((n) => runScenario(p, n));
}
