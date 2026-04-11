import type { Tier } from './types';

/** Todos os tiers de recurso válidos no jogo. */
export const VALID_TIERS: Tier[] = [2, 3, 4, 5, 6, 7, 8];

/**
 * Taxa de retorno padrão de todas as cidades ao refinar com o buff ativo.
 * 36.7% dos brutos consumidos são devolvidos ao jogador.
 * Fonte: confirmado pelo usuário — válido para todas as cidades.
 */
export const DEFAULT_CITY_RETURN_RATE = 0.367;

/**
 * Quantidade de recursos BRUTOS necessários para produzir 1 REFINADO do mesmo tier.
 * Regra do jogo:
 *   T2–T4 → 2 brutos por refinado
 *   T5    → 3 brutos por refinado
 *   T6    → 4 brutos por refinado
 *   T7–T8 → 5 brutos por refinado
 * Fonte: wiki oficial do Albion Online.
 */
export const RAW_PER_REFINED: Record<Tier, number> = {
  2: 2,
  3: 2,
  4: 2,
  5: 3,
  6: 4,
  7: 5,
  8: 5,
};

// RAW_RESOURCES_PER_REFINED mantido como alias para não quebrar código existente
export const RAW_RESOURCES_PER_REFINED = RAW_PER_REFINED;
