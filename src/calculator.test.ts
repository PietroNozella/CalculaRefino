import { describe, it, expect } from 'vitest';
import {
  calcRawResourcesNeeded,
  calcRawResourcesReturned,
  calcTotalCost,
  calcRevenue,
  calcProfitMargin,
  calcBreakEvenPrice,
  calculateRefiningProfit,
  calculateChainRefiningProfit,
  compareScenarios,
  validateRefiningInput,
} from './calculator';
import type { ChainRefiningInput, RefiningScenario, TierCostBreakdown } from './types';

// =============================================================================
// ENTRADA PADRÃO
// Reutilizada em múltiplos grupos. Representa um cenário realista de T4 com
// buff de cidade e taxa VIP. Todos os valores foram verificados na planilha.
// =============================================================================
const INPUT_BASE = {
  tier: 4 as const,
  quantity: 100,
  rawResourcePrice: 150,
  refinedResourcePrice: 500,
  cityReturnRate: 0.247,
  marketTaxRate: 0.03,
};

// =============================================================================
// calcRawResourcesNeeded
// Protege: o contrato de brutos por tier. Se alguém alterar RAW_RESOURCES_PER_REFINED
// por engano, pelo menos um destes testes vai quebrar imediatamente.
// =============================================================================
describe('calcRawResourcesNeeded', () => {
  it('T2 e T3 requerem 2 brutos por refinado', () => {
    expect(calcRawResourcesNeeded(2, 100)).toBe(200);
    expect(calcRawResourcesNeeded(3, 100)).toBe(200);
  });

  it('T4 requer 2 brutos por refinado', () => {
    expect(calcRawResourcesNeeded(4, 100)).toBe(200);
  });

  it('T5 requer 3 brutos por refinado', () => {
    expect(calcRawResourcesNeeded(5, 50)).toBe(150);
  });

  it('T6 requer 4 brutos por refinado', () => {
    expect(calcRawResourcesNeeded(6, 10)).toBe(40);
  });

  it('T7 e T8 requerem 5 brutos por refinado', () => {
    expect(calcRawResourcesNeeded(7, 10)).toBe(50);
    expect(calcRawResourcesNeeded(8, 10)).toBe(50);
  });

  it('escala linearmente com a quantidade', () => {
    expect(calcRawResourcesNeeded(4, 1)).toBe(2);
    expect(calcRawResourcesNeeded(4, 1000)).toBe(2000);
  });
});

// =============================================================================
// calcRawResourcesReturned
// Protege: a fórmula do city buff. O retorno é linear — qualquer coeficiente
// errado (ex: dividir em vez de multiplicar) quebra os casos extremos.
// =============================================================================
describe('calcRawResourcesReturned', () => {
  it('24.7% de retorno sobre 200 brutos ≈ 49.4', () => {
    expect(calcRawResourcesReturned(200, 0.247)).toBeCloseTo(49.4);
  });

  it('retorno zero quando não há buff de cidade (cityReturnRate = 0)', () => {
    expect(calcRawResourcesReturned(200, 0)).toBe(0);
  });

  it('retorno total quando cityReturnRate = 1 (hipotético 100%)', () => {
    // garante que 100% de retorno devolve tudo, sem resultado negativo
    expect(calcRawResourcesReturned(200, 1)).toBe(200);
  });

  it('retorno escala com a quantidade de brutos', () => {
    expect(calcRawResourcesReturned(0, 0.247)).toBe(0);
    expect(calcRawResourcesReturned(400, 0.247)).toBeCloseTo(98.8);
  });
});

// =============================================================================
// calcTotalCost
// Protege: a fórmula de custo líquido. Os casos extremos garantem que o retorno
// nunca resulta em custo negativo e que custo zero é matematicamente possível.
// =============================================================================
describe('calcTotalCost', () => {
  it('custo normal: (200 - 49.4) * 150 ≈ 22.590', () => {
    expect(calcTotalCost(200, 49.4, 150)).toBeCloseTo(22590);
  });

  it('sem retorno: custo = brutos * preço (200 * 150 = 30.000)', () => {
    expect(calcTotalCost(200, 0, 150)).toBe(30000);
  });

  it('retorno total: custo é zero (todos os brutos foram devolvidos)', () => {
    // se a cidade devolver 100% dos brutos, o custo de matéria-prima é zero
    expect(calcTotalCost(200, 200, 150)).toBe(0);
  });

  it('custo aumenta proporcionalmente ao preço do bruto', () => {
    expect(calcTotalCost(100, 0, 100)).toBe(10000);
    expect(calcTotalCost(100, 0, 200)).toBe(20000);
  });
});

