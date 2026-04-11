import { calculateRefiningProfit } from './calculator';

// Cenário de exemplo: T4, 100 refinamentos, retorno padrão de 36.7%
const result = calculateRefiningProfit({
  tier: 4,
  quantity: 100,
  rawResourcePrice: 150,      // preço de compra do bruto (prata)
  refinedResourcePrice: 500,  // preço de venda do refinado (prata)
  cityReturnRate: 0.367,      // 36.7% de retorno — padrão de todas as cidades com buff
  marketTaxRate: 0.03,        // 3% de taxa de mercado
});

console.log('=== Resultado do Refino ===');
console.log(`Tier:               T${result.tier}`);
console.log(`Refinamentos:       ${result.quantity}`);
console.log(`Brutos necessários: ${result.rawResourcesNeeded}`);
console.log(`Brutos retornados:  ${result.rawResourcesReturned.toFixed(2)}`);
console.log(`Custo total:        ${result.totalCost.toFixed(2)} prata`);
console.log(`Receita bruta:      ${result.grossRevenue.toFixed(2)} prata`);
console.log(`Receita líquida:    ${result.netRevenue.toFixed(2)} prata`);
console.log(`Lucro:              ${result.profit.toFixed(2)} prata`);
console.log(`Lucro por refinado: ${result.profitPerRefined.toFixed(2)} prata`);
console.log(`Margem de lucro:    ${result.profitMargin.toFixed(2)}%`);
console.log(`Preço de equilíbrio:${result.breakEvenPrice.toFixed(2)} prata`);
