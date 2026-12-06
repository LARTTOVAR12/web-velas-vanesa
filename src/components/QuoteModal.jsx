import AccessibleModal from './AccessibleModal';
import { CloseIcon } from './StoreIcons';
import { getTodayISO } from '../utils/storeHelpers';

export default function QuoteModal({
  isOpen,
  onClose,
  quoteData,
  setQuoteData,
  onSubmit,
  isSubmitting
}) {
  return (
    <AccessibleModal isOpen={isOpen} onClose={onClose} labelledBy="quote-modal-title">
      <div className="modal-header">
        <h2 id="quote-modal-title">Cotizar Evento Especial</h2>
        <button type="button" className="btn-close" aria-label="Cerrar ventana de cotización" onClick={onClose}>
          <CloseIcon />
        </button>
      </div>
      <div className="modal-body" style={{ padding: '1.5rem', overflowY: 'auto', maxHeight: '70dvh' }}>
        <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: '1.5' }}>
          ¿Tienes una boda, cumpleaños o evento corporativo? Personalizamos tus velas con aromas, colores y etiquetas únicas.
        </p>
        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="quote-nombre" style={{ fontSize: '0.85rem' }}>Nombre Completo *</label>
            <input
              id="quote-nombre"
              type="text"
              required
              maxLength={150}
              value={quoteData.nombre}
              onChange={(e) => setQuoteData({ ...quoteData, nombre: e.target.value })}
              style={{ padding: '0.6rem' }}
            />
          </div>
          <div className="form-row">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="quote-email" style={{ fontSize: '0.85rem' }}>Email *</label>
              <input
                id="quote-email"
                type="email"
                required
                maxLength={254}
                value={quoteData.email}
                onChange={(e) => setQuoteData({ ...quoteData, email: e.target.value })}
                style={{ padding: '0.6rem' }}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="quote-telefono" style={{ fontSize: '0.85rem' }}>WhatsApp *</label>
              <input
                id="quote-telefono"
                type="tel"
                required
                maxLength={40}
                value={quoteData.telefono}
                onChange={(e) => setQuoteData({ ...quoteData, telefono: e.target.value })}
                style={{ padding: '0.6rem' }}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="quote-tipo-evento" style={{ fontSize: '0.85rem' }}>Tipo de Evento *</label>
              <select
                id="quote-tipo-evento"
                required
                value={quoteData.tipoEvento}
                onChange={(e) => setQuoteData({ ...quoteData, tipoEvento: e.target.value })}
                style={{ padding: '0.6rem' }}
              >
                <option value="Boda">Boda</option>
                <option value="Cumpleaños">Cumpleaños</option>
                <option value="Bautizo/Comunión">Bautizo / Comunión</option>
                <option value="Corporativo">Regalo Corporativo</option>
                <option value="Otro">Otro</option>
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="quote-fecha" style={{ fontSize: '0.85rem' }}>Fecha del Evento *</label>
              <input
                id="quote-fecha"
                type="date"
                required
                min={getTodayISO()}
                value={quoteData.fechaEvento}
                onChange={(e) => setQuoteData({ ...quoteData, fechaEvento: e.target.value })}
                style={{ padding: '0.6rem' }}
              />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="quote-cantidad" style={{ fontSize: '0.85rem' }}>Cantidad Estimada *</label>
            <input
              id="quote-cantidad"
              type="number"
              min="10"
              max="100000"
              required
              placeholder="Mínimo 10 unidades"
              value={quoteData.cantidad}
              onChange={(e) => setQuoteData({ ...quoteData, cantidad: e.target.value })}
              style={{ padding: '0.6rem' }}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="quote-detalles" style={{ fontSize: '0.85rem' }}>Detalles Adicionales (Aroma, color, personalización)</label>
            <textarea
              id="quote-detalles"
              rows="3"
              maxLength={2000}
              value={quoteData.detalles}
              onChange={(e) => setQuoteData({ ...quoteData, detalles: e.target.value })}
              style={{ padding: '0.6rem' }}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={isSubmitting} style={{ marginTop: '0.5rem', justifyContent: 'center' }}>
            {isSubmitting ? 'Enviando...' : 'Enviar Solicitud'}
          </button>
        </form>
      </div>
    </AccessibleModal>
  );
}
