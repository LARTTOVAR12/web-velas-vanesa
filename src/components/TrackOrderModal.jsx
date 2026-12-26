import AccessibleModal from './AccessibleModal';
import { CloseIcon, ArrowRightIcon } from './StoreIcons';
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
      contentStyle={{ maxWidth: '500px', backgroundColor: 'var(--store-card)', border: '1px solid var(--store-hairline)', borderRadius: '16px' }}
    >
      <div className="modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--store-hairline)' }}>
        <h2 id="track-modal-title" style={{ margin: 0, fontFamily: 'Playfair Display, Georgia, serif', fontSize: '22px', fontWeight: 400, color: 'var(--store-text)' }}>
          Rastrear pedido
        </h2>
        <button type="button" className="icon-btn" aria-label="Cerrar rastreador de pedido" onClick={onClose}>
          <CloseIcon size={18} />
        </button>
      </div>
      <div className="auth-body" style={{ padding: '20px', textAlign: 'left', maxHeight: '75dvh', overflowY: 'auto' }}>
        <p style={{ color: 'var(--store-text-secondary)', margin: '0 0 16px 0', fontSize: '14px', lineHeight: 1.5 }}>
          Ingresa el código de seguimiento que recibiste al finalizar tu compra para consultar el estado de tu pedido.
        </p>

        <form onSubmit={onSubmit} style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
          <label htmlFor="track-order-input" className="visually-hidden">Código de seguimiento del pedido</label>
          <input
            id="track-order-input"
            type="text"
            placeholder="Código de seguimiento"
            value={trackId}
            onChange={(e) => setTrackId(e.target.value)}
            style={{ flex: 1, height: '40px', padding: '0 12px', borderRadius: '8px', border: '1px solid var(--store-hairline)', backgroundColor: 'var(--store-bg)', color: 'var(--store-text)', fontSize: '14px' }}
            required
          />
          <button type="submit" className="btn-primary" disabled={trackingLoading} style={{ minHeight: '40px', padding: '0 16px' }}>
            {trackingLoading ? 'Buscando...' : 'Buscar'}
          </button>
        </form>

        {trackedOrder && (
          <div style={{ border: '1px solid var(--store-hairline)', borderRadius: '12px', padding: '16px', backgroundColor: 'var(--store-bg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontFamily: 'DM Sans, system-ui, sans-serif', fontSize: '15px', fontWeight: 500, color: 'var(--store-text)' }}>
                Estado actual
              </h3>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 500, backgroundColor: 'var(--store-raised)', color: 'var(--store-text)' }}>
                <span className="wax-dot" aria-hidden="true" />
                {trackedOrder.estado || 'Pendiente'}
              </span>
            </div>
            <p style={{ margin: '0 0 6px 0', fontSize: '13px', color: 'var(--store-text-secondary)' }}>
              <strong style={{ fontWeight: 500, color: 'var(--store-text)' }}>A nombre de:</strong> {maskName(trackedOrder.clienteNombre)}
            </p>
            <p className="tabular-nums" style={{ margin: '0 0 6px 0', fontSize: '13px', color: 'var(--store-text-secondary)' }}>
              <strong style={{ fontWeight: 500, color: 'var(--store-text)' }}>Fecha:</strong> {toDateSafe(trackedOrder.fecha)?.toLocaleString('es-CO') || 'N/A'}
            </p>
            {trackedOrder.clienteDireccion && (
              <p style={{ margin: '0 0 12px 0', fontSize: '13px', color: 'var(--store-text-secondary)' }}>
                <strong style={{ fontWeight: 500, color: 'var(--store-text)' }}>Destino:</strong> {maskAddress(trackedOrder.clienteDireccion)} {trackedOrder.clienteTelefono ? `(Tel: ${maskPhone(trackedOrder.clienteTelefono)})` : ''}
              </p>
            )}
            {(trackedOrder.transportadora || trackedOrder.guiaEnvio || trackedOrder.guia || isSafeHttpUrl(trackedOrder.linkRastreo)) && (
              <div style={{ margin: '0 0 12px 0', padding: '12px', backgroundColor: 'var(--store-card)', borderRadius: '8px', border: '1px solid var(--store-hairline)', fontSize: '13px' }}>
                <p style={{ margin: '0 0 4px 0', color: 'var(--store-text-secondary)' }}>
                  <strong style={{ fontWeight: 500, color: 'var(--store-text)' }}>Transportadora:</strong> {trackedOrder.transportadora || 'No especificada'}
                </p>
                <p className="tabular-nums" style={{ margin: 0, color: 'var(--store-text-secondary)' }}>
                  <strong style={{ fontWeight: 500, color: 'var(--store-text)' }}>Guía:</strong> {trackedOrder.guiaEnvio || trackedOrder.guia || 'No especificada'}
                </p>
                {isSafeHttpUrl(trackedOrder.linkRastreo) && (
                  <a
                    href={trackedOrder.linkRastreo}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '8px', color: 'var(--primary-color)', fontWeight: 500, fontSize: '13px' }}
                  >
                    <span>Abrir enlace de rastreo</span>
                    <ArrowRightIcon size={14} />
                  </a>
                )}
              </div>
            )}
            <div style={{ borderTop: '1px solid var(--store-hairline)', paddingTop: '12px' }}>
              <strong style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 500, color: 'var(--store-text)' }}>Productos</strong>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: 'var(--store-text-secondary)', lineHeight: 1.6 }}>
                {(Array.isArray(trackedOrder.items) ? trackedOrder.items : []).filter((it) => it && typeof it === 'object').map((item, idx) => (
                  <li key={idx}>
                    {item.nombre || 'Producto'} (x{item.quantity || item.cantidad || 1})
                  </li>
                ))}
              </ul>
            </div>
            <div className="tabular-nums" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', borderTop: '1px solid var(--store-hairline)', paddingTop: '12px' }}>
              <strong style={{ fontSize: '15px', fontWeight: 500, color: 'var(--store-text)' }}>Total</strong>
              <strong style={{ fontSize: '15px', fontWeight: 500, color: 'var(--primary-color)' }}>
                ${formatCOP(trackedOrder.total)}
              </strong>
            </div>
          </div>
        )}
      </div>
    </AccessibleModal>
  );
}
