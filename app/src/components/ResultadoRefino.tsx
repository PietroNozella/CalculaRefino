import type { ChainRefiningResult } from '../core/types';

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
}

function Linha({ rotulo, valor, destaque, negativo }: LinhaProps) {
  const classe = [
    'resultado__linha',
    destaque ? 'resultado__linha--destaque' : '',
    negativo ? 'resultado__linha--negativo' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classe}>
      <span className="resultado__rotulo">{rotulo}</span>
      <span className="resultado__valor">{valor}</span>
    </div>
  );
}

export function ResultadoRefino({ resultado }: Props) {
  const lucroPositivo = resultado.profit >= 0;

  return (
    <div className="resultado">
      <h2 className="resultado__titulo">
        3. Resultado
        <span className={`resultado__badge resultado__badge--${lucroPositivo ? 'positivo' : 'negativo'}`}>
          {lucroPositivo ? 'Lucro' : 'Prejuizo'}
        </span>
      </h2>

      <section className="resultado__secao">
        <div className="resultado__secao-titulo">Resumo</div>
        <Linha rotulo="Custo bruto" valor={`${prata(resultado.grossMaterialCost)} prata`} negativo />
        <Linha rotulo="Valor retornado" valor={`${prata(resultado.returnedResourceValue)} prata`} />
        <Linha rotulo="Custo real" valor={`${prata(resultado.totalCost)} prata`} negativo />
        <Linha rotulo="Receita liquida" valor={`${prata(resultado.netRevenue)} prata`} />
        <Linha
          rotulo="Lucro"
          valor={`${sinal(resultado.profit)}${prata(resultado.profit)} prata`}
          destaque
          negativo={!lucroPositivo}
        />
        <Linha rotulo="Margem" valor={`${resultado.profitMargin.toFixed(1)}%`} negativo={!lucroPositivo} />
      </section>
    </div>
  );
}
