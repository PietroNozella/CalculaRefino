import { useState } from 'react';
import { FormularioRefino } from './components/FormularioRefino';
import { ResultadoRefino } from './components/ResultadoRefino';
import { calculateChainRefiningProfit } from './core/calculator';
import type { ChainRefiningInput, ChainRefiningResult } from './core/types';
import './index.css';

export default function App() {
  const [resultado, setResultado] = useState<ChainRefiningResult | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  function handleCalcular(input: ChainRefiningInput) {
    try {
      setErro(null);
      const proximoResultado = calculateChainRefiningProfit(input);
      setResultado(proximoResultado);
    } catch (error) {
      setErro((error as Error).message);
      setResultado(null);
    }
  }

  return (
    <>
      <header className="cabecalho">
        <span className="cabecalho__brasao">A</span>
        <h1 className="cabecalho__titulo">Calculadora de Refino</h1>
        <p className="cabecalho__subtitulo">
          Cadeia completa de Albion Online com brutos, refinados intermediarios e venda final.
        </p>
      </header>

      <main className="conteudo">
        <FormularioRefino onCalcular={handleCalcular} erroValidacao={erro} />

        {resultado ? (
          <ResultadoRefino resultado={resultado} />
        ) : (
          <div className="resultado-vazio">
            <span className="resultado-vazio__icone">+</span>
            <p className="resultado-vazio__texto">
              Preencha os brutos por tier, os refinados intermediarios e o preco final de venda.
              <br />
              O resultado vai mostrar exatamente de onde veio cada parcela do custo.
            </p>
          </div>
        )}
      </main>

      <footer className="rodape">
        Quanto mais fiel a cadeia, mais confiavel o lucro final.
      </footer>
    </>
  );
}
