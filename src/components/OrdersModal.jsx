import Swal from 'sweetalert2';
import AccessibleModal from './AccessibleModal';
import { CartIcon, CloseIcon } from './StoreIcons';
import { formatCOP, isSafeHttpUrl, toDateSafe } from '../utils/storeHelpers';
import { downloadOrderReceiptPdf } from '../utils/pdfGenerators';

export default function OrdersModal({
  isOpen,
  onClose,
  loadingOrders,
  userOrders,
  storeConfig,
  uploadingProofOrderId,
  cancellingOrderId,
  onReorder,
  onUploadProof,
  onCancelOrder
}) {
  const validLoyaltyCount = (Array.isArray(userOrders) ? userOrders : []).filter(
    (o) => o && o.estado !== 'Cancelado'
  ).length;
  const loyaltyGoal = 5;
  const stampsInCycle = validLoyaltyCount > 0 && validLoyaltyCount % loyaltyGoal === 0
    ? loyaltyGoal
    : (validLoyaltyCount % loyaltyGoal);
  const rewardReady = validLoyaltyCount > 0 && stampsInCycle === loyaltyGoal;
  return (
    <AccessibleModal
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="orders-modal-title"
      contentStyle={{ maxWidth: '600px' }}
    >
      <div className="modal-header">
        <h2 id="orders-modal-title">Mis Pedidos</h2>
        <button type="button" className="btn-close" aria-label="Cerrar mis pedidos" onClick={onClose}>
          <CloseIcon />
        </button>
      </div>
      <div className="auth-body" style={{ padding: '1.5rem', maxHeight: '72dvh', overflowY: 'auto', textAlign: 'left' }}>
        {loadingOrders ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>Cargando pedidos...</div>
        ) : userOrders.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
            <CartIcon />
            <p style={{ marginTop: '1rem' }}>No tienes pedidos registrados.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Tarjeta de Fidelidad */}
            <div className="loyalty-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--primary-color)' }}>
                    🏆 Club Fidelidad Velitas Vanesa
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--brand-black)', marginTop: '0.15rem' }}>
                    {rewardReady
                      ? '🎉 ¡Completaste 5 pedidos! Reclama tu detalle especial por WhatsApp.'
                      : `Llevas ${stampsInCycle} de ${loyaltyGoal} pedidos para tu premio especial`}
                  </div>
                </div>
                <span style={{
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  padding: '0.22rem 0.6rem',
                  borderRadius: '999px',
                  backgroundColor: rewardReady ? '#dcfce7' : '#fff7ed',
                  color: rewardReady ? '#166534' : '#9a3412'
                }}>
                  {stampsInCycle}/{loyaltyGoal} sellos
                </span>
              </div>
              <div className="loyalty-stamps-row" aria-label={`${stampsInCycle} de ${loyaltyGoal} sellos acumulados`}>
                {Array.from({ length: loyaltyGoal }).map((_, idx) => {
                  const filled = idx < stampsInCycle;
                  return (
                    <span
                      key={idx}
                      className={`loyalty-stamp ${filled ? 'filled' : ''}`}
                      title={filled ? `Pedido #${idx + 1} completado` : `Sello ${idx + 1} pendiente`}
                    >
                      {filled ? '🕯️' : idx + 1}
                    </span>
                  );
                })}
              </div>
            </div>

            {userOrders.map((order) => (
              <div key={order.id} style={{ border: '1px solid var(--border-color)', borderRadius: '12px', padding: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <strong>Pedido #{order.id.slice(0, 8)}</strong>
                    <button
                      type="button"
                      aria-label={`Copiar código de seguimiento completo del pedido ${order.id.slice(0, 8)}`}
                      onClick={() => {
                        if (navigator.clipboard?.writeText) {
                          navigator.clipboard.writeText(order.id).then(() => {
                            Swal.fire({ icon: 'success', title: 'Código copiado', text: order.id, toast: true, position: 'top-end', showConfirmButton: false, timer: 2000 });
                          }).catch(() => window.prompt('Código completo de seguimiento:', order.id));
                        } else {
                          window.prompt('Código completo de seguimiento:', order.id);
                        }
                      }}
                      style={{ background: '#f3f4f6', border: '1px solid #d1d5db', borderRadius: '6px', padding: '0.2rem 0.5rem', fontSize: '0.75rem', color: '#374151', cursor: 'pointer' }}
                    >
                      📋 Copiar ID
                    </button>
                  </div>
                  <span className={`status-badge status-${(order.estado || 'pendiente').toLowerCase()}`} style={{ padding: '0.2rem 0.5rem', borderRadius: '99px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                    {order.estado || 'Pendiente'}
                  </span>
                </div>
                <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  Fecha: {toDateSafe(order.fecha)?.toLocaleString('es-CO') || 'N/A'}
                </p>
                {order.clienteDireccion && (
                  <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    <strong>Entregar en:</strong> {order.clienteDireccion} {order.clienteTelefono ? `(Tel: ${order.clienteTelefono})` : ''}
                  </p>
                )}
                {(order.transportadora || order.guiaEnvio || order.guia || isSafeHttpUrl(order.linkRastreo)) && (
                  <div style={{ margin: '0 0 0.75rem 0', padding: '0.6rem 0.75rem', backgroundColor: '#faf8f6', borderRadius: '8px', border: '1px dashed #d1d5db', fontSize: '0.85rem' }}>
                    {order.transportadora && <div><strong>🚚 Transportadora:</strong> {order.transportadora}</div>}
                    {(order.guiaEnvio || order.guia) && <div><strong>📍 Guía:</strong> {order.guiaEnvio || order.guia}</div>}
                    {isSafeHttpUrl(order.linkRastreo) && (
                      <a href={order.linkRastreo} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary-color)', fontWeight: 'bold', display: 'inline-block', marginTop: '0.25rem' }}>
                        Rastrear envío &rarr;
                      </a>
                    )}
                  </div>
                )}
                <ul style={{ margin: '0 0 0.5rem 0', paddingLeft: '1.5rem', fontSize: '0.9rem' }}>
                  {(Array.isArray(order.items) ? order.items : []).filter((it) => it && typeof it === 'object').map((item, idx) => (
                    <li key={idx}>
                      {item.nombre || 'Producto'} (x{item.quantity || item.cantidad || 1})
                    </li>
                  ))}
                </ul>
                {order.dedicatoria && (order.dedicatoria.para || order.dedicatoria.mensaje || order.dedicatoria.de) && (
                  <p style={{ margin: '0.5rem 0', padding: '0.55rem 0.75rem', backgroundColor: '#fdf2f8', border: '1px dashed #f9a8d4', borderRadius: '8px', fontSize: '0.83rem', color: '#831843' }}>
                    <strong>💌 Dedicatoria ({order.dedicatoria.para || 'Especial'}):</strong> “{order.dedicatoria.mensaje || ''}” {order.dedicatoria.de ? `— ${order.dedicatoria.de}` : ''}
                  </p>
                )}
                {order.notaPedido && (
                  <p style={{ margin: '0.5rem 0', padding: '0.5rem 0.75rem', backgroundColor: '#fff7ed', borderRadius: '8px', fontSize: '0.84rem', color: '#9a3412' }}>
                    <strong>🎁 Nota:</strong> {order.notaPedido}
                  </p>
                )}
                {isSafeHttpUrl(order.comprobanteUrl) && (
                  <div style={{ margin: '0.5rem 0', fontSize: '0.84rem' }}>
                    <a href={order.comprobanteUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#047857', fontWeight: 600 }}>
                      🧾 Ver comprobante de pago adjunto &rarr;
                    </a>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                    Total: ${formatCOP(order.total)}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => downloadOrderReceiptPdf(order, storeConfig)}
                      style={{ padding: '0.4rem 0.8rem', backgroundColor: '#f3f4f6', color: '#1f2937', border: '1px solid #d1d5db', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.82rem' }}
                    >
                      🧾 Recibo PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => onReorder(order)}
                      style={{ padding: '0.4rem 0.8rem', backgroundColor: '#fff7ed', color: '#9a3412', border: '1px solid #fed7aa', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.82rem' }}
                    >
                      🔄 Volver a pedir
                    </button>
                    {order.estado === 'Pendiente' && order.metodoPago !== 'Contra Entrega' && !isSafeHttpUrl(order.comprobanteUrl) && (
                      <label style={{ padding: '0.4rem 0.8rem', backgroundColor: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', borderRadius: '6px', cursor: uploadingProofOrderId === order.id ? 'wait' : 'pointer', fontWeight: 'bold', fontSize: '0.82rem' }}>
                        {uploadingProofOrderId === order.id ? 'Subiendo...' : '🧾 Subir comprobante'}
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          disabled={uploadingProofOrderId === order.id}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) onUploadProof(order.id, f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    )}
                    {order.estado === 'Pendiente' && (
                      <button
                        type="button"
                        disabled={cancellingOrderId === order.id}
                        onClick={() => onCancelOrder(order.id)}
                        style={{ padding: '0.4rem 0.8rem', backgroundColor: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5', borderRadius: '6px', cursor: cancellingOrderId === order.id ? 'wait' : 'pointer', fontWeight: 'bold', fontSize: '0.85rem', opacity: cancellingOrderId === order.id ? 0.6 : 1 }}
                      >
                        {cancellingOrderId === order.id ? 'Cancelando...' : 'Cancelar Pedido'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AccessibleModal>
  );
}
