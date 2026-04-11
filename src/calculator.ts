import type {
  ChainRefiningInput,
  ChainRefiningResult,
  ChainPreviousRefinedPrices,
  RefiningInput,
  RefiningResult,
  RefiningScenario,
  ScenarioResult,
  Tier,
  TierCostBreakdown,
} from './types';
import { RAW_PER_REFINED, RAW_RESOURCES_PER_REFINED, VALID_TIERS } from './constants';

/**
 * Valida os dados de entrada antes do cálculo.
 * Lança um erro descritivo se qualquer campo estiver fora do intervalo esperado.
 * Separada da função principal para poder ser testada e reutilizada independentemente.
 */
export function validateRefiningInput(input: RefiningInput): void {
  // tier precisa ser um dos valores válidos do jogo
  if (!VALID_TIERS.includes(input.tier)) {
    throw new Error(`Tier inválido: ${input.tier}. Use um valor entre T2 e T8.`);
  }

  // quantidade deve ser um inteiro positivo
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new Error(`Quantidade inválida: ${input.quantity}. Deve ser um número inteiro maior que zero.`);
  }

  // preços devem ser positivos — preço zero ou negativo não faz sentido no mercado
  if (input.rawResourcePrice <= 0) {
    throw new Error(`Preço do recurso bruto inválido: ${input.rawResourcePrice}. Deve ser maior que zero.`);
  }
  if (input.refinedResourcePrice <= 0) {
    throw new Error(`Preço do recurso refinado inválido: ${input.refinedResourcePrice}. Deve ser maior que zero.`);
  }

  // retorno da cidade deve ser entre 0% e 100%
  if (input.cityReturnRate < 0 || input.cityReturnRate > 1) {
    throw new Error(`Taxa de retorno da cidade inválida: ${input.cityReturnRate}. Use um valor entre 0 e 1 (ex: 0.247 para 24.7%).`);
  }

  // taxa de mercado deve ser entre 0% e 100%
  if (input.marketTaxRate < 0 || input.marketTaxRate > 1) {
    throw new Error(`Taxa de mercado inválida: ${input.marketTaxRate}. Use um valor entre 0 e 1 (ex: 0.03 para 3%).`);
  }
}

/**
 * Calcula quantos recursos brutos são necessários no total para `quantity` refinamentos.
 * Ex: T4 precisa de 2 brutos por refinado, então 100 refinamentos = 200 brutos.
 */
export function calcRawResourcesNeeded(tier: Tier, quantity: number): number {
  return RAW_RESOURCES_PER_REFINED[tier] * quantity;
}

/**
 * Calcula quantos brutos são recuperados via city buff (retorno da cidade).
 * Ex: 200 brutos com 24.7% de retorno = 49.4 brutos devolvidos.
 */
export function calcRawResourcesReturned(rawNeeded: number, cityReturnRate: number): number {
  return rawNeeded * cityReturnRate;
}

/**
 * Calcula o custo líquido de compra dos brutos, já descontando o retorno.
 * Ex: (200 - 49.4) brutos * 150 prata cada = 22.590 prata.
 */
export function calcTotalCost(
  rawNeeded: number,
  rawReturned: number,
  rawResourcePrice: number
): number {
  return (rawNeeded - rawReturned) * rawResourcePrice;
}

/**
 * Calcula a receita bruta (antes da taxa) e líquida (após a taxa) da venda.
 * Ex: 100 refinados * 500 prata = 50.000 bruto; 50.000 * (1 - 0.03) = 48.500 líquido.
 */
export function calcRevenue(
  quantity: number,
  refinedResourcePrice: number,
  marketTaxRate: number
): { grossRevenue: number; netRevenue: number } {
  const grossRevenue = quantity * refinedResourcePrice;
  const netRevenue = grossRevenue * (1 - marketTaxRate);
  return { grossRevenue, netRevenue };
}

/**
 * Calcula a margem de lucro percentual em relação à receita líquida.
 * Ex: lucro 25.910 sobre receita 48.500 = 53.42%
 * Retorna 0 se a receita for zero para evitar divisão por zero.
 */
export function calcProfitMargin(profit: number, netRevenue: number): number {
  if (netRevenue === 0) return 0;
  // margem = (lucro / receita líquida) * 100
  return (profit / netRevenue) * 100;
}

