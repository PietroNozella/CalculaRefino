import { readFileSync } from 'fs';
import { join } from 'path';
import { SessionConfig } from '../types';

// ---------------------------------------------------------------------------
// Tipos do JSON — refletem a estrutura do arquivo precos.json
// ---------------------------------------------------------------------------

interface PrecoCidade {
  compra?: number;
  venda?: number;
}

interface PrecosPorCidade {
  [cidade: string]: PrecoCidade;
}

interface PrecosPorTier {
  [tier: string]: PrecosPorCidade;
}

interface PrecosPorRecurso {
  [recurso: string]: PrecosPorTier;
}

interface SessaoJSON {
  id: string;
  label: string;
  targetTier: string;
  rawResource: string;
  refinedResource: string;
  buyCity: string;
  sellCity: string;
  quantity: number;
  sellPrice: number;
  rawPrices: Record<string, number>;
}

interface DadosJSON {
  config: {
    cityReturnRate: number;
    marketTaxRate: number;
    foodCosts: Record<string, number>;
  };
  precos: PrecosPorRecurso;
  vendas: PrecosPorRecurso;
  sessoes: SessaoJSON[];
}

// ---------------------------------------------------------------------------
// Leitura e parse do JSON
// ---------------------------------------------------------------------------

/**
 * Lê o arquivo precos.json e retorna os dados tipados.
 * Lança erro com mensagem clara se o arquivo não existir ou estiver malformado.
 */
export function carregarDados(): DadosJSON {
  const caminho = join(__dirname, 'precos.json');

  try {
    const conteudo = readFileSync(caminho, 'utf-8');
    return JSON.parse(conteudo) as DadosJSON;
  } catch (err) {
    throw new Error(`Erro ao carregar precos.json: ${(err as Error).message}`);
  }
}

/**
 * Retorna a configuração global da sessão a partir do JSON.
 * Esses são os únicos valores que alimentam o cálculo como parâmetros fixos.
 */
export function carregarConfig(): SessionConfig {
  const dados = carregarDados();

  return {
    cityReturnRate: dados.config.cityReturnRate,
    // marketTaxRate no JSON é um multiplicador (0.9985), mas o calculador usa a taxa (1 - 0.9985 = 0.0015)
    // convertemos aqui para manter a interface do calculador consistente
    marketTaxRate: 1 - dados.config.marketTaxRate,
    foodCostPerSlot: 0, // calculado separadamente por sessão conforme o tier
  };
}

/**
 * Retorna a lista de sessões salvas no JSON.
 */
export function carregarSessoes(): SessaoJSON[] {
  return carregarDados().sessoes;
}
