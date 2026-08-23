import { create } from 'zustand';
import type { PlanParams } from './model/params';
import { randomDefaultParams } from './model/params';

interface PlanState {
  params: PlanParams;
  onboarded: boolean;
  update: (mutator: (draft: PlanParams) => void) => void;
  completeOnboarding: () => void;
  reset: () => void;
}

export const usePlanStore = create<PlanState>((set) => ({
  params: randomDefaultParams(),
  onboarded: false,
  update: (mutator) =>
    set((s) => {
      const draft: PlanParams = JSON.parse(JSON.stringify(s.params));
      mutator(draft);
      return { params: draft };
    }),
  completeOnboarding: () => set({ onboarded: true }),
  reset: () => set({ params: randomDefaultParams() }),
}));
