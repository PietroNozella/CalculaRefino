export type Tier = 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type ChainRawPrices = Partial<Record<Tier, number>>;

export type ChainIntermediateRefinedPrices = Partial<Record<Tier, number>>;

export interface RefiningRecipe {
  tier: Tier;
  previousRefinedTier: Tier | null;
  previousRefinedAmount: number;
  currentRawAmount: number;
}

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
  recipe: RefiningRecipe;
  previousRefinedTier: Tier | null;
  previousRefinedQuantity: number;
  previousRefinedUnitPrice: number;
  previousRefinedCost: number;
  rawQuantity: number;
  rawUnitPrice: number;
  rawCost: number;
  grossTierCost: number;
  returnedValue: number;
  netTierCost: number;
}

export interface ChainRefiningResult {
  targetTier: Tier;
  quantity: number;
  breakdown: TierCostBreakdown[];
  grossMaterialCost: number;
  returnedResourceValue: number;
  totalCost: number;
  grossRevenue: number;
  netRevenue: number;
  profit: number;
  profitMargin: number;
  breakEvenPrice: number;
}
