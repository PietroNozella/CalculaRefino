import type { RefiningRecipe, Tier } from './types';

export const VALID_TIERS: Tier[] = [2, 3, 4, 5, 6, 7, 8];

export const REFINING_RECIPES: Record<Tier, RefiningRecipe> = {
  // T2 e a base da cadeia: 2 brutos T2 -> 1 refinado T2
  2: {
    tier: 2,
    previousRefinedTier: null,
    previousRefinedAmount: 0,
    currentRawAmount: 2,
  },

  // T3: 1 refinado T2 + 2 brutos T3 -> 1 refinado T3
  3: {
    tier: 3,
    previousRefinedTier: 2,
    previousRefinedAmount: 1,
    currentRawAmount: 2,
  },

  // T4: 1 refinado T3 + 2 brutos T4 -> 1 refinado T4
  4: {
    tier: 4,
    previousRefinedTier: 3,
    previousRefinedAmount: 1,
    currentRawAmount: 2,
  },

  // T5: 1 refinado T4 + 3 brutos T5 -> 1 refinado T5
  5: {
    tier: 5,
    previousRefinedTier: 4,
    previousRefinedAmount: 1,
    currentRawAmount: 3,
  },

  // T6: 1 refinado T5 + 4 brutos T6 -> 1 refinado T6
  6: {
    tier: 6,
    previousRefinedTier: 5,
    previousRefinedAmount: 1,
    currentRawAmount: 4,
  },

  // T7: 1 refinado T6 + 5 brutos T7 -> 1 refinado T7
  7: {
    tier: 7,
    previousRefinedTier: 6,
    previousRefinedAmount: 1,
    currentRawAmount: 5,
  },

  // T8: 1 refinado T7 + 5 brutos T8 -> 1 refinado T8
  8: {
    tier: 8,
    previousRefinedTier: 7,
    previousRefinedAmount: 1,
    currentRawAmount: 5,
  },
};
