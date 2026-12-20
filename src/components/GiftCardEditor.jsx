export const GIFT_CARD_STYLES = {
  clasica: {
    id: 'clasica',
    label: '🕯️ Clásica',
    bg: 'linear-gradient(135deg, #fffdf9 0%, #f6efe7 100%)',
    border: '#d5c3b6',
    accent: '#9a6234',
    text: '#1c1b1b',
    motif: '🕯️ ✨'
  },
  navidad: {
    id: 'navidad',
    label: '🎄 Navidad',
    bg: 'linear-gradient(135deg, #fef2f2 0%, #ecfdf5 100%)',
    border: '#9b1c1c',
    accent: '#14452f',
    text: '#1f2937',
    motif: '🎄 🎁 ⭐'
  },
  velitas: {
    id: 'velitas',
    label: '✨ Velitas 7 Dic',
    bg: 'linear-gradient(135deg, #16203a 0%, #24355e 100%)',
    border: '#f59e0b',
    accent: '#fde68a',
    text: '#fffbeb',
    motif: '🕯️ ✨ 🏮'
  },
  madre: {
    id: 'madre',
    label: '💐 Mamá',
    bg: 'linear-gradient(135deg, #fff5f8 0%, #fdf2f8 100%)',
    border: '#db2777',
    accent: '#a83b64',
    text: '#4a1d31',
    motif: '💐 🌸 🌷'
  },
  amor: {
    id: 'amor',
    label: '💘 Amor',
    bg: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)',
    border: '#be185d',
    accent: '#be185d',
    text: '#581230',
    motif: '💘 🌹 ❤️'
  },
  cumpleanos: {
    id: 'cumpleanos',
    label: '🎂 Cumpleaños',
    bg: 'linear-gradient(135deg, #fefce8 0%, #fff7ed 100%)',
    border: '#d97706',
    accent: '#b45309',
    text: '#451a03',
    motif: '🎂 🎉 ✨'
  }
};

export const GIFT_CARD_STYLE_LIST = Object.values(GIFT_CARD_STYLES);

export default function GiftCardEditor({ enabled, value, onToggle, onChange }) {
  const safeValue = {
    estilo: value?.estilo && GIFT_CARD_STYLES[value.estilo] ? value.estilo : 'clasica',
    para: value?.para || '',
    de: value?.de || '',
    mensaje: value?.mensaje || ''
  };
  const activeStyle = GIFT_CARD_STYLES[safeValue.estilo];

  return (
    <div className="gift-card-editor-box" style={{
      border: `1px solid ${enabled ? 'var(--primary-color)' : 'var(--border-color)'}`,
      borderRadius: '12px',
      padding: '0.85rem',
      backgroundColor: enabled ? 'var(--card-bg)' : 'var(--sage-green)',
      marginBottom: '0.9rem'
    }}>
      <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', cursor: 'pointer', fontWeight: 700, fontSize: '0.88rem', color: 'var(--brand-black)' }}>
        <input
          type="checkbox"
          checked={Boolean(enabled)}
          onChange={(e) => onToggle?.(e.target.checked)}
          style={{ width: '1.05rem', height: '1.05rem', accentColor: 'var(--primary-color)', cursor: 'pointer' }}
        />
        <span>💌 Incluir tarjeta dedicatoria gratis</span>
      </label>

      {enabled && (
        <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
            {GIFT_CARD_STYLE_LIST.map((st) => {
              const selected = safeValue.estilo === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onChange?.({ ...safeValue, estilo: st.id })}
                  style={{
                    padding: '0.28rem 0.6rem',
                    borderRadius: '999px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: selected ? `1.5px solid ${st.border}` : '1px solid #d1d5db',
                    backgroundColor: selected ? '#ffffff' : '#f3f4f6',
                    color: '#1f2937'
                  }}
                >
                  {st.label}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
            <input
              type="text"
              maxLength={80}
              placeholder="Para: (ej. Mamá)"
              value={safeValue.para}
              onChange={(e) => onChange?.({ ...safeValue, para: e.target.value })}
              style={{ width: '100%', padding: '0.45rem 0.6rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.84rem' }}
            />
            <input
              type="text"
              maxLength={80}
              placeholder="De: (tu nombre)"
              value={safeValue.de}
              onChange={(e) => onChange?.({ ...safeValue, de: e.target.value })}
              style={{ width: '100%', padding: '0.45rem 0.6rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.84rem' }}
            />
          </div>

          <textarea
            rows={2}
            maxLength={240}
            placeholder="Escribe tu mensaje especial..."
            value={safeValue.mensaje}
            onChange={(e) => onChange?.({ ...safeValue, mensaje: e.target.value })}
            style={{ width: '100%', padding: '0.5rem 0.65rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.84rem', fontFamily: 'inherit', resize: 'vertical' }}
          />

          {/* Vista previa en vivo */}
          <div style={{
            background: activeStyle.bg,
            border: `1.5px dashed ${activeStyle.border}`,
            borderRadius: '12px',
            padding: '0.85rem 1rem',
            color: activeStyle.text,
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '0.9rem', letterSpacing: '3px', marginBottom: '0.25rem' }}>{activeStyle.motif}</div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: activeStyle.accent }}>
              Para: {safeValue.para.trim() || 'Alguien especial'}
            </div>
            <p style={{
              margin: '0.35rem 0',
              fontFamily: 'Playfair Display, serif',
              fontStyle: 'italic',
              fontSize: '0.9rem',
              lineHeight: 1.45,
              wordBreak: 'break-word'
            }}>
              “{safeValue.mensaje.trim() || 'Que esta luz ilumine tus mejores momentos.'}”
            </p>
            <div style={{ fontSize: '0.76rem', opacity: 0.85, fontWeight: 600 }}>
              Con cariño, {safeValue.de.trim() || 'Velitas Vanesa'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
