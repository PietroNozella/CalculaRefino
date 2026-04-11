import type { Tier } from './types';

export const VALID_TIERS: Tier[] = [2, 3, 4, 5, 6, 7, 8];

export const RAW_PER_REFINED: Record<Tier, number> = {
  2: 2,
  3: 2,
  4: 2,
  5: 3,
  6: 4,
  7: 5,
  8: 5,
};
