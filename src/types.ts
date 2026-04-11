/** Tier do recurso, de T2 a T8 */
export type Tier = 2 | 3 | 4 | 5 | 6 | 7 | 8;

/** Tier com enchant: T4, T4.1, T4.2, T4.3 */
export type TierLabel =
  | 'T2' | 'T3' | 'T4' | 'T5' | 'T6' | 'T7' | 'T8'
  | 'T4.1' | 'T4.2' | 'T4.3'
  | 'T5.1' | 'T5.2' | 'T5.3'
  | 'T6.1' | 'T6.2' | 'T6.3'
  | 'T7.1' | 'T7.2' | 'T7.3'
  | 'T8.1' | 'T8.2' | 'T8.3';

/** Cidades do jogo onde há mercado */
export type City =
  | 'Thetford'
  | 'Lymhurst'
  | 'Bridgewatch'
  | 'Martlock'
  | 'Fort Sterling'
  | 'Caerleon'
  | 'Brecilien';

/** Tipo de recurso bruto (insumo) */
export type RawResource = 'fibra' | 'pelego' | 'minério' | 'madeira' | 'pedra';

/** Tipo de recurso refinado (produto) */
export type RefinedResource = 'tecido' | 'couro' | 'barra' | 'tábua' | 'bloco';

// ---------------------------------------------------------------------------
// Dados de entrada (inputs manuais — o que o usuário digita)
// ---------------------------------------------------------------------------

/** Preço de compra e venda de um recurso em uma cidade específica */
export interface CityPrice {
  city: City;
  buyPrice: number;   // preço de compra no mercado (o que você paga)
  sellPrice: number;  // preço de venda no mercado (o que você recebe)
}

/** Configuração global da sessão — valores que o usuário define uma vez */
export interface SessionConfig {
  cityReturnRate: number;   // retorno da cidade com buff, ex: 0.247 = 24.7%
  marketTaxRate: number;    // taxa de mercado como decimal, ex: 0.015 = 1.5% (VIP) ou 0.075 = 7.5% (FREE)
  foodCostPerSlot: number;  // custo de alimento por slot de refino (varia por tier do alimento)
}

/** Custo de alimento por tier de alimento usado no refino */
export interface FoodCost {
  foodTier: TierLabel;   // tier do alimento consumido
  costPerUnit: number;   // custo em prata por unidade de alimento
}

// ---------------------------------------------------------------------------
// Entidade central: uma sessão de refino configurada pelo usuário
// ---------------------------------------------------------------------------

/**
 * Representa uma linha da planilha: um recurso sendo refinado
 * com seus preços de compra e venda informados manualmente.
 */
export interface RefiningSession {
  id: string;                       // identificador único da sessão
  label: string;                    // nome livre, ex: "Fibra T4 → Tecido T4 Thetford"
  targetTier: TierLabel;            // tier do item sendo refinado
  rawResource: RawResource;         // tipo de insumo
  refinedResource: RefinedResource; // tipo de produto
  buyCity: City;                    // cidade onde compra o bruto
  sellCity: City;                   // cidade onde vende o refinado
  quantity: number;                 // quantidade de refinamentos desejada
  rawPrices: Record<TierLabel, number>; // preço de compra de cada tier de bruto necessário
  sellPrice: number;                // preço de venda do refinado
  config: SessionConfig;            // taxa e retorno aplicados a esta sessão
}

// ---------------------------------------------------------------------------
// Cenário: RefiningInput + contexto descritivo
// Um cenário é o que o usuário configura para comparar opções entre si.
// O calculador nunca vê isso — ele só recebe RefiningInput.
// ---------------------------------------------------------------------------

/**
 * Cenário de refino: um RefiningInput com metadados de contexto.
 * Permite comparar "Fibra T4 em Thetford" vs "Fibra T5 em Lymhurst"
 * sem alterar nada no calculador.
 */
export interface RefiningScenario {
  id: string;                  // identificador único, ex: 'fibra-t4-thetford'
  label: string;               // nome legível, ex: 'Fibra T4 → Tecido T4 (Thetford)'
  resource: RawResource;       // tipo de recurso sendo refinado
  buyCity: City;               // onde compra o bruto
  sellCity: City;              // onde vende o refinado
  input: RefiningInput;        // todos os parâmetros numéricos do cálculo
}

/**
 * Resultado de um cenário: combina o contexto com o resultado calculado.
 * É o que a UI precisa para montar uma tabela de comparação.
 */
export interface ScenarioResult {
  scenario: RefiningScenario;
  result: RefiningResult;
}

// ---------------------------------------------------------------------------
// Cadeia de refino (T2 → T4): cada tier contribui com brutos e custo próprio
// ---------------------------------------------------------------------------

