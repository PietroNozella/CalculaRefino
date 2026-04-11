import { useState } from 'react';
import { FormularioRefino } from './components/FormularioRefino';
import { ResultadoRefino } from './components/ResultadoRefino';
import { calculateChainRefiningProfit } from './core/calculator';
import type { ChainRefiningInput, ChainRefiningResult } from './core/types';
import './index.css';
import './App.css';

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
          Veja rapido se o refino esta valendo a pena sem poluir a tela com detalhes tecnicos.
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
              Preencha os precos de mercado e a configuracao do refino.
              <br />
              O resultado mostra apenas o que importa para decidir o lucro.
            </p>
          </div>
        )}
      </main>

      <footer className="rodape">
        Preco certo de entrada, decisao melhor de venda.
      </footer>
    </>
  );
}
