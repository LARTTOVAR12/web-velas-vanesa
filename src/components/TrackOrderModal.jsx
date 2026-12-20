import AccessibleModal from './AccessibleModal';
import { CloseIcon } from './StoreIcons';
import { formatCOP, isSafeHttpUrl, toDateSafe } from '../utils/storeHelpers';

const maskName = (name) => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Cliente';
  return parts.map((p) => (p.length <= 2 ? `${p[0]}*` : `${p[0]}${'*'.repeat(Math.min(4, p.length - 1))}`)).join(' ');
};

const maskPhone = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 4) return '***';
  return `***${digits.slice(-4)}`;
};

const maskAddress = (address) => {
  const str = String(address || '').trim();
  if (!str) return '';
  if (str.length <= 12) return `${str.slice(0, 4)}***`;
  return `${str.slice(0, 10)}***`;
};

export default function TrackOrderModal({
  isOpen,
  onClose,
  trackId,
  setTrackId,
  trackingLoading,
  trackedOrder,
  onSubmit
}) {
  return (
    <AccessibleModal
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="track-modal-title"
      contentStyle={{ maxWidth: '500px' }}
    >
      <div className="modal-header">
        <h2 id="track-modal-title">Rastrear Pedido</h2>
        <button type="button" className="btn-close" aria-label="Cerrar rastreador de pedido" onClick={onClose}>
          <CloseIcon />
        </button>
      </div>
      <div className="auth-body" style={{ padding: '1.5rem', textAlign: 'left', maxHeight: '75dvh', overflowY: 'auto' }}>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', fontSize: '0.9rem' }}>
          Ingresa el código de seguimiento completo que recibiste al finalizar tu compra para conocer el estado de tu pedido.
        </p>

        <form onSubmit={onSubmit} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
          <label htmlFor="track-order-input" className="visually-hidden">Código de seguimiento del pedido</label>
          <input
            id="track-order-input"
            type="text"
            placeholder="Ej: 8mDKhzJm..."
            value={trackId}
            onChange={(e) => setTrackId(e.target.value)}
            style={{ flex: 1, padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}
            required
          />
          <button type="submit" className="btn-primary" disabled={trackingLoading} style={{ padding: '0 1.25rem' }}>
            {trackingLoading ? 'Buscando...' : 'Buscar'}
          </button>
        </form>

        {trackedOrder && (
          <div style={{ border: '1px solid var(--border-color)', borderRadius: '12px', padding: '1.25rem', backgroundColor: '#faf8f6' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Estado actual</h3>
              <span className={`status-badge status-${(trackedOrder.estado || 'pendiente').toLowerCase()}`} style={{ padding: '0.3rem 0.8rem', borderRadius: '99px', fontSize: '0.85rem', fontWeight: 'bold' }}>
                {trackedOrder.estado || 'Pendiente'}
              </span>
            </div>
            <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              <strong>A nombre de:</strong> {maskName(trackedOrder.clienteNombre)}
            </p>
            <p style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              <strong>Fecha:</strong> {toDateSafe(trackedOrder.fecha)?.toLocaleString('es-CO') || 'N/A'}
            </p>
            {trackedOrder.clienteDireccion && (
              <p style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                <strong>Destino:</strong> {maskAddress(trackedOrder.clienteDireccion)} {trackedOrder.clienteTelefono ? `(Tel: ${maskPhone(trackedOrder.clienteTelefono)})` : ''}
              </p>
            )}
            {(trackedOrder.transportadora || trackedOrder.guiaEnvio || trackedOrder.guia || isSafeHttpUrl(trackedOrder.linkRastreo)) && (
              <div style={{ margin: '0 0 1rem 0', padding: '0.75rem', backgroundColor: '#fff', borderRadius: '8px', border: '1px dashed #d1d5db' }}>
                <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.9rem', color: 'var(--text-main)' }}>
                  <strong>🚚 Transportadora:</strong> {trackedOrder.transportadora || 'No especificada'}
                </p>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-main)' }}>
                  <strong>📍 Guía:</strong> {trackedOrder.guiaEnvio || trackedOrder.guia || 'No especificada'}
                </p>
                {isSafeHttpUrl(trackedOrder.linkRastreo) && (
                  <a
                    href={trackedOrder.linkRastreo}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'inline-block', marginTop: '0.5rem', color: 'var(--primary-color)', fontWeight: 'bold', fontSize: '0.9rem' }}
                  >
                    Abrir enlace de rastreo &rarr;
                  </a>
                )}
              </div>
            )}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
              <strong style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Productos:</strong>
              <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.9rem', color: 'var(--text-main)' }}>
                {(Array.isArray(trackedOrder.items) ? trackedOrder.items : []).filter((it) => it && typeof it === 'object').map((item, idx) => (
                  <li key={idx} style={{ marginBottom: '0.25rem' }}>
                    {item.nombre || 'Producto'} (x{item.quantity || item.cantidad || 1})
                  </li>
                ))}
              </ul>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
              <strong style={{ fontSize: '1.1rem' }}>Total:</strong>
              <strong style={{ fontSize: '1.1rem', color: 'var(--primary-color)' }}>
                ${formatCOP(trackedOrder.total)}
              </strong>
            </div>
          </div>
        )}
      </div>
    </AccessibleModal>
  );
}
