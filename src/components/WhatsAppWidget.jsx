import { useState } from 'react';

export default function WhatsAppWidget({
  whatsappNumber = '573228575725',
  onOpenQuiz,
  onOpenQuote,
  onOpenTrack
}) {
  const [open, setOpen] = useState(false);

  const openWa = (text) => {
    const clean = String(whatsappNumber || '573228575725').replace(/\D/g, '');
    const url = `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setOpen(false);
  };

  return (
    <div className="wa-widget-container">
      {open && (
        <div className="wa-widget-menu" role="dialog" aria-label="Asistente rápido de WhatsApp">
          <div className="wa-widget-header">
            <div>
              <strong>🕯️ Velitas Vanesa</strong>
              <div style={{ fontSize: '0.74rem', opacity: 0.9 }}>¿Cómo podemos ayudarte hoy?</div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar menú de WhatsApp"
              style={{ background: 'none', border: 'none', color: '#fff', fontSize: '1.25rem', cursor: 'pointer', lineHeight: 1 }}
            >
              ×
            </button>
          </div>
          <div className="wa-widget-actions">
            <button
              type="button"
              className="wa-quick-btn"
              onClick={() => {
                setOpen(false);
                onOpenQuiz?.();
              }}
            >
              <span>🧠</span>
              <div>
                <strong>Recomiéndame un aroma</strong>
                <small>Quiz interactivo de 3 pasos</small>
              </div>
            </button>
            <button
              type="button"
              className="wa-quick-btn"
              onClick={() => {
                setOpen(false);
                onOpenQuote?.();
              }}
            >
              <span>🎁</span>
              <div>
                <strong>Cotizar para evento o empresa</strong>
                <small>Recordatorios desde 10 unidades</small>
              </div>
            </button>
            <button
              type="button"
              className="wa-quick-btn"
              onClick={() => {
                setOpen(false);
                onOpenTrack?.();
              }}
            >
              <span>📦</span>
              <div>
                <strong>Estado de mi pedido</strong>
                <small>Consultar con código de seguimiento</small>
              </div>
            </button>
            <button
              type="button"
              className="wa-quick-btn wa-quick-direct"
              onClick={() => openWa('¡Hola Velitas Vanesa! Quisiera asesoría sobre sus velas artesanales 🕯️')}
            >
              <span>💬</span>
              <div>
                <strong>Hablar directo por WhatsApp</strong>
                <small>Respuesta rápida personalizada</small>
              </div>
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        className="wa-fab-btn"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Cerrar ayuda por WhatsApp' : 'Abrir ayuda rápida por WhatsApp'}
        aria-expanded={open}
      >
        <svg viewBox="0 0 32 32" width="26" height="26" fill="currentColor" aria-hidden="true">
          <path d="M16 3C8.83 3 3 8.83 3 16c0 2.3.6 4.54 1.74 6.51L3 29l6.68-1.71A12.94 12.94 0 0 0 16 29c7.17 0 13-5.83 13-13S23.17 3 16 3zm0 23.62c-2.06 0-4.08-.56-5.84-1.61l-.42-.25-3.96 1.01 1.06-3.86-.27-.44A10.56 10.56 0 0 1 5.38 16c0-5.86 4.76-10.62 10.62-10.62S26.62 10.14 26.62 16 21.86 26.62 16 26.62zm5.82-7.95c-.32-.16-1.88-.93-2.18-1.03-.29-.11-.5-.16-.71.16-.21.32-.82 1.03-1 1.24-.18.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.89-1.78-2.21-.18-.32-.02-.49.14-.65.14-.14.32-.37.48-.55.16-.18.21-.32.32-.53.11-.21.05-.4-.03-.55-.08-.16-.71-1.72-.98-2.35-.26-.62-.52-.54-.71-.55h-.61c-.21 0-.55.08-.85.4-.29.32-1.11 1.08-1.11 2.64s1.14 3.06 1.3 3.27c.16.21 2.24 3.42 5.43 4.8.76.33 1.35.52 1.81.67.76.24 1.45.21 2 .13.61-.09 1.88-.77 2.15-1.51.26-.74.26-1.38.18-1.51-.08-.13-.29-.21-.61-.37z" />
        </svg>
        <span className="wa-fab-label">¿Te ayudamos?</span>
      </button>
    </div>
  );
}
