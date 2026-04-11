import type { ReceitaDeRefino, TierRefinavel } from './types';

export const TAXA_RETORNO_PADRAO = 0.367;

export const TIERS_REFINAVEIS: TierRefinavel[] = [3, 4, 5, 6, 7, 8];

export const RECEITAS_DE_REFINO: Record<TierRefinavel, ReceitaDeRefino> = {
  // T3: 1 refinado T2 + 2 brutos T3 -> 1 refinado T3
  3: {
    tier: 3,
    tierAnterior: 2,
    quantidadeRefinadoAnterior: 1,
    quantidadeBrutoAtual: 2,
  },

  // T4: 1 refinado T3 + 2 brutos T4 -> 1 refinado T4
  4: {
    tier: 4,
    tierAnterior: 3,
    quantidadeRefinadoAnterior: 1,
    quantidadeBrutoAtual: 2,
  },

  // T5: 1 refinado T4 + 3 brutos T5 -> 1 refinado T5
  5: {
    tier: 5,
    tierAnterior: 4,
    quantidadeRefinadoAnterior: 1,
    quantidadeBrutoAtual: 3,
  },

  // T6: 1 refinado T5 + 4 brutos T6 -> 1 refinado T6
  6: {
    tier: 6,
    tierAnterior: 5,
    quantidadeRefinadoAnterior: 1,
    quantidadeBrutoAtual: 4,
  },

  // T7: 1 refinado T6 + 5 brutos T7 -> 1 refinado T7
  7: {
    tier: 7,
    tierAnterior: 6,
    quantidadeRefinadoAnterior: 1,
    quantidadeBrutoAtual: 5,
  },

  // T8: 1 refinado T7 + 5 brutos T8 -> 1 refinado T8
  8: {
    tier: 8,
    tierAnterior: 7,
    quantidadeRefinadoAnterior: 1,
    quantidadeBrutoAtual: 5,
  },
};
