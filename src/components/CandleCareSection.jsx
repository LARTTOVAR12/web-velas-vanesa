const CARE_TIPS = [
  {
    icon: '✂️',
    step: 'Paso 1',
    title: 'Recorta la mecha a 5 mm',
    desc: 'Antes de cada encendido, recorta la punta quemada para evitar humo negro y mantener una llama limpia y estable.'
  },
  {
    icon: '🕯️',
    step: 'Paso 2',
    title: 'Primera quema de 2 a 3 horas',
    desc: 'Deja derretir la capa superior hasta los bordes en el primer uso; así evitas túneles y aprovechas el 100% de la cera.'
  },
  {
    icon: '🌬️',
    step: 'Paso 3',
    title: 'Apaga sin soplar',
    desc: 'Usa un apagavelas o sumerge suavemente la mecha en la cera líquida para conservar el aroma sin olor a humo.'
  },
  {
    icon: '♻️',
    step: 'Paso 4',
    title: 'Reutiliza el envase',
    desc: 'Cuando queden 5 mm de cera, lava el recipiente con agua tibia y jabón suave para darle una segunda vida en tu hogar.'
  }
];

const MOMENT_SHORTCUTS = [
  { familyId: 'relajante', icon: '🌙', label: 'Para descansar y spa' },
  { familyId: 'dulce', icon: '☕', label: 'Para sala acogedora' },
  { familyId: 'floral', icon: '💐', label: 'Para un regalo romántico' },
  { familyId: 'fresco', icon: '☀️', label: 'Para trabajar con frescura' },
  { familyId: 'amaderado', icon: '🏡', label: 'Para un toque elegante' }
];

export default function CandleCareSection({ onSelectAromaFamily, availableFamilyIds = [] }) {
  const visibleShortcuts = MOMENT_SHORTCUTS.filter(
    (s) => availableFamilyIds.length === 0 || availableFamilyIds.includes(s.familyId)
  );

  return (
    <div className="care-guide-wrapper">
      <div className="care-tips-grid">
        {CARE_TIPS.map((tip) => (
          <article key={tip.step} className="care-tip-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
              <span style={{ fontSize: '1.5rem', lineHeight: 1 }} aria-hidden="true">{tip.icon}</span>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#9a6234', backgroundColor: '#fffaf5', border: '1px solid #ead9c7', padding: '0.16rem 0.55rem', borderRadius: '999px' }}>
                {tip.step}
              </span>
            </div>
            <h3 style={{ margin: '0 0 0.35rem', fontSize: '0.98rem', fontWeight: 700, color: '#1f2937' }}>
              {tip.title}
            </h3>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#4b5563', lineHeight: 1.55 }}>
              {tip.desc}
            </p>
          </article>
        ))}
      </div>

      {visibleShortcuts.length > 0 && typeof onSelectAromaFamily === 'function' && (
        <div className="aroma-moment-box">
          <div style={{ fontWeight: 700, fontSize: '0.94rem', color: '#1f2937', marginBottom: '0.2rem' }}>
            ✨ ¿No sabes qué aroma elegir? Filtra por tu momento:
          </div>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.82rem', color: '#6b7280' }}>
            Toca una opción para ver las velas recomendadas en el catálogo.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            {visibleShortcuts.map((item) => (
              <button
                key={item.familyId}
                type="button"
                onClick={() => onSelectAromaFamily(item.familyId)}
                className="aroma-moment-btn"
              >
                <span aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
