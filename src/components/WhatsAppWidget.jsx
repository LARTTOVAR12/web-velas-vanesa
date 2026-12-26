import { useState } from 'react';
import { CloseIcon, CompassIcon, GiftIcon, PackageIcon, MessageIcon } from './StoreIcons';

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
              <strong>Velitas Vanesa</strong>
              <div className="wa-widget-subtitle">Cómo podemos ayudarte hoy</div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar menú de WhatsApp"
              className="wa-widget-close"
            >
              <CloseIcon size={16} />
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
              <span className="wa-quick-icon" aria-hidden="true"><CompassIcon size={18} /></span>
              <div>
                <strong>Recomiéndame un aroma</strong>
                <small>Guía interactiva de 3 pasos</small>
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
              <span className="wa-quick-icon" aria-hidden="true"><GiftIcon size={18} /></span>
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
              <span className="wa-quick-icon" aria-hidden="true"><PackageIcon size={18} /></span>
              <div>
                <strong>Estado de mi pedido</strong>
                <small>Consultar con código de seguimiento</small>
              </div>
            </button>
            <button
              type="button"
              className="wa-quick-btn wa-quick-direct"
              onClick={() => openWa('Hola Velitas Vanesa, quisiera asesoría sobre sus velas artesanales.')}
            >
              <span className="wa-quick-icon" aria-hidden="true"><MessageIcon size={18} /></span>
              <div>
                <strong>Hablar por WhatsApp</strong>
                <small>Atención directa desde Bogotá</small>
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
        <MessageIcon size={18} />
        <span className="wa-fab-label">Ayuda</span>
      </button>
    </div>
  );
}
