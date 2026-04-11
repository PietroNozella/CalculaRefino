import { TAXA_RETORNO_PADRAO } from './constants';
import { calcularResultadoRefino } from './calculator';

const resultado = calcularResultadoRefino({
  tier: 5,
  quantidade: 100,
  precoRefinadoAnterior: 240,
  precoBrutoAtual: 90,
  precoVendaRefinado: 420,
  taxaRetorno: TAXA_RETORNO_PADRAO,
  taxaMercado: 0.03,
});

console.log('=== Resultado do Refino ===');
console.log(`Tier:             T${resultado.tier}`);
console.log(`Quantidade:       ${resultado.quantidade}`);
console.log(`Custo bruto:      ${resultado.custoBruto.toFixed(2)} prata`);
console.log(`Valor retornado:  ${resultado.valorRetornado.toFixed(2)} prata`);
console.log(`Custo liquido:    ${resultado.custoLiquido.toFixed(2)} prata`);
console.log(`Receita liquida:  ${resultado.receitaLiquida.toFixed(2)} prata`);
console.log(`Lucro:            ${resultado.lucro.toFixed(2)} prata`);
console.log(`Margem:           ${resultado.margemPercentual.toFixed(2)}%`);
console.log(`Preco equilibrio: ${resultado.precoEquilibrio.toFixed(2)} prata`);