// =============================================================================
// calcRevenue
// Protege: que a taxa de mercado nunca aumenta a receita e que receita zero
// ocorre apenas quando taxa = 100% ou preço = 0.
// =============================================================================
describe('calcRevenue', () => {
  it('taxa 3%: receita bruta 50.000, líquida 48.500', () => {
    const { grossRevenue, netRevenue } = calcRevenue(100, 500, 0.03);
    expect(grossRevenue).toBe(50000);
    expect(netRevenue).toBeCloseTo(48500);
  });

  it('taxa zero: receita bruta = receita líquida', () => {
    const { grossRevenue, netRevenue } = calcRevenue(100, 500, 0);
    expect(netRevenue).toBe(grossRevenue);
  });

  it('taxa 100%: receita líquida é zero (mercado retém tudo)', () => {
    const { grossRevenue, netRevenue } = calcRevenue(100, 500, 1);
    expect(grossRevenue).toBe(50000);
    expect(netRevenue).toBe(0);
  });

  it('receita líquida é sempre <= receita bruta', () => {
    const { grossRevenue, netRevenue } = calcRevenue(100, 500, 0.03);
    expect(netRevenue).toBeLessThanOrEqual(grossRevenue);
  });

  it('escala linearmente com quantidade e preço', () => {
    const { grossRevenue } = calcRevenue(200, 500, 0);
    expect(grossRevenue).toBe(100000);
  });
});

// =============================================================================
// calcProfitMargin
// Protege: que a margem reflete corretamente o sinal do lucro e que a divisão
// por zero nunca ocorre (receita zero é um edge case real quando taxa = 100%).
// =============================================================================
describe('calcProfitMargin', () => {
  it('margem positiva: (25.910 / 48.500) * 100 ≈ 53.4%', () => {
    expect(calcProfitMargin(25910, 48500)).toBeCloseTo(53.42, 1);
  });

  it('margem 100%: quando custo é zero, todo o lucro é margem', () => {
    expect(calcProfitMargin(48500, 48500)).toBeCloseTo(100);
  });

  it('margem zero: sem lucro e sem prejuízo', () => {
    expect(calcProfitMargin(0, 48500)).toBe(0);
  });

  it('margem negativa quando há prejuízo', () => {
    expect(calcProfitMargin(-5000, 48500)).toBeCloseTo(-10.31, 1);
  });

  it('retorna 0 quando receita líquida é zero (evita divisão por zero)', () => {
    // cenário: taxa de mercado = 100% ou preço de venda = 0
    expect(calcProfitMargin(0, 0)).toBe(0);
    expect(calcProfitMargin(100, 0)).toBe(0);
  });
});

// =============================================================================
// calcBreakEvenPrice
// Protege: a fórmula inversa da receita. O invariante crítico é que vender
// exatamente no break-even resulta em lucro zero (testado em calculateRefiningProfit).
// =============================================================================
describe('calcBreakEvenPrice', () => {
  it('break-even com taxa: 22.590 / (100 * 0.97) ≈ 232.88', () => {
    expect(calcBreakEvenPrice(22590, 100, 0.03)).toBeCloseTo(232.88, 1);
  });

  it('break-even sem taxa: custo / quantidade = 22.590 / 100 = 225.90', () => {
    expect(calcBreakEvenPrice(22590, 100, 0)).toBeCloseTo(225.9);
  });

  it('break-even com custo zero é zero (city buff de 100%)', () => {
    // se o custo for zero, qualquer preço de venda gera lucro — piso é zero
    expect(calcBreakEvenPrice(0, 100, 0.03)).toBe(0);
  });

  it('retorna 0 quando quantidade é zero (evita divisão por zero)', () => {
    expect(calcBreakEvenPrice(22590, 0, 0.03)).toBe(0);
  });

  it('taxa mais alta eleva o break-even (precisa vender mais caro para cobrir)', () => {
    const semTaxa = calcBreakEvenPrice(10000, 100, 0);
    const comTaxa = calcBreakEvenPrice(10000, 100, 0.1);
    expect(comTaxa).toBeGreaterThan(semTaxa);
  });
});