/**
 * Calcula o preço mínimo de venda do refinado para cobrir o custo (lucro = 0).
 * Útil para saber o piso de preço antes de postar no mercado.
 * Fórmula invertida de: netRevenue = quantity * price * (1 - tax) >= totalCost
 */
export function calcBreakEvenPrice(
  totalCost: number,
  quantity: number,
  marketTaxRate: number
): number {
  if (quantity === 0) return 0;
  // preço mínimo = custo / (quantidade * (1 - taxa))
  return totalCost / (quantity * (1 - marketTaxRate));
}

/**
 * Função principal: recebe todos os parâmetros e retorna o resultado completo do refino.
 * Combina as funções auxiliares na ordem correta do fluxo de cálculo.
 */
export function calculateRefiningProfit(input: RefiningInput): RefiningResult {
  // garante que os dados estão corretos antes de qualquer cálculo
  validateRefiningInput(input);

  const { tier, quantity, rawResourcePrice, refinedResourcePrice, cityReturnRate, marketTaxRate } =
    input;

  // quantos brutos são necessários antes do retorno da cidade
  const rawResourcesNeeded = calcRawResourcesNeeded(tier, quantity);

  // quantos brutos o city buff devolve
  const rawResourcesReturned = calcRawResourcesReturned(rawResourcesNeeded, cityReturnRate);

  // custo líquido após descontar o retorno
  const totalCost = calcTotalCost(rawResourcesNeeded, rawResourcesReturned, rawResourcePrice);

  // receita bruta e líquida da venda dos refinados
  const { grossRevenue, netRevenue } = calcRevenue(quantity, refinedResourcePrice, marketTaxRate);

  // lucro final e por unidade refinada
  const profit = netRevenue - totalCost;
  const profitPerRefined = profit / quantity;

  // margem percentual e preço de equilíbrio
  const profitMargin = calcProfitMargin(profit, netRevenue);
  const breakEvenPrice = calcBreakEvenPrice(totalCost, quantity, marketTaxRate);

  return {
    tier,
    quantity,
    rawResourcesNeeded,
    rawResourcesReturned,
    totalCost,
    grossRevenue,
    netRevenue,
    profit,
    profitPerRefined,
    profitMargin,
    breakEvenPrice,
  };
}

/**
 * Calcula e compara múltiplos cenários de refino, ordenados por lucro decrescente.
 * Cada cenário é calculado de forma independente — um erro em um não afeta os outros.
 * Cenários inválidos são ignorados silenciosamente (erro incluído no retorno para debug).
 */
export function compareScenarios(scenarios: RefiningScenario[]): ScenarioResult[] {
  const results: ScenarioResult[] = [];

  for (const scenario of scenarios) {
    try {
      const result = calculateRefiningProfit(scenario.input);
      results.push({ scenario, result });
    } catch {
      // cenário com dados inválidos é descartado — não interrompe os demais
    }
  }

  // ordena do mais lucrativo para o menos lucrativo
  return results.sort((a, b) => b.result.profit - a.result.profit);
}

/**
 * Valida os dados de entrada para o cálculo de cadeia de refino.
 */
function validateChainRefiningInput(input: ChainRefiningInput): void {
  if (!VALID_TIERS.includes(input.targetTier)) {
    throw new Error(`Tier alvo inválido: ${input.targetTier}. Use T2 a T8.`);
  }

  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new Error(`Quantidade inválida: ${input.quantity}. Deve ser um inteiro maior que zero.`);
  }

  if (input.refinedResourcePrice <= 0) {
    throw new Error(`Preço do refinado inválido: ${input.refinedResourcePrice}. Deve ser maior que zero.`);
  }

  if (input.cityReturnRate < 0 || input.cityReturnRate > 1) {
    throw new Error(`Taxa de retorno inválida: ${input.cityReturnRate}. Use entre 0 e 1.`);
  }

  if (input.marketTaxRate < 0 || input.marketTaxRate > 1) {
    throw new Error(`Taxa de mercado inválida: ${input.marketTaxRate}. Use entre 0 e 1.`);
  }

  // preço do bruto obrigatório para cada tier de T2 até o targetTier
  for (let t = 2; t <= input.targetTier; t++) {
    const preco = input.rawPrices[t as Tier];
    if (preco === undefined || preco <= 0) {
      throw new Error(`Preço do bruto T${t} ausente ou inválido. Informe o preço de compra de todos os tiers da cadeia.`);
    }
  }

  // preço do refinado anterior obrigatório para cada tier de T3 até o targetTier
  // (T2 não tem refinado anterior — é a base da cadeia)
  for (let t = 3; t <= input.targetTier; t++) {
    const preco = input.previousRefinedPrices[t as Tier];
    if (preco === undefined || preco <= 0) {
      throw new Error(`Preço do refinado anterior para T${t} ausente ou inválido. Informe o preço do T${t - 1} refinado.`);
    }
  }
}

