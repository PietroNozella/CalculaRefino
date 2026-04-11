export type Tier = 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type ChainRawPrices = Partial<Record<Tier, number>>;

export type ChainIntermediateRefinedPrices = Partial<Record<Tier, number>>;

export interface ChainRefiningInput {
  targetTier: Tier;
  quantity: number;
  rawPrices: ChainRawPrices;
  intermediateRefinedPrices: ChainIntermediateRefinedPrices;
  finalRefinedPrice: number;
  cityReturnRate: number;
  marketTaxRate: number;
}

export interface TierCostBreakdown {
  tier: Tier;
  rawNeeded: number;
  rawReturned: number;
  netRawUsed: number;
  rawUnitPrice: number;
  rawCost: number;
  previousRefinedTier: Tier | null;
  previousRefinedUnitPrice: number;
  previousRefinedCost: number;
  totalTierCost: number;
}

export interface ChainRefiningResult {
  targetTier: Tier;
  quantity: number;
  breakdown: TierCostBreakdown[];
  totalRawCost: number;
  totalIntermediateRefinedCost: number;
  totalCost: number;
  grossRevenue: number;
  netRevenue: number;
  profit: number;
  profitPerRefined: number;
  profitMargin: number;
  breakEvenPrice: number;
}
