import { useState, useRef, useEffect } from 'react';
import AccessibleModal from './AccessibleModal';
import { CloseIcon } from './StoreIcons';
import { getTodayISO } from '../utils/storeHelpers';

const EVENT_TYPE_OPTIONS = [
  { value: 'Boda', label: 'Boda', hint: 'Recordatorios y centros de mesa' },
  { value: 'Cumpleaños', label: 'Cumpleaños', hint: 'Detalles y aromas personalizados' },
  { value: 'Bautizo/Comunión', label: 'Bautizo / Comunión', hint: 'Recuerdos delicados y empaque' },
  { value: 'Corporativo', label: 'Regalo Corporativo', hint: 'Etiqueta con marca y volumen' },
  { value: 'Otro', label: 'Otro', hint: 'Evento especial a medida' }
];

export default function QuoteModal({
  isOpen,
  onClose,
  quoteData,
  setQuoteData,
  onSubmit,
  isSubmitting
}) {
  const [eventMenuOpen, setEventMenuOpen] = useState(false);
  const selectWrapRef = useRef(null);

  const selectedOption =
    EVENT_TYPE_OPTIONS.find((opt) => opt.value === quoteData.tipoEvento) ||
    EVENT_TYPE_OPTIONS[0];

  useEffect(() => {
    if (!eventMenuOpen) return;
    const handleOutside = (e) => {
      if (selectWrapRef.current && !selectWrapRef.current.contains(e.target)) {
        setEventMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setEventMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc, true);
    };
  }, [eventMenuOpen]);

  const handleSelectOption = (val) => {
    setQuoteData({ ...quoteData, tipoEvento: val });
    setEventMenuOpen(false);
  };

  const handleTriggerKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!eventMenuOpen) {
        setEventMenuOpen(true);
        return;
      }
      const idx = EVENT_TYPE_OPTIONS.findIndex((o) => o.value === selectedOption.value);
      const nextIdx =
        e.key === 'ArrowDown'
          ? (idx + 1) % EVENT_TYPE_OPTIONS.length
          : (idx - 1 + EVENT_TYPE_OPTIONS.length) % EVENT_TYPE_OPTIONS.length;
      setQuoteData({ ...quoteData, tipoEvento: EVENT_TYPE_OPTIONS[nextIdx].value });
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setEventMenuOpen((prev) => !prev);
    }
  };

  return (
    <AccessibleModal isOpen={isOpen} onClose={onClose} labelledBy="quote-modal-title">
      <div className="modal-header">
        <h2 id="quote-modal-title">Cotizar Evento Especial</h2>
        <button type="button" className="btn-close" aria-label="Cerrar ventana de cotización" onClick={onClose}>
          <CloseIcon />
        </button>
      </div>
      <div className="modal-body quote-modal-body">
        <p className="quote-modal-intro">
          ¿Tienes una boda, cumpleaños o evento corporativo? Personalizamos tus velas con aromas, colores y etiquetas únicas.
        </p>
        <form onSubmit={onSubmit} className="quote-modal-form">
          <div className="form-group">
            <label htmlFor="quote-nombre">Nombre Completo *</label>
            <input
              id="quote-nombre"
              type="text"
              required
              maxLength={150}
              placeholder="Tu nombre y apellido"
              value={quoteData.nombre}
              onChange={(e) => setQuoteData({ ...quoteData, nombre: e.target.value })}
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="quote-email">Email *</label>
              <input
                id="quote-email"
                type="email"
                required
                maxLength={254}
                placeholder="correo@ejemplo.com"
                value={quoteData.email}
                onChange={(e) => setQuoteData({ ...quoteData, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label htmlFor="quote-telefono">WhatsApp *</label>
              <input
                id="quote-telefono"
                type="tel"
                required
                maxLength={40}
                placeholder="300 000 0000"
                value={quoteData.telefono}
                onChange={(e) => setQuoteData({ ...quoteData, telefono: e.target.value })}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group quote-select-group" ref={selectWrapRef}>
              <label id="quote-tipo-evento-label" htmlFor="quote-tipo-evento">
                Tipo de Evento *
              </label>
              <button
                id="quote-tipo-evento"
                type="button"
                role="combobox"
                aria-labelledby="quote-tipo-evento-label"
                aria-expanded={eventMenuOpen}
                aria-haspopup="listbox"
                aria-controls="quote-tipo-evento-listbox"
                className={`quote-select-trigger ${eventMenuOpen ? 'is-open' : ''}`}
                onClick={() => setEventMenuOpen((prev) => !prev)}
                onKeyDown={handleTriggerKeyDown}
              >
                <span className="quote-select-value">{selectedOption.label}</span>
                <svg
                  className="quote-select-chevron"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              {eventMenuOpen && (
                <ul
                  id="quote-tipo-evento-listbox"
                  role="listbox"
                  aria-labelledby="quote-tipo-evento-label"
                  className="quote-select-menu"
                >
                  {EVENT_TYPE_OPTIONS.map((opt) => {
                    const isSelected = opt.value === selectedOption.value;
                    return (
                      <li
                        key={opt.value}
                        role="option"
                        aria-selected={isSelected}
                        className={`quote-select-option ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => handleSelectOption(opt.value)}
                      >
                        <div className="quote-select-option-text">
                          <span className="quote-select-option-label">{opt.label}</span>
                          <span className="quote-select-option-hint">{opt.hint}</span>
                        </div>
                        {isSelected && (
                          <svg
                            className="quote-select-check"
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="form-group">
              <label htmlFor="quote-fecha">Fecha del Evento *</label>
              <input
                id="quote-fecha"
                type="date"
                required
                min={getTodayISO()}
                value={quoteData.fechaEvento}
                onChange={(e) => setQuoteData({ ...quoteData, fechaEvento: e.target.value })}
              />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="quote-cantidad">Cantidad Estimada *</label>
            <input
              id="quote-cantidad"
              type="number"
              min="10"
              max="100000"
              required
              placeholder="Mínimo 10 unidades"
              value={quoteData.cantidad}
              onChange={(e) => setQuoteData({ ...quoteData, cantidad: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label htmlFor="quote-detalles">Detalles Adicionales (Aroma, color, personalización)</label>
            <textarea
              id="quote-detalles"
              rows="3"
              maxLength={2000}
              placeholder="Cuéntanos aromas preferidos, tonos, idea de etiqueta o cualquier detalle especial..."
              value={quoteData.detalles}
              onChange={(e) => setQuoteData({ ...quoteData, detalles: e.target.value })}
            />
          </div>
          <button type="submit" className="btn-primary quote-submit-btn" disabled={isSubmitting}>
            {isSubmitting ? 'Enviando...' : 'Enviar Solicitud'}
          </button>
        </form>
      </div>
    </AccessibleModal>
  );
}