// =============================================================================
// calculateRefiningProfit — função principal
// Protege: a integridade do fluxo completo. Além de verificar valores pontuais,
// testa invariantes matemáticas que valem independente dos inputs.
// =============================================================================
describe('calculateRefiningProfit', () => {

  describe('cenário lucrativo (T4, buff 24.7%, taxa 3%)', () => {
    it('calcula todos os campos corretamente', () => {
      const r = calculateRefiningProfit(INPUT_BASE);

      expect(r.rawResourcesNeeded).toBe(200);
      expect(r.rawResourcesReturned).toBeCloseTo(49.4);
      expect(r.totalCost).toBeCloseTo(22590);
      expect(r.grossRevenue).toBe(50000);
      expect(r.netRevenue).toBeCloseTo(48500);
      expect(r.profit).toBeCloseTo(25910);
      expect(r.profitPerRefined).toBeCloseTo(259.1);
      expect(r.profitMargin).toBeCloseTo(53.42, 1);
      expect(r.breakEvenPrice).toBeCloseTo(232.88, 1);
    });

    it('lucro por unidade = lucro total / quantidade', () => {
      const r = calculateRefiningProfit(INPUT_BASE);
      expect(r.profitPerRefined).toBeCloseTo(r.profit / r.quantity);
    });

    it('break-even é menor que o preço de venda quando há lucro', () => {
      const r = calculateRefiningProfit(INPUT_BASE);
      expect(r.breakEvenPrice).toBeLessThan(INPUT_BASE.refinedResourcePrice);
    });
  });

  describe('cenário de prejuízo (preço de venda baixo)', () => {
    it('lucro é negativo', () => {
      const r = calculateRefiningProfit({ ...INPUT_BASE, refinedResourcePrice: 100 });
      expect(r.profit).toBeLessThan(0);
    });

    it('margem é negativa', () => {
      const r = calculateRefiningProfit({ ...INPUT_BASE, refinedResourcePrice: 100 });
      expect(r.profitMargin).toBeLessThan(0);
    });

    it('break-even é maior que o preço de venda quando há prejuízo', () => {
      const preco = 100;
      const r = calculateRefiningProfit({ ...INPUT_BASE, refinedResourcePrice: preco });
      expect(r.breakEvenPrice).toBeGreaterThan(preco);
    });
  });

  describe('retorno zero (sem buff de cidade)', () => {
    const semRetorno = { ...INPUT_BASE, cityReturnRate: 0 };

    it('brutos devolvidos = 0', () => {
      expect(calculateRefiningProfit(semRetorno).rawResourcesReturned).toBe(0);
    });

    it('custo é maior sem buff (paga mais brutos)', () => {
      const comRetorno = calculateRefiningProfit(INPUT_BASE);
      const semRetornoResult = calculateRefiningProfit(semRetorno);
      expect(semRetornoResult.totalCost).toBeGreaterThan(comRetorno.totalCost);
    });

    it('lucro é menor sem buff', () => {
      const comRetorno = calculateRefiningProfit(INPUT_BASE);
      const semRetornoResult = calculateRefiningProfit(semRetorno);
      expect(semRetornoResult.profit).toBeLessThan(comRetorno.profit);
    });
  });

  describe('taxa de mercado zero', () => {
    const semTaxa = { ...INPUT_BASE, marketTaxRate: 0 };

    it('receita bruta = receita líquida', () => {
      const r = calculateRefiningProfit(semTaxa);
      expect(r.netRevenue).toBe(r.grossRevenue);
    });

    it('lucro é maior sem taxa', () => {
      const comTaxa = calculateRefiningProfit(INPUT_BASE);
      const semTaxaResult = calculateRefiningProfit(semTaxa);
      expect(semTaxaResult.profit).toBeGreaterThan(comTaxa.profit);
    });
  });

  describe('invariantes matemáticas', () => {
    // Estas propriedades valem para qualquer input válido.
    // Protegem contra refatorações que quebrem a consistência interna.

    it('profit = netRevenue - totalCost', () => {
      const r = calculateRefiningProfit(INPUT_BASE);
      expect(r.profit).toBeCloseTo(r.netRevenue - r.totalCost);
    });

    it('vender no break-even resulta em lucro próximo de zero', () => {
      const r = calculateRefiningProfit(INPUT_BASE);
      // recalcula com o próprio break-even como preço de venda
      const noEquilibrio = calculateRefiningProfit({
        ...INPUT_BASE,
        refinedResourcePrice: r.breakEvenPrice,
      });
      expect(noEquilibrio.profit).toBeCloseTo(0, 0);
    });

    it('rawResourcesNeeded - rawResourcesReturned = brutos efetivamente gastos', () => {
      const r = calculateRefiningProfit(INPUT_BASE);
      const brutosEfetivos = r.rawResourcesNeeded - r.rawResourcesReturned;
      // custo = brutos efetivos * preço
      expect(r.totalCost).toBeCloseTo(brutosEfetivos * INPUT_BASE.rawResourcePrice);
    });

    it('tier T8 consome mais brutos que T4 para a mesma quantidade', () => {
      const t4 = calculateRefiningProfit({ ...INPUT_BASE, tier: 4 });
      const t8 = calculateRefiningProfit({ ...INPUT_BASE, tier: 8 });
      expect(t8.rawResourcesNeeded).toBeGreaterThan(t4.rawResourcesNeeded);
    });
  });
});

