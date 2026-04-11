export type Tier = 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type TierRefinavel = 3 | 4 | 5 | 6 | 7 | 8;

export interface ReceitaDeRefino {
  tier: TierRefinavel;
  tierAnterior: Tier;
  quantidadeRefinadoAnterior: 1;
  quantidadeBrutoAtual: number;
}

export interface MateriaisNecessarios {
  refinadoAnterior: {
    tier: Tier;
    quantidade: number;
  };
  brutoAtual: {
    tier: TierRefinavel;
    quantidade: number;
  };
}

export interface EntradaCalculoRefino {
  tier: TierRefinavel;
  quantidade: number;
  precoRefinadoAnterior: number;
  precoBrutoAtual: number;
  precoVendaRefinado: number;
  taxaRetorno: number;
  taxaMercado: number;
}

export interface ResultadoRefino {
  tier: TierRefinavel;
  quantidade: number;
  receita: ReceitaDeRefino;
  materiaisNecessarios: MateriaisNecessarios;
  custoBruto: number;
  valorRetornado: number;
  custoLiquido: number;
  receitaBruta: number;
  receitaLiquida: number;
  lucro: number;
  margemPercentual: number;
  precoEquilibrio: number;
}
