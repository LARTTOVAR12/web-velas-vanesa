import { GIFT_CARD_STYLES, GIFT_CARD_STYLE_LIST } from '../utils/giftCardStyles';

export default function GiftCardEditor({ enabled, value, onToggle, onChange }) {
  const safeValue = {
    estilo: value?.estilo && GIFT_CARD_STYLES[value.estilo] ? value.estilo : 'clasica',
    para: value?.para || '',
    de: value?.de || '',
    mensaje: value?.mensaje || ''
  };
  const activeStyle = GIFT_CARD_STYLES[safeValue.estilo];

  return (
    <div
      className="gift-card-editor-box"
      style={{
        border: `1px solid ${enabled ? 'var(--primary-color)' : 'var(--store-hairline)'}`,
        borderRadius: '12px',
        padding: '12px 14px',
        backgroundColor: enabled ? 'var(--store-card)' : 'var(--store-raised)',
        marginBottom: '16px'
      }}
    >
      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 500, fontSize: '14px', color: 'var(--store-text)' }}>
        <input
          type="checkbox"
          checked={Boolean(enabled)}
          onChange={(e) => onToggle?.(e.target.checked)}
          style={{ width: '16px', height: '16px', accentColor: 'var(--primary-color)', cursor: 'pointer' }}
        />
        <span>Incluir tarjeta dedicatoria sin costo</span>
      </label>

      {enabled && (
        <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {GIFT_CARD_STYLE_LIST.map((st) => {
              const selected = safeValue.estilo === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onChange?.({ ...safeValue, estilo: st.id })}
                  style={{
                    height: '30px',
                    padding: '0 10px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: selected ? 500 : 400,
                    cursor: 'pointer',
                    border: selected ? '1px solid var(--primary-color)' : '1px solid var(--store-hairline)',
                    backgroundColor: selected ? 'var(--store-raised)' : 'var(--store-card)',
                    color: 'var(--store-text)'
                  }}
                >
                  {st.label}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <input
              type="text"
              maxLength={80}
              placeholder="Para"
              value={safeValue.para}
              onChange={(e) => onChange?.({ ...safeValue, para: e.target.value })}
              style={{ width: '100%', height: '38px', padding: '0 10px', borderRadius: '8px', border: '1px solid var(--store-hairline)', fontSize: '13px', backgroundColor: 'var(--store-bg)', color: 'var(--store-text)' }}
            />
            <input
              type="text"
              maxLength={80}
              placeholder="De"
              value={safeValue.de}
              onChange={(e) => onChange?.({ ...safeValue, de: e.target.value })}
              style={{ width: '100%', height: '38px', padding: '0 10px', borderRadius: '8px', border: '1px solid var(--store-hairline)', fontSize: '13px', backgroundColor: 'var(--store-bg)', color: 'var(--store-text)' }}
            />
          </div>

          <textarea
            rows={2}
            maxLength={240}
            placeholder="Escribe tu dedicatoria"
            value={safeValue.mensaje}
            onChange={(e) => onChange?.({ ...safeValue, mensaje: e.target.value })}
            style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--store-hairline)', fontSize: '13px', fontFamily: 'inherit', resize: 'vertical', backgroundColor: 'var(--store-bg)', color: 'var(--store-text)' }}
          />

          {/* Vista previa en vivo */}
          <div style={{
            backgroundColor: activeStyle.bg,
            border: `1px solid ${activeStyle.border}`,
            borderRadius: '10px',
            padding: '16px',
            color: activeStyle.text,
            textAlign: 'center'
          }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 500, color: activeStyle.accent }}>
              <span className="wax-dot" style={{ backgroundColor: activeStyle.accent }} aria-hidden="true" />
              <span>Para: {safeValue.para.trim() || 'Alguien especial'}</span>
            </div>
            <p style={{
              margin: '8px 0',
              fontFamily: 'Playfair Display, Georgia, serif',
              fontSize: '15px',
              lineHeight: 1.5,
              wordBreak: 'break-word'
            }}>
              “{safeValue.mensaje.trim() || 'Que esta luz acompañe tus mejores momentos.'}”
            </p>
            <div style={{ fontSize: '12px', opacity: 0.78, fontWeight: 500 }}>
              Con cariño, {safeValue.de.trim() || 'Velitas Vanesa'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