// =============================================================================
// validateRefiningInput
// Protege: que entradas inválidas nunca chegam ao cálculo. Cada caso de erro
// mapeia para uma mensagem específica — isso evita que a UI mostre erros genéricos.
// =============================================================================
describe('validateRefiningInput', () => {
  const base = { ...INPUT_BASE };

  describe('entradas válidas (não devem lançar erro)', () => {
    it('aceita todos os tiers válidos (T2 a T8)', () => {
      const tiers = [2, 3, 4, 5, 6, 7, 8] as const;
      for (const tier of tiers) {
        expect(() => validateRefiningInput({ ...base, tier })).not.toThrow();
      }
    });

    it('aceita cityReturnRate nos limites: 0 e 1', () => {
      expect(() => validateRefiningInput({ ...base, cityReturnRate: 0 })).not.toThrow();
      expect(() => validateRefiningInput({ ...base, cityReturnRate: 1 })).not.toThrow();
    });

    it('aceita marketTaxRate nos limites: 0 e 1', () => {
      expect(() => validateRefiningInput({ ...base, marketTaxRate: 0 })).not.toThrow();
      expect(() => validateRefiningInput({ ...base, marketTaxRate: 1 })).not.toThrow();
    });

    it('aceita quantidade mínima de 1', () => {
      expect(() => validateRefiningInput({ ...base, quantity: 1 })).not.toThrow();
    });
  });

  describe('tier inválido', () => {
    it('rejeita tier 1 (abaixo do mínimo)', () => {
      // @ts-expect-error testando valor inválido intencionalmente
      expect(() => validateRefiningInput({ ...base, tier: 1 })).toThrow(/Tier inválido/);
    });

    it('rejeita tier 9 (acima do máximo)', () => {
      // @ts-expect-error testando valor inválido intencionalmente
      expect(() => validateRefiningInput({ ...base, tier: 9 })).toThrow(/Tier inválido/);
    });
  });

  describe('quantidade inválida', () => {
    it('rejeita quantidade zero', () => {
      expect(() => validateRefiningInput({ ...base, quantity: 0 })).toThrow(/Quantidade inválida/);
    });

    it('rejeita quantidade negativa', () => {
      expect(() => validateRefiningInput({ ...base, quantity: -10 })).toThrow(/Quantidade inválida/);
    });

    it('rejeita quantidade fracionada (refino é sempre inteiro)', () => {
      expect(() => validateRefiningInput({ ...base, quantity: 10.5 })).toThrow(/Quantidade inválida/);
    });
  });

  describe('preço inválido', () => {
    it('rejeita preço do bruto zero', () => {
      expect(() => validateRefiningInput({ ...base, rawResourcePrice: 0 })).toThrow(/recurso bruto/);
    });

    it('rejeita preço do bruto negativo', () => {
      expect(() => validateRefiningInput({ ...base, rawResourcePrice: -1 })).toThrow(/recurso bruto/);
    });

    it('rejeita preço do refinado zero', () => {
      expect(() => validateRefiningInput({ ...base, refinedResourcePrice: 0 })).toThrow(/recurso refinado/);
    });

    it('rejeita preço do refinado negativo', () => {
      expect(() => validateRefiningInput({ ...base, refinedResourcePrice: -500 })).toThrow(/recurso refinado/);
    });
  });

  describe('taxas fora do intervalo', () => {
    it('rejeita cityReturnRate negativo', () => {
      expect(() => validateRefiningInput({ ...base, cityReturnRate: -0.1 })).toThrow(/retorno da cidade/);
    });

    it('rejeita cityReturnRate acima de 1', () => {
      expect(() => validateRefiningInput({ ...base, cityReturnRate: 1.5 })).toThrow(/retorno da cidade/);
    });

    it('rejeita marketTaxRate negativo', () => {
      expect(() => validateRefiningInput({ ...base, marketTaxRate: -0.01 })).toThrow(/Taxa de mercado/);
    });

    it('rejeita marketTaxRate acima de 1', () => {
      expect(() => validateRefiningInput({ ...base, marketTaxRate: 1.1 })).toThrow(/Taxa de mercado/);
    });
  });
});

