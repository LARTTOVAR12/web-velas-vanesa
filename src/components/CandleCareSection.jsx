import { ScissorsIcon, FlameIcon, WindIcon, RefreshIcon } from './StoreIcons';

const CARE_TIPS = [
  {
    Icon: ScissorsIcon,
    step: '01',
    title: 'Recorta la mecha a 5 mm',
    desc: 'Antes de cada encendido, recorta la punta quemada para evitar humo negro y mantener una llama limpia y estable.'
  },
  {
    Icon: FlameIcon,
    step: '02',
    title: 'Primera quema de 2 a 3 horas',
    desc: 'Deja derretir la capa superior hasta los bordes en el primer uso; así evitas túneles y aprovechas toda la cera.'
  },
  {
    Icon: WindIcon,
    step: '03',
    title: 'Apaga sin soplar',
    desc: 'Usa un apagavelas o sumerge suavemente la mecha en la cera líquida para conservar el aroma sin olor a humo.'
  },
  {
    Icon: RefreshIcon,
    step: '04',
    title: 'Reutiliza el envase',
    desc: 'Cuando queden 5 mm de cera, lava el recipiente con agua tibia y jabón suave para darle una segunda vida en casa.'
  }
];

const MOMENT_SHORTCUTS = [
  { familyId: 'relajante', label: 'Descanso y spa' },
  { familyId: 'dulce', label: 'Sala acogedora' },
  { familyId: 'floral', label: 'Regalo romántico' },
  { familyId: 'fresco', label: 'Trabajo con frescura' },
  { familyId: 'amaderado', label: 'Toque elegante' }
];

export default function CandleCareSection({ onSelectAromaFamily, availableFamilyIds = [] }) {
  const visibleShortcuts = MOMENT_SHORTCUTS.filter(
    (s) => availableFamilyIds.length === 0 || availableFamilyIds.includes(s.familyId)
  );

  return (
    <div className="care-guide-wrapper">
      <div className="care-tips-grid">
        {CARE_TIPS.map(({ Icon, step, title, desc }) => (
          <article key={step} className="care-tip-card">
            <div className="care-tip-head">
              <span className="care-tip-icon" aria-hidden="true">
                <Icon size={18} />
              </span>
              <span className="care-tip-step">
                <span className="wax-dot" aria-hidden="true" />
                {step}
              </span>
            </div>
            <h3 className="care-tip-title">{title}</h3>
            <p className="care-tip-desc">{desc}</p>
          </article>
        ))}
      </div>

      {visibleShortcuts.length > 0 && typeof onSelectAromaFamily === 'function' && (
        <div className="aroma-moment-box">
          <div className="aroma-moment-title">
            Elige por momento
          </div>
          <p className="aroma-moment-sub">
            Selecciona una ocasión para ver las velas recomendadas en el catálogo
          </p>
          <div className="aroma-moment-list">
            {visibleShortcuts.map((item) => (
              <button
                key={item.familyId}
                type="button"
                onClick={() => onSelectAromaFamily(item.familyId)}
                className="aroma-moment-btn"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
