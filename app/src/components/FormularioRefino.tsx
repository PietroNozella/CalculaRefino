import { useMemo, useState } from 'react';
import type { ChainRefiningInput, Tier } from '../core/types';

interface Props {
  onCalcular: (input: ChainRefiningInput) => void;
  erroValidacao: string | null;
}

interface FormState {
  targetTier: string;
  quantity: string;
  cityReturnRate: string;
  marketTaxRate: string;
  finalRefinedPrice: string;
  rawPrices: Partial<Record<Tier, string>>;
  intermediateRefinedPrices: Partial<Record<Tier, string>>;
}

const TIERS: Tier[] = [2, 3, 4, 5, 6, 7, 8];

const VALORES_INICIAIS: FormState = {
  targetTier: '4',
  quantity: '100',
  cityReturnRate: '36.7',
  marketTaxRate: '1.5',
  finalRefinedPrice: '',
  rawPrices: {
    2: '',
    3: '',
    4: '',
    5: '',
    6: '',
    7: '',
    8: '',
  },
  intermediateRefinedPrices: {
    2: '',
    3: '',
    4: '',
    5: '',
    6: '',
    7: '',
    8: '',
  },
};

export function FormularioRefino({ onCalcular, erroValidacao }: Props) {
  const [form, setForm] = useState<FormState>(VALORES_INICIAIS);

  const targetTier = Number(form.targetTier) as Tier;

  const rawTiers = useMemo(
    () => TIERS.filter((tier) => tier <= targetTier),
    [targetTier],
  );

  const intermediateTiers = useMemo(
    () => TIERS.filter((tier) => tier >= 2 && tier < targetTier),
    [targetTier],
  );

  function handleCampoPadrao(
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleRawPriceChange(tier: Tier, value: string) {
    setForm((prev) => ({
      ...prev,
      rawPrices: {
        ...prev.rawPrices,
        [tier]: value,
      },
    }));
  }

  function handleIntermediatePriceChange(tier: Tier, value: string) {
    setForm((prev) => ({
      ...prev,
      intermediateRefinedPrices: {
        ...prev.intermediateRefinedPrices,
        [tier]: value,
      },
    }));
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const rawPrices = rawTiers.reduce<ChainRefiningInput['rawPrices']>((acc, tier) => {
      acc[tier] = Number(form.rawPrices[tier]);
      return acc;
    }, {});

    const intermediateRefinedPrices = intermediateTiers.reduce<ChainRefiningInput['intermediateRefinedPrices']>(
      (acc, tier) => {
        acc[tier] = Number(form.intermediateRefinedPrices[tier]);
        return acc;
      },
      {},
    );

    onCalcular({
      targetTier,
      quantity: Number(form.quantity),
      rawPrices,
      intermediateRefinedPrices,
      finalRefinedPrice: Number(form.finalRefinedPrice),
      cityReturnRate: Number(form.cityReturnRate) / 100,
      marketTaxRate: Number(form.marketTaxRate) / 100,
    });
  }

  return (
    <form className="formulario" onSubmit={handleSubmit}>
      <h2 className="formulario__titulo">Calculadora de refino</h2>

      <section className="formulario__secao">
        <h3 className="formulario__secao-titulo">1. Precos de mercado</h3>

        <div className="formulario__grupo">
          <label htmlFor="finalRefinedPrice">Preco refinado</label>
          <input
            id="finalRefinedPrice"
            name="finalRefinedPrice"
            type="number"
            min="1"
            value={form.finalRefinedPrice}
            onChange={handleCampoPadrao}
            placeholder={`venda do refinado T${targetTier}`}
          />
          <span className="formulario__descricao">Preco de venda por unidade.</span>
        </div>

        <div className="formulario__grupo">
          <label htmlFor="quantity">Quantidade</label>
          <input
            id="quantity"
            name="quantity"
            type="number"
            min="1"
            step="1"
            value={form.quantity}
            onChange={handleCampoPadrao}
            placeholder="ex: 100"
          />
          <span className="formulario__descricao">Quantidade final que voce quer produzir.</span>
        </div>

        <details className="formulario__bloco-expansivel" open>
          <summary>Preco recurso bruto</summary>
          <p className="formulario__texto-apoio">
            Informe os precos dos brutos usados na cadeia.
          </p>

          <div className="formulario__lista-tiers">
            {rawTiers.map((tier) => (
              <div className="formulario__grupo" key={`raw-${tier}`}>
                <label htmlFor={`raw-${tier}`}>Bruto T{tier}</label>
                <input
                  id={`raw-${tier}`}
                  type="number"
                  min="1"
                  value={form.rawPrices[tier] ?? ''}
                  onChange={(event) => handleRawPriceChange(tier, event.target.value)}
                  placeholder={`preco do bruto T${tier}`}
                />
                <span className="formulario__descricao">Preco unitario desse bruto.</span>
              </div>
            ))}
          </div>
        </details>

        <details className="formulario__bloco-expansivel">
          <summary>Preco recurso refinado</summary>
          {intermediateTiers.length > 0 ? (
            <>
              <p className="formulario__texto-apoio">
                Informe os refinados usados como insumo nas etapas seguintes.
              </p>

              <div className="formulario__lista-tiers">
                {intermediateTiers.map((tier) => (
                  <div className="formulario__grupo" key={`refined-${tier}`}>
                    <label htmlFor={`refined-${tier}`}>Refinado T{tier}</label>
                    <input
                      id={`refined-${tier}`}
                      type="number"
                      min="1"
                      value={form.intermediateRefinedPrices[tier] ?? ''}
                      onChange={(event) => handleIntermediatePriceChange(tier, event.target.value)}
                      placeholder={`insumo refinado T${tier}`}
                    />
                    <span className="formulario__descricao">Preco do insumo usado no T{tier + 1}.</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="formulario__texto-apoio formulario__texto-apoio--muted">
              T2 nao usa refinado anterior.
            </p>
          )}
        </details>
      </section>

      <section className="formulario__secao">
        <h3 className="formulario__secao-titulo">2. Configuracao de refino</h3>

        <div className="formulario__grupo">
          <label htmlFor="targetTier">Tier final</label>
          <select id="targetTier" name="targetTier" value={form.targetTier} onChange={handleCampoPadrao}>
            {TIERS.map((tier) => (
              <option key={tier} value={tier}>
                T{tier}
              </option>
            ))}
          </select>
          <span className="formulario__descricao">Tier do refinado final.</span>
        </div>

        <div className="formulario__grupo">
          <label htmlFor="cityReturnRate">Retorno</label>
          <input
            id="cityReturnRate"
            name="cityReturnRate"
            type="number"
            min="0"
            max="100"
            step="0.1"
            value={form.cityReturnRate}
            onChange={handleCampoPadrao}
            placeholder="36.7"
          />
          <span className="formulario__descricao">Percentual devolvido pela cidade.</span>
        </div>

        <div className="formulario__grupo">
          <label htmlFor="marketTaxRate">Taxa mercado</label>
          <input
            id="marketTaxRate"
            name="marketTaxRate"
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={form.marketTaxRate}
            onChange={handleCampoPadrao}
            placeholder="1.5"
          />
          <span className="formulario__descricao">Desconto aplicado na venda final.</span>
        </div>
      </section>

      {erroValidacao && (
        <div className="formulario__erro" role="alert">
          {erroValidacao}
        </div>
      )}

      <button className="formulario__botao" type="submit">
        Calcular lucro
      </button>
    </form>
  );
}
