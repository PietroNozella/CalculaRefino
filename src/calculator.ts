import { RECEITAS_DE_REFINO, TIERS_REFINAVEIS } from './constants';
import type {
  EntradaCalculoRefino,
  MateriaisNecessarios,
  ReceitaDeRefino,
  ResultadoRefino,
  TierRefinavel,
} from './types';

function validarPercentual(nome: string, valor: number): void {
  if (!Number.isFinite(valor) || valor < 0 || valor > 1) {
    throw new Error(`${nome} invalida: use um valor entre 0 e 1.`);
  }
}

function validarPreco(nome: string, valor: number): void {
  if (!Number.isFinite(valor) || valor <= 0) {
    throw new Error(`${nome} invalido: use um valor maior que zero.`);
  }
}

export function validarEntradaCalculoRefino(input: EntradaCalculoRefino): void {
  if (!TIERS_REFINAVEIS.includes(input.tier)) {
    throw new Error(`Tier invalido: T${input.tier}. Use um valor entre T3 e T8.`);
  }

  if (!Number.isInteger(input.quantidade) || input.quantidade <= 0) {
    throw new Error(`Quantidade invalida: ${input.quantidade}. Use um inteiro maior que zero.`);
  }

  validarPreco('Preco do refinado anterior', input.precoRefinadoAnterior);
  validarPreco('Preco do bruto atual', input.precoBrutoAtual);
  validarPreco('Preco de venda do refinado', input.precoVendaRefinado);
  validarPercentual('Taxa de retorno', input.taxaRetorno);
  validarPercentual('Taxa de mercado', input.taxaMercado);
}

export function buscarReceitaDeRefino(tier: TierRefinavel): ReceitaDeRefino {
  const receita = RECEITAS_DE_REFINO[tier];

  if (!receita) {
    throw new Error(`Receita nao encontrada para T${tier}.`);
  }

  return receita;
}

export function calcularMateriaisNecessarios(
  receita: ReceitaDeRefino,
  quantidadeDesejada: number,
): MateriaisNecessarios {
  if (!Number.isInteger(quantidadeDesejada) || quantidadeDesejada <= 0) {
    throw new Error(
      `Quantidade desejada invalida: ${quantidadeDesejada}. Use um inteiro maior que zero.`,
    );
  }

  return {
    refinadoAnterior: {
      tier: receita.tierAnterior,
      quantidade: receita.quantidadeRefinadoAnterior * quantidadeDesejada,
    },
    brutoAtual: {
      tier: receita.tier,
      quantidade: receita.quantidadeBrutoAtual * quantidadeDesejada,
    },
  };
}

export function calcularCustoBruto(
  materiais: MateriaisNecessarios,
  precoRefinadoAnterior: number,
  precoBrutoAtual: number,
): number {
  validarPreco('Preco do refinado anterior', precoRefinadoAnterior);
  validarPreco('Preco do bruto atual', precoBrutoAtual);

  return (
    materiais.refinadoAnterior.quantidade * precoRefinadoAnterior
    + materiais.brutoAtual.quantidade * precoBrutoAtual
  );
}

export function calcularValorRetornado(custoBruto: number, taxaRetorno: number): number {
  validarPercentual('Taxa de retorno', taxaRetorno);

  return custoBruto * taxaRetorno;
}

export function calcularCustoLiquido(custoBruto: number, valorRetornado: number): number {
  return custoBruto - valorRetornado;
}

export function calcularReceitaLiquida(
  quantidade: number,
  precoVendaRefinado: number,
  taxaMercado: number,
): { receitaBruta: number; receitaLiquida: number } {
  validarPreco('Preco de venda do refinado', precoVendaRefinado);
  validarPercentual('Taxa de mercado', taxaMercado);

  const receitaBruta = quantidade * precoVendaRefinado;
  const receitaLiquida = receitaBruta * (1 - taxaMercado);

  return { receitaBruta, receitaLiquida };
}

export function calcularMargemPercentual(lucro: number, receitaLiquida: number): number {
  if (receitaLiquida === 0) {
    return 0;
  }

  return (lucro / receitaLiquida) * 100;
}

export function calcularPrecoEquilibrio(
  custoLiquido: number,
  quantidade: number,
  taxaMercado: number,
): number {
  validarPercentual('Taxa de mercado', taxaMercado);

  const fatorLiquido = 1 - taxaMercado;

  if (quantidade === 0 || fatorLiquido === 0) {
    return 0;
  }

  return custoLiquido / (quantidade * fatorLiquido);
}

export function calcularResultadoRefino(input: EntradaCalculoRefino): ResultadoRefino {
  validarEntradaCalculoRefino(input);

  const receita = buscarReceitaDeRefino(input.tier);
  const materiaisNecessarios = calcularMateriaisNecessarios(receita, input.quantidade);
  const custoBruto = calcularCustoBruto(
    materiaisNecessarios,
    input.precoRefinadoAnterior,
    input.precoBrutoAtual,
  );
  const valorRetornado = calcularValorRetornado(custoBruto, input.taxaRetorno);
  const custoLiquido = calcularCustoLiquido(custoBruto, valorRetornado);
  const { receitaBruta, receitaLiquida } = calcularReceitaLiquida(
    input.quantidade,
    input.precoVendaRefinado,
    input.taxaMercado,
  );
  const lucro = receitaLiquida - custoLiquido;
  const margemPercentual = calcularMargemPercentual(lucro, receitaLiquida);
  const precoEquilibrio = calcularPrecoEquilibrio(
    custoLiquido,
    input.quantidade,
    input.taxaMercado,
  );

  return {
    tier: input.tier,
    quantidade: input.quantidade,
    receita,
    materiaisNecessarios,
    custoBruto,
    valorRetornado,
    custoLiquido,
    receitaBruta,
    receitaLiquida,
    lucro,
    margemPercentual,
    precoEquilibrio,
  };
}
