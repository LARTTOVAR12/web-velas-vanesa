import { useState, useMemo } from 'react';
import AccessibleModal from './AccessibleModal';
import { CloseIcon, RefreshIcon } from './StoreIcons';
import { getResponsiveCloudinaryUrl } from '../cloudinary';
import { formatCOP, getProductPriceBounds } from '../utils/storeHelpers';
import { normalizeSearchText, productMatchesAromaFamily } from '../utils/aromaFamilies';

const QUIZ_STEPS = [
  {
    id: 'space',
    title: '¿Para qué espacio u ocasión la buscas?',
    subtitle: 'Elige la opción que mejor describa tu momento',
    options: [
      { id: 'relax', label: 'Habitación y descanso', desc: 'Aromas suaves para dormir y desconectar', keywords: ['lavanda', 'manzanilla', 'eucalipto', 'suave', 'descanso', 'spa', 'relaj'] },
      { id: 'living', label: 'Sala y visitas', desc: 'Aromas cálidos y acogedores que llenan el espacio', keywords: ['vainilla', 'canela', 'madera', 'ambar', 'cafe', 'hogar', 'calid'] },
      { id: 'gift', label: 'Para regalar', desc: 'Detalles especiales listos para sorprender', keywords: ['regalo', 'kit', 'rosa', 'fruto', 'dulce', 'navidad', 'especial'] },
      { id: 'focus', label: 'Estudio u oficina', desc: 'Notas frescas y limpias para concentrarse', keywords: ['citric', 'limon', 'naranja', 'menta', 'fresc', 'te verde', 'eucalipto'] }
    ]
  },
  {
    id: 'mood',
    title: '¿Qué sensación quieres transmitir?',
    subtitle: 'Esto nos ayuda a afinar las notas aromáticas',
    options: [
      { id: 'cozy', label: 'Calidez y abrazo', desc: 'Dulce, especiado o amaderado', families: ['dulce', 'amaderado'] },
      { id: 'fresh', label: 'Frescura y limpieza', desc: 'Cítrico, herbal o botánico', families: ['fresco', 'relajante'] },
      { id: 'floral', label: 'Romance y delicadeza', desc: 'Floral y delicado', families: ['floral'] },
      { id: 'surprise', label: 'Sorpréndeme', desc: 'Lo más versátil de nuestra colección', families: [] }
    ]
  },
  {
    id: 'family',
    title: '¿Qué familia de aromas te atrae más?',
    subtitle: 'Último paso para recomendar tus velas',
    options: [
      { id: 'dulce', label: 'Dulces y vainilla', desc: 'Vainilla, caramelo, coco, café' },
      { id: 'floral', label: 'Florales', desc: 'Rosas, lavanda, jazmín, peonía' },
      { id: 'fresco', label: 'Cítricos y frescos', desc: 'Naranja, limón, menta, eucalipto' },
      { id: 'amaderado', label: 'Maderas y especias', desc: 'Canela, pino, sándalo, ámbar' },
      { id: 'relajante', label: 'Relajantes y spa', desc: 'Lavanda, manzanilla, té blanco' }
    ]
  }
];

