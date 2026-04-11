import type {
  ChainRefiningInput,
  ChainRefiningResult,
  RefiningRecipe,
  Tier,
  TierCostBreakdown,
} from './types';
import { REFINING_RECIPES, VALID_TIERS } from './constants';

function validateChainRefiningInput(input: ChainRefiningInput): void {
  if (!VALID_TIERS.includes(input.targetTier)) {
    throw new Error(`Tier invalido: ${input.targetTier}. Use um valor entre T2 e T8.`);
  }

  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new Error(`Quantidade invalida: ${input.quantity}. Deve ser um numero inteiro maior que zero.`);
  }

  if (input.finalRefinedPrice <= 0) {
    throw new Error(`Preco do refinado final invalido: ${input.finalRefinedPrice}. Deve ser maior que zero.`);
  }

  if (input.cityReturnRate < 0 || input.cityReturnRate > 1) {
    throw new Error(`Taxa de retorno invalida: ${input.cityReturnRate}. Use um valor entre 0 e 1.`);
  }

  if (input.marketTaxRate < 0 || input.marketTaxRate > 1) {
    throw new Error(`Taxa de mercado invalida: ${input.marketTaxRate}. Use um valor entre 0 e 1.`);
  }

  for (let tier = 2; tier <= input.targetTier; tier += 1) {
    const rawPrice = input.rawPrices[tier as Tier];
    if (rawPrice === undefined || rawPrice <= 0) {
      throw new Error(`Informe um preco de bruto valido para T${tier}.`);
    }
  }

  for (let tier = 3; tier <= input.targetTier; tier += 1) {
    const previousTier = (tier - 1) as Tier;
    const refinedPrice = input.intermediateRefinedPrices[previousTier];
    if (refinedPrice === undefined || refinedPrice <= 0) {
      throw new Error(`Informe um preco de refinado valido para T${previousTier}, usado como insumo do T${tier}.`);
    }
  }
}

function calcRevenue(
  quantity: number,
  finalRefinedPrice: number,
  marketTaxRate: number,
): { grossRevenue: number; netRevenue: number } {
  const grossRevenue = quantity * finalRefinedPrice;
  const netRevenue = grossRevenue * (1 - marketTaxRate);
  return { grossRevenue, netRevenue };
}

function calcProfitMargin(profit: number, netRevenue: number): number {
  if (netRevenue === 0) {
    return 0;
  }

  return (profit / netRevenue) * 100;
}

function calcBreakEvenPrice(totalCost: number, quantity: number, marketTaxRate: number): number {
  if (quantity === 0) {
    return 0;
  }

  return totalCost / (quantity * (1 - marketTaxRate));
}

function getRefiningRecipe(tier: Tier): RefiningRecipe {
  return REFINING_RECIPES[tier];
}

function buildTierCostBreakdown(input: ChainRefiningInput, tier: Tier): TierCostBreakdown {
  const recipe = getRefiningRecipe(tier);
  const previousRefinedTier = recipe.previousRefinedTier;
  const previousRefinedQuantity = recipe.previousRefinedAmount * input.quantity;
  const rawQuantity = recipe.currentRawAmount * input.quantity;
  const previousRefinedUnitPrice =
    previousRefinedTier === null
      ? 0
      : (input.intermediateRefinedPrices[previousRefinedTier] as number);
  const rawUnitPrice = input.rawPrices[tier] as number;
  const previousRefinedCost = previousRefinedQuantity * previousRefinedUnitPrice;
  const rawCost = rawQuantity * rawUnitPrice;
  const grossTierCost = previousRefinedCost + rawCost;
  const returnedValue = grossTierCost * input.cityReturnRate;
  const netTierCost = grossTierCost - returnedValue;

  return {
    tier,
    recipe,
    previousRefinedTier,
    previousRefinedQuantity,
    previousRefinedUnitPrice,
    previousRefinedCost,
    rawQuantity,
    rawUnitPrice,
    rawCost,
    grossTierCost,
    returnedValue,
    netTierCost,
  };
}

export function calculateChainRefiningProfit(input: ChainRefiningInput): ChainRefiningResult {
  validateChainRefiningInput(input);

  const breakdown: TierCostBreakdown[] = [];

  for (let tier = 2; tier <= input.targetTier; tier += 1) {
    breakdown.push(buildTierCostBreakdown(input, tier as Tier));
  }

  const grossMaterialCost = breakdown.reduce((total, item) => total + item.grossTierCost, 0);
  const returnedResourceValue = breakdown.reduce((total, item) => total + item.returnedValue, 0);
  const totalCost = grossMaterialCost - returnedResourceValue;
  const { grossRevenue, netRevenue } = calcRevenue(
    input.quantity,
    input.finalRefinedPrice,
    input.marketTaxRate,
  );
  const profit = netRevenue - totalCost;
  const profitMargin = calcProfitMargin(profit, netRevenue);
  const breakEvenPrice = calcBreakEvenPrice(totalCost, input.quantity, input.marketTaxRate);

  return {
    targetTier: input.targetTier,
    quantity: input.quantity,
    breakdown,
    grossMaterialCost,
    returnedResourceValue,
    totalCost,
    grossRevenue,
    netRevenue,
    profit,
    profitMargin,
    breakEvenPrice,
  };
}
