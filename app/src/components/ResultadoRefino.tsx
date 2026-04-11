import type { ChainRefiningResult, TierCostBreakdown } from '../core/types';

interface Props {
  resultado: ChainRefiningResult;
}

function prata(valor: number): string {
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

function sinal(valor: number): string {
  return valor >= 0 ? '+' : '';
}

interface LinhaProps {
  rotulo: string;
  valor: string;
  destaque?: boolean;
  negativo?: boolean;
  dica?: string;
}

function Linha({ rotulo, valor, destaque, negativo, dica }: LinhaProps) {
  const classe = [
    'resultado__linha',
    destaque ? 'resultado__linha--destaque' : '',
    negativo ? 'resultado__linha--negativo' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classe}>
      <span className="resultado__rotulo">
        {rotulo}
        {dica && <span className="resultado__dica"> ({dica})</span>}
      </span>
      <span className="resultado__valor">{valor}</span>
    </div>
  );
}

function Etapa({ etapa }: { etapa: TierCostBreakdown }) {
  return (
    <article className="resultado__etapa">
      <header className="resultado__etapa-topo">
        <strong>T{etapa.tier}</strong>
        <span>{prata(etapa.totalTierCost)} prata</span>
      </header>

      <div className="resultado__etapa-linha">
        <span>Bruto liquido usado</span>
        <span>
          {prata(etapa.netRawUsed)} x {prata(etapa.rawUnitPrice)} = {prata(etapa.rawCost)}
        </span>
      </div>

      <div className="resultado__etapa-linha">
        <span>Retorno da cidade</span>
        <span>{prata(etapa.rawReturned)}</span>
      </div>

      <div className="resultado__etapa-linha">
        <span>Refinado intermediario</span>
        <span>
          {etapa.previousRefinedTier === null
            ? 'nao se aplica'
            : `T${etapa.previousRefinedTier} x ${prata(etapa.previousRefinedUnitPrice)} = ${prata(etapa.previousRefinedCost)}`}
        </span>
      </div>
    </article>
  );
}

export function ResultadoRefino({ resultado }: Props) {
  const lucroPositivo = resultado.profit >= 0;

  return (
    <div className="resultado">
      <h2 className="resultado__titulo">
        T{resultado.targetTier} final · {resultado.quantity} unidades
        <span className={`resultado__badge resultado__badge--${lucroPositivo ? 'positivo' : 'negativo'}`}>
          {lucroPositivo ? 'Lucro' : 'Prejuizo'}
        </span>
      </h2>

      <section className="resultado__secao">
        <div className="resultado__secao-titulo">Cadeia por etapa</div>
        <div className="resultado__etapas">
          {resultado.breakdown.map((etapa) => (
            <Etapa key={etapa.tier} etapa={etapa} />
          ))}
        </div>
      </section>

      <section className="resultado__secao">
        <div className="resultado__secao-titulo">Resumo de custos</div>
        <Linha rotulo="Custo total dos brutos" valor={`${prata(resultado.totalRawCost)} prata`} negativo />
        <Linha
          rotulo="Custo dos refinados intermediarios"
          valor={`${prata(resultado.totalIntermediateRefinedCost)} prata`}
          negativo
        />
        <Linha rotulo="Custo total da cadeia" valor={`${prata(resultado.totalCost)} prata`} negativo />
      </section>

      <section className="resultado__secao">
        <div className="resultado__secao-titulo">Venda final</div>
        <Linha rotulo="Receita bruta" valor={`${prata(resultado.grossRevenue)} prata`} />
        <Linha rotulo="Receita liquida" valor={`${prata(resultado.netRevenue)} prata`} dica="apos a taxa do mercado" />
      </section>

      <section className="resultado__secao">
        <div className="resultado__secao-titulo">Balanco final</div>
        <Linha
          rotulo="Lucro total"
          valor={`${sinal(resultado.profit)}${prata(resultado.profit)} prata`}
          destaque
          negativo={!lucroPositivo}
        />
        <Linha
          rotulo="Lucro por unidade"
          valor={`${sinal(resultado.profitPerRefined)}${prata(resultado.profitPerRefined)} prata`}
          negativo={!lucroPositivo}
        />
        <Linha rotulo="Margem" valor={`${resultado.profitMargin.toFixed(1)}%`} negativo={!lucroPositivo} />
        <Linha rotulo="Preco de equilibrio" valor={`${prata(resultado.breakEvenPrice)} prata`} />
      </section>
    </div>
  );
}