export default function CandleQuizModal({
  isOpen,
  onClose,
  products = [],
  onSelectProduct,
  onQuickAdd
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState({ space: '', mood: '', family: '' });
  const [showResults, setShowResults] = useState(false);

  const resetQuiz = () => {
    setStepIndex(0);
    setAnswers({ space: '', mood: '', family: '' });
    setShowResults(false);
  };

  const handleClose = () => {
    resetQuiz();
    onClose?.();
  };

  const handlePickOption = (stepId, optionId) => {
    const nextAnswers = { ...answers, [stepId]: optionId };
    setAnswers(nextAnswers);
    if (stepIndex < QUIZ_STEPS.length - 1) {
      setStepIndex(stepIndex + 1);
    } else {
      setShowResults(true);
    }
  };

  const recommendations = useMemo(() => {
    const available = products.filter((p) => {
      if (!p) return false;
      const stockNum = Number(p.stock);
      return Number.isNaN(stockNum) || stockNum > 0;
    });
    const pool = available.length > 0 ? available : products;

    const spaceOpt = QUIZ_STEPS[0].options.find((o) => o.id === answers.space);
    const moodOpt = QUIZ_STEPS[1].options.find((o) => o.id === answers.mood);

    const scored = pool.map((p) => {
      let score = 55;
      const haystack = normalizeSearchText(
        `${p.nombre || ''} ${p.descripcion || ''} ${p.categoria || ''} ${p.aroma || ''} ${Array.isArray(p.aromas) ? p.aromas.join(' ') : ''}`
      );

      if (answers.family && productMatchesAromaFamily(p, answers.family)) {
        score += 28;
      }
      if (moodOpt?.families?.length) {
        if (moodOpt.families.some((fam) => productMatchesAromaFamily(p, fam))) {
          score += 12;
        }
      } else if (answers.mood === 'surprise') {
        score += 8;
      }
      if (spaceOpt?.keywords?.length) {
        const hits = spaceOpt.keywords.filter((kw) => haystack.includes(kw)).length;
        score += Math.min(12, hits * 4);
      }
      if (p.promocion || p.discount) {
        score += 3;
      }

      return { product: p, matchPct: Math.min(99, score) };
    });

    scored.sort((a, b) => b.matchPct - a.matchPct);
    return scored.slice(0, 3);
  }, [products, answers]);

  if (!isOpen) return null;

  const currentStep = QUIZ_STEPS[stepIndex];
  const progressPct = showResults ? 100 : Math.round(((stepIndex + 1) / QUIZ_STEPS.length) * 100);

  return (
    <AccessibleModal
      isOpen={isOpen}
      onClose={handleClose}
      labelledBy="candle-quiz-title"
      overlayStyle={{ zIndex: 2200 }}
      contentStyle={{ maxWidth: '620px', width: '94%', padding: '24px', borderRadius: '16px', backgroundColor: 'var(--store-card)', border: '1px solid var(--store-hairline)' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', marginBottom: '16px' }}>
        <div>
          <span className="section-kicker" style={{ marginBottom: '4px' }}>
            <span className="wax-dot" aria-hidden="true" />
            Guía de aromas
          </span>
          <h2 id="candle-quiz-title" style={{ margin: 0, fontFamily: 'Playfair Display, Georgia, serif', fontSize: '24px', fontWeight: 400, color: 'var(--store-text)' }}>
            {showResults ? 'Velas recomendadas para ti' : currentStep.title}
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'var(--store-text-secondary)' }}>
            {showResults
              ? 'Seleccionamos estas opciones de nuestro catálogo según tus respuestas'
              : currentStep.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Cerrar guía de aromas"
          className="icon-btn"
        >
          <CloseIcon size={18} />
        </button>
      </div>

      {/* Barra de progreso */}
      <div style={{ height: '4px', backgroundColor: 'var(--store-hairline)', borderRadius: '4px', overflow: 'hidden', marginBottom: '20px' }}>
        <div style={{
          height: '100%',
          width: `${progressPct}%`,
          backgroundColor: 'var(--primary-color)',
          transition: 'width 260ms var(--ease-out)'
        }} />
      </div>

      {!showResults ? (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
            {currentStep.options.map((opt) => {
              const isSelected = answers[currentStep.id] === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handlePickOption(currentStep.id, opt.id)}
                  className={`quiz-option-btn ${isSelected ? 'selected' : ''}`}
                  style={{
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: '4px',
                    padding: '14px 16px',
                    borderRadius: '12px',
                    border: `1px solid ${isSelected ? 'var(--primary-color)' : 'var(--store-hairline)'}`,
                    backgroundColor: isSelected ? 'var(--store-raised)' : 'var(--store-bg)',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 500, fontSize: '14px', color: 'var(--store-text)' }}>
                    {isSelected && <span className="wax-dot" aria-hidden="true" />}
                    <span>{opt.label}</span>
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--store-text-secondary)', lineHeight: 1.4 }}>{opt.desc}</div>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
            <span className="tabular-nums" style={{ fontSize: '13px', color: 'var(--store-text-muted)' }}>
              Paso {stepIndex + 1} de {QUIZ_STEPS.length}
            </span>
            {stepIndex > 0 && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setStepIndex(stepIndex - 1)}
                style={{ minHeight: '36px', padding: '0 14px', fontSize: '13px' }}
              >
                Anterior
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          {recommendations.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--store-text-muted)', padding: '24px 0', fontSize: '14px' }}>
              No encontramos productos disponibles en este momento.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {recommendations.map(({ product, matchPct }) => {
                const img = product.image || product.imageUrl || '/logo.jpg';
                const { minPrice } = getProductPriceBounds(product);
                return (
                  <div
                    key={product.id}
                    className="quiz-result-card"
                    style={{
                      padding: '12px',
                      borderRadius: '12px',
                      border: '1px solid var(--store-hairline)',
                      backgroundColor: 'var(--store-bg)'
                    }}
                  >
                    <img
                      src={img.startsWith('/') ? img : getResponsiveCloudinaryUrl(img, 240)}
                      alt={product.nombre}
                      style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: '8px', flexShrink: 0 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 500, fontSize: '15px', color: 'var(--store-text)' }}>
                          {product.nombre}
                        </span>
                        <span className="tabular-nums" style={{
                          fontSize: '12px',
                          fontWeight: 500,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          backgroundColor: 'var(--store-raised)',
                          color: 'var(--primary-color)'
                        }}>
                          {matchPct}% afinidad
                        </span>
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--store-text-secondary)', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {product.descripcion || product.categoria || 'Vela artesanal de cera de soja'}
                      </div>
                      <div className="tabular-nums" style={{ fontWeight: 500, color: 'var(--store-text)', marginTop: '4px', fontSize: '14px' }}>
                        ${formatCOP(minPrice)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => {
                          onQuickAdd?.(product);
                          handleClose();
                        }}
                        style={{ minHeight: '34px', padding: '0 12px', fontSize: '13px' }}
                      >
                        Añadir
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          handleClose();
                          onSelectProduct?.(product);
                        }}
                        style={{ minHeight: '32px', padding: '0 12px', fontSize: '12px' }}
                      >
                        Ver detalle
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={resetQuiz}
              style={{ minHeight: '36px', padding: '0 14px', fontSize: '13px' }}
            >
              <RefreshIcon size={14} />
              Repetir guía
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={handleClose}
              style={{ minHeight: '36px', padding: '0 16px', fontSize: '13px' }}
            >
              Seguir explorando
            </button>
          </div>
        </>
      )}
    </AccessibleModal>
  );
}