// =============================================================================
// compareScenarios
// Protege: que a comparação ordena corretamente, é tolerante a cenários inválidos
// e preserva a identidade de cada cenário no resultado.
// =============================================================================
describe('compareScenarios', () => {
  // três cenários com lucros diferentes para testar ordenação
  const cenarioLucrativo: RefiningScenario = {
    id: 'lucrativo',
    label: 'Cenário lucrativo',
    resource: 'fibra',
    buyCity: 'Thetford',
    sellCity: 'Thetford',
    input: { ...INPUT_BASE, refinedResourcePrice: 500 }, // lucro ~25.910
  };

  const cenarioModerado: RefiningScenario = {
    id: 'moderado',
    label: 'Cenário moderado',
    resource: 'fibra',
    buyCity: 'Lymhurst',
    sellCity: 'Lymhurst',
    input: { ...INPUT_BASE, refinedResourcePrice: 350 }, // lucro ~10.460
  };

  const cenarioPrejuizo: RefiningScenario = {
    id: 'prejuizo',
    label: 'Cenário de prejuízo',
    resource: 'pelego',
    buyCity: 'Lymhurst',
    sellCity: 'Thetford',
    input: { ...INPUT_BASE, refinedResourcePrice: 100 }, // lucro negativo
  };

  it('retorna um resultado para cada cenário válido', () => {
    const results = compareScenarios([cenarioLucrativo, cenarioModerado]);
    expect(results).toHaveLength(2);
  });

  it('ordena do mais lucrativo para o menos lucrativo', () => {
    const results = compareScenarios([cenarioPrejuizo, cenarioModerado, cenarioLucrativo]);
    expect(results[0].scenario.id).toBe('lucrativo');
    expect(results[1].scenario.id).toBe('moderado');
    expect(results[2].scenario.id).toBe('prejuizo');
  });

  it('o resultado contém o cenário original e o resultado do cálculo', () => {
    const [first] = compareScenarios([cenarioLucrativo]);
    expect(first.scenario).toBe(cenarioLucrativo);         // mesma referência
    expect(first.result.profit).toBeCloseTo(25910, -2);    // resultado calculado
  });

  it('descarta cenários com input inválido sem interromper os válidos', () => {
    const invalido: RefiningScenario = {
      id: 'invalido',
      label: 'Cenário inválido',
      resource: 'fibra',
      buyCity: 'Thetford',
      sellCity: 'Thetford',
      // @ts-expect-error testando cenário inválido intencionalmente
      input: { ...INPUT_BASE, tier: 99 },
    };

    const results = compareScenarios([cenarioLucrativo, invalido, cenarioModerado]);
    expect(results).toHaveLength(2);                       // inválido descartado
    expect(results.map(r => r.scenario.id)).not.toContain('invalido');
  });

  it('retorna lista vazia quando todos os cenários são inválidos', () => {
    const invalido: RefiningScenario = {
      id: 'invalido',
      label: 'Inválido',
      resource: 'fibra',
      buyCity: 'Thetford',
      sellCity: 'Thetford',
      // @ts-expect-error testando cenário inválido intencionalmente
      input: { ...INPUT_BASE, quantity: 0 },
    };
    expect(compareScenarios([invalido])).toHaveLength(0);
  });

  it('retorna lista vazia para entrada vazia', () => {
    expect(compareScenarios([])).toHaveLength(0);
  });
});

