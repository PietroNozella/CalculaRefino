import type {
  ChainRefiningInput,
  ChainRefiningResult,
  Tier,
  TierCostBreakdown,
} from './types';
import { RAW_PER_REFINED, VALID_TIERS } from './constants';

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

function buildTierCostBreakdown(
  input: ChainRefiningInput,
  tier: Tier,
): TierCostBreakdown {
  const rawUnitPrice = input.rawPrices[tier] as number;
  const rawNeeded = RAW_PER_REFINED[tier] * input.quantity;
  const rawReturned = rawNeeded * input.cityReturnRate;
  const netRawUsed = rawNeeded - rawReturned;
  const rawCost = netRawUsed * rawUnitPrice;

  const previousRefinedTier = tier === 2 ? null : ((tier - 1) as Tier);
  const previousRefinedUnitPrice =
    previousRefinedTier === null ? 0 : (input.intermediateRefinedPrices[previousRefinedTier] as number);
  const previousRefinedCost = input.quantity * previousRefinedUnitPrice;
  const totalTierCost = rawCost + previousRefinedCost;

  return {
    tier,
    rawNeeded,
    rawReturned,
    netRawUsed,
    rawUnitPrice,
    rawCost,
    previousRefinedTier,
    previousRefinedUnitPrice,
    previousRefinedCost,
    totalTierCost,
  };
}

export function calculateChainRefiningProfit(input: ChainRefiningInput): ChainRefiningResult {
  validateChainRefiningInput(input);

  const breakdown: TierCostBreakdown[] = [];

  for (let tier = 2; tier <= input.targetTier; tier += 1) {
    breakdown.push(buildTierCostBreakdown(input, tier as Tier));
  }

  const totalRawCost = breakdown.reduce((total, item) => total + item.rawCost, 0);
  const totalIntermediateRefinedCost = breakdown.reduce(
    (total, item) => total + item.previousRefinedCost,
    0,
  );
  const totalCost = totalRawCost + totalIntermediateRefinedCost;
  const { grossRevenue, netRevenue } = calcRevenue(
    input.quantity,
    input.finalRefinedPrice,
    input.marketTaxRate,
  );
  const profit = netRevenue - totalCost;
  const profitPerRefined = profit / input.quantity;
  const profitMargin = calcProfitMargin(profit, netRevenue);
  const breakEvenPrice = calcBreakEvenPrice(totalCost, input.quantity, input.marketTaxRate);

  return {
    targetTier: input.targetTier,
    quantity: input.quantity,
    breakdown,
    totalRawCost,
    totalIntermediateRefinedCost,
    totalCost,
    grossRevenue,
    netRevenue,
    profit,
    profitPerRefined,
    profitMargin,
    breakEvenPrice,
  };
}