/**
 * Preço de compra de cada tier de bruto usado na cadeia.
 * Para refinar T4: informa preço do T2, T3 e T4.
 * Para refinar T3: informa preço do T2 e T3 (T4 omitido).
 */
export type ChainRawPrices = Partial<Record<Tier, number>>;

/**
 * Preço de compra de cada tier de refinado usado como insumo da cadeia.
 * Para refinar T4: informa preço do T2 refinado e T3 refinado.
 * Para refinar T3: informa apenas o preço do T2 refinado.
 * T2 não precisa de refinado anterior, então nunca aparece aqui.
 */
export type ChainPreviousRefinedPrices = Partial<Record<Tier, number>>;

/**
 * Entrada para o cálculo de cadeia de refino (T2 → Talvo).
 * Diferente de RefiningInput, aqui cada tier de bruto tem seu próprio preço
 * e o custo do refinado anterior de cada etapa é informado diretamente.
 */
export interface ChainRefiningInput {
  targetTier: Tier;                               // tier do refinado que se quer produzir (ex: 4 para T4)
  quantity: number;                               // quantidade de refinados desejada
  rawPrices: ChainRawPrices;                      // preço de compra de cada tier de bruto (T2, T3, T4...)
  previousRefinedPrices: ChainPreviousRefinedPrices; // preço do refinado anterior por tier de destino
                                                  // ex: { 3: 80 } = T2 refinado custou 80 prata (insumo do T3)
                                                  //     { 3: 80, 4: 150 } = T3 refinado custou 150 (insumo do T4)
  refinedResourcePrice: number;                   // preço de venda do refinado final (em prata)
  cityReturnRate: number;                         // retorno da cidade, ex: 0.367 = 36.7%
  marketTaxRate: number;                          // taxa de mercado, ex: 0.03 = 3%
}

/**
 * Custo detalhado por tier na cadeia de refino.
 * Permite ver quanto cada tier contribuiu para o custo total,
 * separando o custo dos brutos do custo do refinado anterior.
 */
export interface TierCostBreakdown {
  tier: Tier;
  rawNeeded: number;             // brutos necessários deste tier (antes do retorno)
  rawReturned: number;           // brutos devolvidos pelo city buff
  netUsed: number;               // brutos efetivamente gastos (rawNeeded - rawReturned)
  unitPrice: number;             // preço por unidade do bruto deste tier
  rawCost: number;               // custo dos brutos: netUsed * unitPrice
  previousRefinedPrice: number;  // preço do refinado anterior (insumo); 0 para T2
  previousRefinedCost: number;   // custo do refinado anterior: quantity * previousRefinedPrice
  cost: number;                  // custo total deste tier: rawCost + previousRefinedCost
}

/**
 * Resultado completo do cálculo de cadeia de refino.
 * Inclui o breakdown por tier além dos totais.
 */
export interface ChainRefiningResult {
  targetTier: Tier;
  quantity: number;
  breakdown: TierCostBreakdown[];  // custo detalhado por cada tier da cadeia
  totalCost: number;               // soma dos custos de todos os tiers
  grossRevenue: number;            // receita antes da taxa
  netRevenue: number;              // receita após a taxa
  profit: number;                  // lucro final
  profitPerRefined: number;        // lucro por unidade refinada
  profitMargin: number;            // margem percentual sobre receita líquida
  breakEvenPrice: number;          // preço mínimo de venda para cobrir o custo
}

/** Parâmetros de entrada para calcular o lucro de uma sessão de refino */
export interface RefiningInput {
  tier: Tier;
  quantity: number;              // quantidade de refinamentos desejados
  rawResourcePrice: number;      // preço de compra do recurso bruto (por unidade, em prata)
  refinedResourcePrice: number;  // preço de venda do recurso refinado (por unidade, em prata)
  cityReturnRate: number;        // taxa de retorno da cidade, ex: 0.247 = 24.7%
  marketTaxRate: number;         // taxa do mercado sobre a venda, ex: 0.03 = 3%
}

/** Resultado detalhado do cálculo de refino */
export interface RefiningResult {
  tier: Tier;
  quantity: number;
  rawResourcesNeeded: number;    // total de brutos necessários antes do retorno
  rawResourcesReturned: number;  // brutos recuperados via city buff
  totalCost: number;             // custo líquido de compra dos brutos (em prata)
  grossRevenue: number;          // receita total antes da taxa de mercado (em prata)
  netRevenue: number;            // receita após a taxa de mercado (em prata)
  profit: number;                // lucro final: netRevenue - totalCost (em prata)
  profitPerRefined: number;      // lucro por unidade refinada (em prata)
  profitMargin: number;          // margem de lucro percentual sobre a receita líquida
  breakEvenPrice: number;        // preço mínimo de venda para cobrir o custo (em prata)
}