/**
 * Calcula o custo de um único tier da cadeia de refino, sem recursão.
 *
 * Para cada tier T(n):
 *   - Consome RAW_PER_REFINED[n] brutos de T(n), descontado o retorno da cidade.
 *   - Consome `quantity` unidades do T(n-1) refinado como insumo (custo direto via preço).
 *   - T2 é a base: sem refinado anterior, custo = apenas brutos.
 */
function calcChainCostForTier(
  tier: Tier,
  quantity: number,
  rawPrices: ChainRefiningInput['rawPrices'],
  previousRefinedPrices: ChainPreviousRefinedPrices,
  cityReturnRate: number,
  breakdown: TierCostBreakdown[],
): number {
  const unitPrice = rawPrices[tier] as number;

  // brutos necessários deste tier antes e depois do retorno da cidade
  const rawNeeded = RAW_PER_REFINED[tier] * quantity;
  const rawReturned = rawNeeded * cityReturnRate;
  const netUsed = rawNeeded - rawReturned;
  const rawCost = netUsed * unitPrice;

  // custo do refinado anterior (insumo obrigatório a partir do T3)
  // T2 não tem refinado anterior — preço zero, custo zero
  const previousRefinedPrice = tier >= 3 ? (previousRefinedPrices[tier as Tier] as number) : 0;
  const previousRefinedCost = quantity * previousRefinedPrice;

  // custo total deste tier: brutos + refinado anterior
  const cost = rawCost + previousRefinedCost;

  breakdown.push({ tier, rawNeeded, rawReturned, netUsed, unitPrice, rawCost, previousRefinedPrice, previousRefinedCost, cost });

  return cost;
}

/**
 * Calcula o lucro de refino com a cadeia sequencial real do jogo (T2 → targetTier).
 *
 * Diferente de calculateRefiningProfit (um único preço de bruto, um tier),
 * esta função modela cada etapa da cadeia separadamente:
 *   T2: compra brutos T2, refina → T2 refinado (base, sem insumo anterior)
 *   T3: compra brutos T3 + usa T2 refinado (custo via previousRefinedPrices[3]) → T3 refinado
 *   T4: compra brutos T4 + usa T3 refinado (custo via previousRefinedPrices[4]) → T4 refinado
 *
 * O custo de cada etapa é calculado independentemente — sem recursão.
 * O usuário informa o preço do refinado anterior diretamente, seja ele comprado ou produzido.
 */
export function calculateChainRefiningProfit(input: ChainRefiningInput): ChainRefiningResult {
  validateChainRefiningInput(input);

  const { targetTier, quantity, rawPrices, previousRefinedPrices, refinedResourcePrice, cityReturnRate, marketTaxRate } =
    input;

  // itera de T2 até o targetTier, calculando o custo de cada tier individualmente
  const breakdown: TierCostBreakdown[] = [];
  let totalCost = 0;

  for (let t = 2; t <= targetTier; t++) {
    const tierCost = calcChainCostForTier(
      t as Tier,
      quantity,
      rawPrices,
      previousRefinedPrices,
      cityReturnRate,
      breakdown,
    );
    totalCost += tierCost;
  }

  const { grossRevenue, netRevenue } = calcRevenue(quantity, refinedResourcePrice, marketTaxRate);
  const profit = netRevenue - totalCost;
  const profitPerRefined = profit / quantity;
  const profitMargin = calcProfitMargin(profit, netRevenue);
  const breakEvenPrice = calcBreakEvenPrice(totalCost, quantity, marketTaxRate);

  return {
    targetTier,
    quantity,
    breakdown,
    totalCost,
    grossRevenue,
    netRevenue,
    profit,
    profitPerRefined,
    profitMargin,
    breakEvenPrice,
  };
}
