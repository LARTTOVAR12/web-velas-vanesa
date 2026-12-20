import { useState, useMemo } from 'react';
import AccessibleModal from './AccessibleModal';
import { getResponsiveCloudinaryUrl } from '../cloudinary';
import { formatCOP, getProductPriceBounds } from '../utils/storeHelpers';
import { normalizeSearchText, productMatchesAromaFamily } from '../utils/aromaFamilies';

const QUIZ_STEPS = [
  {
    id: 'space',
    title: '¿Para qué espacio u ocasión la buscas?',
    subtitle: 'Elige la opción que mejor describa tu momento.',
    options: [
      { id: 'relax', icon: '🛁', label: 'Habitación / Descanso', desc: 'Aromas suaves para dormir y desconectar', keywords: ['lavanda', 'manzanilla', 'eucalipto', 'suave', 'descanso', 'spa', 'relaj'] },
      { id: 'living', icon: '🛋️', label: 'Sala / Recibir visitas', desc: 'Aromas cálidos y acogedores que llenan el espacio', keywords: ['vainilla', 'canela', 'madera', 'ambar', 'cafe', 'hogar', 'calid'] },
      { id: 'gift', icon: '🎁', label: 'Para regalar', desc: 'Detalles especiales que encantan a cualquiera', keywords: ['regalo', 'kit', 'rosa', 'fruto', 'dulce', 'navidad', 'especial'] },
      { id: 'focus', icon: '💻', label: 'Estudio / Oficina', desc: 'Notas frescas y limpias para concentrarse', keywords: ['citric', 'limon', 'naranja', 'menta', 'fresc', 'te verde', 'eucalipto'] }
    ]
  },
  {
    id: 'mood',
    title: '¿Qué sensación quieres transmitir?',
    subtitle: 'Esto nos ayuda a afinar las notas aromáticas.',
    options: [
      { id: 'cozy', icon: '🔥', label: 'Calidez y abrazo', desc: 'Dulce, especiado o amaderado', families: ['dulces', 'maderas'] },
      { id: 'fresh', icon: '🌿', label: 'Frescura y limpieza', desc: 'Cítrico, herbal o botánico', families: ['citricos', 'herbales'] },
      { id: 'floral', icon: '🌸', label: 'Romance y delicadeza', desc: 'Floral, elegante y femenino', families: ['florales', 'frutales'] },
      { id: 'surprise', icon: '✨', label: 'Sorpréndeme', desc: 'Lo más querido y versátil de la tienda', families: [] }
    ]
  },
  {
    id: 'family',
    title: '¿Qué familia de aromas te atrae más?',
    subtitle: 'Último paso para descubrir tu vela perfecta.',
    options: [
      { id: 'dulces', icon: '🍮', label: 'Dulces y Vainilla', desc: 'Vainilla, caramelo, coco, café' },
      { id: 'florales', icon: '💐', label: 'Florales', desc: 'Rosas, lavanda, jazmín, peonía' },
      { id: 'citricos', icon: '🍊', label: 'Cítricos y Frescos', desc: 'Naranja, limón, mandarina, bergamota' },
      { id: 'frutales', icon: '🍓', label: 'Frutales', desc: 'Frutos rojos, manzana, maracuyá, mango' },
      { id: 'maderas', icon: '🌲', label: 'Maderas y Especias', desc: 'Canela, pino, sándalo, ámbar' },
      { id: 'herbales', icon: '🍃', label: 'Herbales / Spa', desc: 'Eucalipto, menta, romero, té verde' }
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
      contentStyle={{ maxWidth: '640px', width: '94%', padding: '1.75rem', borderRadius: '18px' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1rem' }}>
        <div>
          <span style={{
            display: 'inline-block',
            fontSize: '0.74rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.8px',
            color: 'var(--primary-color)',
            backgroundColor: 'var(--sage-green)',
            padding: '0.2rem 0.65rem',
            borderRadius: '999px',
            marginBottom: '0.4rem'
          }}>
            🧠 Asistente de Aromas
          </span>
          <h2 id="candle-quiz-title" style={{ margin: 0, fontSize: '1.35rem', color: 'var(--brand-black)' }}>
            {showResults ? '✨ Tus velas recomendadas' : currentStep.title}
          </h2>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            {showResults
              ? 'Seleccionamos estas opciones de nuestro catálogo según tus preferencias.'
              : currentStep.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Cerrar asistente de aromas"
          style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#6b7280', lineHeight: 1 }}
        >
          ×
        </button>
      </div>

      {/* Barra de progreso */}
      <div style={{ height: '6px', backgroundColor: '#f3f4f6', borderRadius: '999px', overflow: 'hidden', marginBottom: '1.25rem' }}>
        <div style={{
          height: '100%',
          width: `${progressPct}%`,
          backgroundColor: 'var(--primary-color)',
          transition: 'width 0.3s ease'
        }} />
      </div>

      {!showResults ? (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
            {currentStep.options.map((opt) => {
              const isSelected = answers[currentStep.id] === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handlePickOption(currentStep.id, opt.id)}
                  className={`quiz-option-btn ${isSelected ? 'selected' : ''}`}
                >
                  <span style={{ fontSize: '1.5rem', lineHeight: 1 }} aria-hidden="true">{opt.icon}</span>
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--brand-black)' }}>{opt.label}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>{opt.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem' }}>
            <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>
              Paso {stepIndex + 1} de {QUIZ_STEPS.length}
            </span>
            {stepIndex > 0 && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setStepIndex(stepIndex - 1)}
                style={{ padding: '0.45rem 0.9rem', fontSize: '0.84rem' }}
              >
                ← Anterior
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          {recommendations.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#6b7280', padding: '1.5rem 0' }}>
              No encontramos productos disponibles en este momento.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {recommendations.map(({ product, matchPct }) => {
                const img = product.image || product.imageUrl || '/logo.jpg';
                const { minPrice } = getProductPriceBounds(product);
                return (
                  <div key={product.id} className="quiz-result-card">
                    <img
                      src={img.startsWith('/') ? img : getResponsiveCloudinaryUrl(img, 240)}
                      alt={product.nombre}
                      style={{ width: '76px', height: '76px', objectFit: 'cover', borderRadius: '10px', flexShrink: 0 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--brand-black)' }}>
                          {product.nombre}
                        </span>
                        <span style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '0.14rem 0.5rem',
                          borderRadius: '999px',
                          backgroundColor: '#dcfce7',
                          color: '#166534'
                        }}>
                          {matchPct}% afinidad
                        </span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: '0.15rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {product.descripcion || product.categoria || 'Vela artesanal de cera de soja'}
                      </div>
                      <div style={{ fontWeight: 700, color: 'var(--primary-color)', marginTop: '0.25rem', fontSize: '0.92rem' }}>
                        ${formatCOP(minPrice)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => {
                          onQuickAdd?.(product);
                          handleClose();
                        }}
                        style={{ padding: '0.45rem 0.8rem', fontSize: '0.8rem' }}
                      >
                        + Carrito
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          handleClose();
                          onSelectProduct?.(product);
                        }}
                        style={{ padding: '0.38rem 0.8rem', fontSize: '0.78rem' }}
                      >
                        Ver vela
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem' }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={resetQuiz}
              style={{ padding: '0.48rem 0.95rem', fontSize: '0.84rem' }}
            >
              🔄 Repetir quiz
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={handleClose}
              style={{ padding: '0.48rem 1rem', fontSize: '0.84rem' }}
            >
              Seguir explorando
            </button>
          </div>
        </>
      )}
    </AccessibleModal>
  );
}