// =============================================================================
// calculateChainRefiningProfit
// Protege: a cadeia sequencial real do jogo:
//   T2: rawCost = 2*qty*(1-retorno)*preçoT2; previousRefinedCost = 0
//   T3: rawCost = 2*qty*(1-retorno)*preçoT3; previousRefinedCost = qty * preçoT2refinado
//   T4: rawCost = 2*qty*(1-retorno)*preçoT4; previousRefinedCost = qty * preçoT3refinado
//
// Cálculo manual para 100 unidades de T4 (retorno 24.7%, sem retorno para simplificar):
//   rawPrices: { 2: 25, 3: 36, 4: 66 }
//   previousRefinedPrices: { 3: 40, 4: 80 }   — T2 refinado custa 40, T3 refinado custa 80
//
//   T2: rawNeeded=200, retorno=49.4, netUsed=150.6, rawCost=3765, prevRefinedCost=0, cost=3765
//   T3: rawNeeded=200, retorno=49.4, netUsed=150.6, rawCost=5421.6, prevRefinedCost=4000, cost=9421.6
//   T4: rawNeeded=200, retorno=49.4, netUsed=150.6, rawCost=9939.6, prevRefinedCost=8000, cost=17939.6
//   totalCost ≈ 31.126,2
// =============================================================================
describe('calculateChainRefiningProfit', () => {
  // entrada baseada nos preços reais da planilha com previousRefinedPrices
  const inputFibraT4: ChainRefiningInput = {
    targetTier: 4,
    quantity: 100,
    rawPrices: { 2: 25, 3: 36, 4: 66 },
    previousRefinedPrices: { 3: 40, 4: 80 }, // T2 refinado custa 40 (insumo do T3), T3 refinado custa 80 (insumo do T4)
    refinedResourcePrice: 500,
    cityReturnRate: 0.247,
    marketTaxRate: 0.03,
  };

  describe('estrutura do breakdown para fibra T4', () => {
    it('gera breakdown com 3 tiers (T2, T3, T4) em ordem crescente', () => {
      const r = calculateChainRefiningProfit(inputFibraT4);
      expect(r.breakdown).toHaveLength(3);
      expect(r.breakdown.map(b => b.tier)).toEqual([2, 3, 4]);
    });

    it('cada tier consome RAW_PER_REFINED[tier] * quantity brutos', () => {
      // T2–T4: RAW_PER_REFINED = 2, então rawNeeded = 2 * 100 = 200 para cada tier
      const r = calculateChainRefiningProfit(inputFibraT4);
      expect(r.breakdown[0].rawNeeded).toBeCloseTo(200); // T2: 2 * 100
      expect(r.breakdown[1].rawNeeded).toBeCloseTo(200); // T3: 2 * 100
      expect(r.breakdown[2].rawNeeded).toBeCloseTo(200); // T4: 2 * 100
    });

    it('retorno = rawNeeded * cityReturnRate em cada tier', () => {
      const r = calculateChainRefiningProfit(inputFibraT4);
      for (const b of r.breakdown) {
        expect(b.rawReturned).toBeCloseTo(b.rawNeeded * 0.247);
      }
    });

    it('netUsed = rawNeeded - rawReturned em cada tier', () => {
      const r = calculateChainRefiningProfit(inputFibraT4);
      for (const b of r.breakdown) {
        expect(b.netUsed).toBeCloseTo(b.rawNeeded - b.rawReturned);
      }
    });

    it('rawCost = netUsed * unitPrice em cada tier', () => {
      const r = calculateChainRefiningProfit(inputFibraT4);
      for (const b of r.breakdown) {
        expect(b.rawCost).toBeCloseTo(b.netUsed * b.unitPrice);
      }
    });

    it('T2 não tem refinado anterior: previousRefinedPrice=0, previousRefinedCost=0', () => {
      const r = calculateChainRefiningProfit(inputFibraT4);
      const t2 = r.breakdown.find(b => b.tier === 2) as TierCostBreakdown;
      expect(t2.previousRefinedPrice).toBe(0);
      expect(t2.previousRefinedCost).toBe(0);
    });

    it('T3 usa preço do T2 refinado: previousRefinedCost = 100 * 40 = 4.000', () => {
      const r = calculateChainRefiningProfit(inputFibraT4);
      const t3 = r.breakdown.find(b => b.tier === 3) as TierCostBreakdown;
      expect(t3.previousRefinedPrice).toBe(40);
      expect(t3.previousRefinedCost).toBeCloseTo(4000);
    });

    it('T4 usa preço do T3 refinado: previousRefinedCost = 100 * 80 = 8.000', () => {
      const r = calculateChainRefiningProfit(inputFibraT4);
      const t4 = r.breakdown.find(b => b.tier === 4) as TierCostBreakdown;
      expect(t4.previousRefinedPrice).toBe(80);
      expect(t4.previousRefinedCost).toBeCloseTo(8000);
    });

    it('cost de cada tier = rawCost + previousRefinedCost', () => {
      const r = calculateChainRefiningProfit(inputFibraT4);
      for (const b of r.breakdown) {
        expect(b.cost).toBeCloseTo(b.rawCost + b.previousRefinedCost);
      }
    });
  });

  describe('invariantes financeiras', () => {
    it('totalCost = soma dos custos do breakdown', () => {
      const r = calculateChainRefiningProfit(inputFibraT4);
      const soma = r.breakdown.reduce((acc, b) => acc + b.cost, 0);
      expect(r.totalCost).toBeCloseTo(soma);
    });

    it('profit = netRevenue - totalCost', () => {
      const r = calculateChainRefiningProfit(inputFibraT4);
      expect(r.profit).toBeCloseTo(r.netRevenue - r.totalCost);
    });

    it('profitPerRefined = profit / quantity', () => {
      const r = calculateChainRefiningProfit(inputFibraT4);
      expect(r.profitPerRefined).toBeCloseTo(r.profit / r.quantity);
    });

    it('vender no break-even resulta em lucro próximo de zero', () => {
      const r = calculateChainRefiningProfit(inputFibraT4);
      const noEquilibrio = calculateChainRefiningProfit({
        ...inputFibraT4,
        refinedResourcePrice: r.breakEvenPrice,
      });
      expect(noEquilibrio.profit).toBeCloseTo(0, 0);
    });
  });

  describe('retorno zero (sem buff de cidade)', () => {
    const semRetorno = { ...inputFibraT4, cityReturnRate: 0 };

    it('rawReturned é zero e netUsed = rawNeeded em todos os tiers', () => {
      const r = calculateChainRefiningProfit(semRetorno);
      for (const b of r.breakdown) {
        expect(b.rawReturned).toBe(0);
        expect(b.netUsed).toBeCloseTo(b.rawNeeded);
      }
    });

    it('custo total dos brutos é maior sem retorno (previousRefinedCost não muda)', () => {
      const comRetorno = calculateChainRefiningProfit(inputFibraT4);
      const semRetornoResult = calculateChainRefiningProfit(semRetorno);
      // totalCost maior porque rawCost aumenta (não há retorno de brutos)
      expect(semRetornoResult.totalCost).toBeGreaterThan(comRetorno.totalCost);
    });
  });

  describe('refino de T2 (cadeia mínima — sem tier anterior)', () => {
    // T2 é a base: só precisa de brutos T2, nenhum refinado anterior
    const inputT2: ChainRefiningInput = {
      targetTier: 2,
      quantity: 100,
      rawPrices: { 2: 25 },
      previousRefinedPrices: {}, // T2 não tem refinado anterior
      refinedResourcePrice: 50,
      cityReturnRate: 0.247,
      marketTaxRate: 0.03,
    };

    it('breakdown tem apenas 1 tier (T2)', () => {
      const r = calculateChainRefiningProfit(inputT2);
      expect(r.breakdown).toHaveLength(1);
      expect(r.breakdown[0].tier).toBe(2);
    });

    it('rawNeeded = 2 * 100 = 200 (RAW_PER_REFINED[2] = 2)', () => {
      const r = calculateChainRefiningProfit(inputT2);
      expect(r.breakdown[0].rawNeeded).toBeCloseTo(200);
    });

    it('custo correto: rawCost = 200*(1-0.247)*25 = 3.765, sem previousRefinedCost', () => {
      const r = calculateChainRefiningProfit(inputT2);
      expect(r.breakdown[0].rawCost).toBeCloseTo(3765, 0);
      expect(r.breakdown[0].previousRefinedCost).toBe(0);
      expect(r.totalCost).toBeCloseTo(3765, 0);
    });
  });

  describe('T5 usa RAW_PER_REFINED = 3 (não 2)', () => {
    const inputT5: ChainRefiningInput = {
      targetTier: 5,
      quantity: 10,
      rawPrices: { 2: 25, 3: 36, 4: 66, 5: 150 },
      previousRefinedPrices: { 3: 40, 4: 80, 5: 120 }, // preço do refinado anterior de cada etapa
      refinedResourcePrice: 1000,
      cityReturnRate: 0,  // sem retorno para simplificar a verificação
      marketTaxRate: 0,
    };

    it('T5 rawNeeded = 3 * 10 = 30 (RAW_PER_REFINED[5] = 3)', () => {
      const r = calculateChainRefiningProfit(inputT5);
      const t5 = r.breakdown.find(b => b.tier === 5)!;
      expect(t5.rawNeeded).toBeCloseTo(30);
    });

    it('tiers anteriores (T2–T4) ainda usam RAW_PER_REFINED = 2', () => {
      const r = calculateChainRefiningProfit(inputT5);
      for (const b of r.breakdown.filter(b => b.tier <= 4)) {
        expect(b.rawNeeded).toBeCloseTo(2 * 10);
      }
    });

    it('T5 previousRefinedCost = qty * previousRefinedPrices[5] = 10 * 120 = 1200', () => {
      const r = calculateChainRefiningProfit(inputT5);
      const t5 = r.breakdown.find(b => b.tier === 5) as TierCostBreakdown;
      expect(t5.previousRefinedPrice).toBe(120);
      expect(t5.previousRefinedCost).toBeCloseTo(1200);
    });
  });

  describe('validação de entrada', () => {
    it('lança erro se preço do bruto de algum tier estiver ausente', () => {
      const semPrecoT3: ChainRefiningInput = {
        ...inputFibraT4,
        rawPrices: { 2: 25, 4: 66 }, // T3 ausente
      };
      expect(() => calculateChainRefiningProfit(semPrecoT3)).toThrow(/T3/);
    });

    it('lança erro se preço do refinado anterior estiver ausente (ex: T3 sem preço do T2 refinado)', () => {
      const semPreviousT3: ChainRefiningInput = {
        ...inputFibraT4,
        previousRefinedPrices: { 4: 80 }, // faltou informar preço do T2 refinado (insumo do T3)
      };
      expect(() => calculateChainRefiningProfit(semPreviousT3)).toThrow(/T3/);
    });

    it('lança erro para tier alvo inválido', () => {
      // @ts-expect-error testando valor inválido intencionalmente
      expect(() => calculateChainRefiningProfit({ ...inputFibraT4, targetTier: 9 })).toThrow(/Tier alvo/);
    });

    it('lança erro para quantidade zero', () => {
      expect(() => calculateChainRefiningProfit({ ...inputFibraT4, quantity: 0 })).toThrow(/Quantidade/);
    });

    it('lança erro para preço do refinado zero', () => {
      expect(() => calculateChainRefiningProfit({ ...inputFibraT4, refinedResourcePrice: 0 })).toThrow(/refinado/);
    });
  });
});
