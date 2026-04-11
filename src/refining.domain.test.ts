import { describe, expect, it } from 'vitest';
import {
  buscarReceitaDeRefino,
  calcularCustoBruto,
  calcularCustoLiquido,
  calcularMargemPercentual,
  calcularMateriaisNecessarios,
  calcularPrecoEquilibrio,
  calcularReceitaLiquida,
  calcularResultadoRefino,
  calcularValorRetornado,
} from './calculator';
import type { TierRefinavel } from './types';

const TAXA_RETORNO = 0.367;
const TAXA_MERCADO = 0.03;
const PRECO_REFINADO_ANTERIOR = 100;
const PRECO_BRUTO_ATUAL = 50;
const PRECO_VENDA_REFINADO = 300;

const CASOS_POR_TIER: Array<{
  tier: TierRefinavel;
  tierAnterior: number;
  quantidadeBrutoAtual: number;
}> = [
  { tier: 3, tierAnterior: 2, quantidadeBrutoAtual: 2 },
  { tier: 4, tierAnterior: 3, quantidadeBrutoAtual: 2 },
  { tier: 5, tierAnterior: 4, quantidadeBrutoAtual: 3 },
  { tier: 6, tierAnterior: 5, quantidadeBrutoAtual: 4 },
  { tier: 7, tierAnterior: 6, quantidadeBrutoAtual: 5 },
  { tier: 8, tierAnterior: 7, quantidadeBrutoAtual: 5 },
];

describe('buscarReceitaDeRefino', () => {
  it.each(CASOS_POR_TIER)(
    'retorna a receita correta para T$tier',
    ({ tier, tierAnterior, quantidadeBrutoAtual }) => {
      const receita = buscarReceitaDeRefino(tier);

      expect(receita).toEqual({
        tier,
        tierAnterior,
        quantidadeRefinadoAnterior: 1,
        quantidadeBrutoAtual,
      });
    },
  );
});

describe('calcularMateriaisNecessarios', () => {
  it.each(CASOS_POR_TIER)(
    'calcula os insumos corretos para T$tier',
    ({ tier, tierAnterior, quantidadeBrutoAtual }) => {
      const receita = buscarReceitaDeRefino(tier);
      const materiais = calcularMateriaisNecessarios(receita, 10);

      expect(materiais.refinadoAnterior.tier).toBe(tierAnterior);
      expect(materiais.refinadoAnterior.quantidade).toBe(10);
      expect(materiais.brutoAtual.tier).toBe(tier);
      expect(materiais.brutoAtual.quantidade).toBe(quantidadeBrutoAtual * 10);
    },
  );
});

describe('calcularResultadoRefino', () => {
  it.each(CASOS_POR_TIER)(
    'calcula custo e lucro corretamente para T$tier',
    ({ tier, quantidadeBrutoAtual }) => {
      const quantidade = 10;
      const custoBrutoEsperado =
        (quantidade * PRECO_REFINADO_ANTERIOR)
        + (quantidade * quantidadeBrutoAtual * PRECO_BRUTO_ATUAL);
      const valorRetornadoEsperado = custoBrutoEsperado * TAXA_RETORNO;
      const custoLiquidoEsperado = custoBrutoEsperado - valorRetornadoEsperado;
      const receitaBrutaEsperada = quantidade * PRECO_VENDA_REFINADO;
      const receitaLiquidaEsperada = receitaBrutaEsperada * (1 - TAXA_MERCADO);
      const lucroEsperado = receitaLiquidaEsperada - custoLiquidoEsperado;
      const margemEsperada = (lucroEsperado / receitaLiquidaEsperada) * 100;
      const precoEquilibrioEsperado = custoLiquidoEsperado / (quantidade * (1 - TAXA_MERCADO));

      const resultado = calcularResultadoRefino({
        tier,
        quantidade,
        precoRefinadoAnterior: PRECO_REFINADO_ANTERIOR,
        precoBrutoAtual: PRECO_BRUTO_ATUAL,
        precoVendaRefinado: PRECO_VENDA_REFINADO,
        taxaRetorno: TAXA_RETORNO,
        taxaMercado: TAXA_MERCADO,
      });

      expect(resultado.custoBruto).toBeCloseTo(custoBrutoEsperado);
      expect(resultado.valorRetornado).toBeCloseTo(valorRetornadoEsperado);
      expect(resultado.custoLiquido).toBeCloseTo(custoLiquidoEsperado);
      expect(resultado.receitaBruta).toBeCloseTo(receitaBrutaEsperada);
      expect(resultado.receitaLiquida).toBeCloseTo(receitaLiquidaEsperada);
      expect(resultado.lucro).toBeCloseTo(lucroEsperado);
      expect(resultado.margemPercentual).toBeCloseTo(margemEsperada);
      expect(resultado.precoEquilibrio).toBeCloseTo(precoEquilibrioEsperado);
    },
  );
});

describe('funcoes puras auxiliares', () => {
  it('calcula custo bruto sem depender de estado externo', () => {
    const receita = buscarReceitaDeRefino(5);
    const materiais = calcularMateriaisNecessarios(receita, 10);

    expect(calcularCustoBruto(materiais, 100, 50)).toBe(2500);
  });

  it('aplica retorno diretamente sobre o custo bruto', () => {
    expect(calcularValorRetornado(2500, 0.367)).toBeCloseTo(917.5);
  });

  it('calcula custo liquido a partir do bruto menos retorno', () => {
    expect(calcularCustoLiquido(2500, 917.5)).toBeCloseTo(1582.5);
  });

  it('calcula receita liquida usando apenas preco de venda e taxa de mercado', () => {
    const receita = calcularReceitaLiquida(10, 300, 0.03);

    expect(receita.receitaBruta).toBe(3000);
    expect(receita.receitaLiquida).toBeCloseTo(2910);
  });

  it('calcula margem percentual em cima da receita liquida', () => {
    expect(calcularMargemPercentual(1327.5, 2910)).toBeCloseTo(45.6185, 3);
  });

  it('calcula o preco de equilibrio sem inventar regra extra', () => {
    expect(calcularPrecoEquilibrio(1582.5, 10, 0.03)).toBeCloseTo(163.1443, 3);
  });
});
