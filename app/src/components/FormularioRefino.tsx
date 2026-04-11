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
      <h2 className="formulario__titulo">Pergaminho de cadeia</h2>

      <div className="formulario__grupo">
        <label htmlFor="targetTier">Tier final</label>
        <select id="targetTier" name="targetTier" value={form.targetTier} onChange={handleCampoPadrao}>
          {TIERS.map((tier) => (
            <option key={tier} value={tier}>
              T{tier}
            </option>
          ))}
        </select>
      </div>

      <div className="formulario__grupo">
        <label htmlFor="quantity">Quantidade final</label>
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
      </div>

      <div className="ornamento">Brutos por tier</div>
      <p className="formulario__texto-apoio">
        Informe o preco de compra de cada bruto usado na cadeia, de T2 ate o tier final.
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
          </div>
        ))}
      </div>

      <div className="ornamento">Refinados intermediarios</div>
      <p className="formulario__texto-apoio">
        Estes valores entram como insumo das etapas seguintes. Para calcular T4, por exemplo, voce informa T2 refinado e T3 refinado.
      </p>

      {intermediateTiers.length > 0 ? (
        <div className="formulario__lista-tiers">
          {intermediateTiers.map((tier) => (
            <div className="formulario__grupo" key={`refined-${tier}`}>
              <label htmlFor={`refined-${tier}`}>
                Refinado T{tier}
              </label>
              <input
                id={`refined-${tier}`}
                type="number"
                min="1"
                value={form.intermediateRefinedPrices[tier] ?? ''}
                onChange={(event) => handleIntermediatePriceChange(tier, event.target.value)}
                placeholder={`insumo refinado T${tier}`}
              />
              <span className="formulario__dica">usado como insumo do T{tier + 1}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="formulario__texto-apoio formulario__texto-apoio--muted">
          T2 nao exige refinado anterior.
        </p>
      )}

      <div className="ornamento">Venda final e taxas</div>

      <div className="formulario__grupo">
        <label htmlFor="finalRefinedPrice">Preco de venda do refinado final</label>
        <input
          id="finalRefinedPrice"
          name="finalRefinedPrice"
          type="number"
          min="1"
          value={form.finalRefinedPrice}
          onChange={handleCampoPadrao}
          placeholder={`venda do refinado T${targetTier}`}
        />
      </div>

      <div className="formulario__linha">
        <div className="formulario__grupo">
          <label htmlFor="cityReturnRate">Retorno da cidade</label>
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
          <span className="formulario__dica">% devolvido em cada etapa</span>
        </div>

        <div className="formulario__grupo">
          <label htmlFor="marketTaxRate">Taxa do mercado</label>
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
          <span className="formulario__dica">% descontado na venda final</span>
        </div>
      </div>

      {erroValidacao && (
        <div className="formulario__erro" role="alert">
          {erroValidacao}
        </div>
      )}

      <button className="formulario__botao" type="submit">
        Calcular cadeia de refino
      </button>
    </form>
  );
}
