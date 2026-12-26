import { AROMA_FAMILIES, getProductAromaFamilies, normalizeSearchText } from '../utils/aromaFamilies';

const FAMILY_DEFAULT_INTENSITY = {
  amaderado: 4,
  dulce: 4,
  floral: 3,
  fresco: 3,
  relajante: 3
};

const INTENSITY_LABELS = {
  1: 'Muy suave',
  2: 'Suave',
  3: 'Media',
  4: 'Envolvente',
  5: 'Intensa'
};

function estimateBurnTime(product, selectedTamano) {
  const explicit = Number(product?.duracionHoras);
  if (Number.isFinite(explicit) && explicit > 0) {
    return `${Math.round(explicit)} h aprox.`;
  }

  const sizeText = normalizeSearchText(`${selectedTamano || ''} ${product?.nombre || ''}`);
  const ozMatch = sizeText.match(/(\d+(?:[.,]\d+)?)\s*oz/);
  if (ozMatch) {
    const oz = parseFloat(ozMatch[1].replace(',', '.'));
    if (oz > 0) {
      const low = Math.max(8, Math.round(oz * 4.5));
      const high = Math.round(oz * 5.5);
      return `${low}–${high} h`;
    }
  }
  const gMatch = sizeText.match(/(\d+(?:[.,]\d+)?)\s*(?:g|gr|gramos)\b/);
  if (gMatch) {
    const grams = parseFloat(gMatch[1].replace(',', '.'));
    if (grams >= 30) {
      const low = Math.max(8, Math.round((grams / 28.35) * 4.5));
      const high = Math.round((grams / 28.35) * 5.5);
      return `${low}–${high} h`;
    }
  }

  if (sizeText.includes('grande') || sizeText.includes('xl')) return '45–55 h';
  if (sizeText.includes('mediana') || sizeText.includes('estandar')) return '30–40 h';
  if (sizeText.includes('pequena') || sizeText.includes('mini') || sizeText.includes('recordatorio')) return '15–22 h';
  return '25–35 h';
}

function resolveIntensity(product, familyIds) {
  const explicit = Number(product?.intensidadAroma);
  if (Number.isFinite(explicit) && explicit >= 1 && explicit <= 5) {
    return Math.round(explicit);
  }
  for (const id of familyIds) {
    if (FAMILY_DEFAULT_INTENSITY[id]) return FAMILY_DEFAULT_INTENSITY[id];
  }
  return 3;
}

export default function CandleProfileCard({ product, selectedTamano, selectedAroma }) {
  if (!product) return null;

  const familyIds = getProductAromaFamilies(
    selectedAroma
      ? { ...product, aromas: [selectedAroma, ...(Array.isArray(product.aromas) ? product.aromas : [])] }
      : product
  );
  const families = familyIds
    .map((id) => AROMA_FAMILIES.find((f) => f.id === id))
    .filter(Boolean)
    .slice(0, 2);

  const burnTime = estimateBurnTime(product, selectedTamano);
  const intensity = resolveIntensity(product, familyIds);
  const intensityLabel = INTENSITY_LABELS[intensity] || 'Media';

  return (
    <div className="candle-profile-card" aria-label="Ficha olfativa y características de la vela">
      <div className="candle-profile-metrics">
        <div className="candle-profile-metric">
          <span className="candle-profile-label">Duración est.</span>
          <span className="candle-profile-value tabular-nums">{burnTime}</span>
        </div>

        <div className="candle-profile-metric">
          <span className="candle-profile-label">Intensidad</span>
          <div className="candle-intensity-row" title={`Intensidad ${intensity} de 5 (${intensityLabel})`}>
            <span className="candle-intensity-dots" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((lvl) => (
                <span
                  key={lvl}
                  className={`candle-intensity-dot ${lvl <= intensity ? 'active' : ''}`}
                />
              ))}
            </span>
            <span className="candle-intensity-text">{intensityLabel}</span>
          </div>
        </div>

        <div className="candle-profile-metric">
          <span className="candle-profile-label">Cera</span>
          <span className="candle-profile-value">100% Soja</span>
        </div>
      </div>

      {families.length > 0 && (
        <div className="candle-profile-families">
          <div className="candle-profile-tags">
            {families.map((fam) => (
              <span key={fam.id} className="candle-profile-tag">
                {fam.shortLabel}
              </span>
            ))}
          </div>
          <p className="candle-profile-hint">{families[0].hint}</p>
        </div>
      )}
    </div>
  );
}
