import Swal from 'sweetalert2';
import AccessibleModal from './AccessibleModal';
import { CartIcon, CloseIcon, FlameIcon, ArrowRightIcon } from './StoreIcons';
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
      contentStyle={{ maxWidth: '620px', backgroundColor: 'var(--store-card)', border: '1px solid var(--store-hairline)', borderRadius: '16px' }}
    >
      <div className="modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--store-hairline)' }}>
        <h2 id="orders-modal-title" style={{ margin: 0, fontFamily: 'Playfair Display, Georgia, serif', fontSize: '22px', fontWeight: 400, color: 'var(--store-text)' }}>
          Mis pedidos
        </h2>
        <button type="button" className="icon-btn" aria-label="Cerrar mis pedidos" onClick={onClose}>
          <CloseIcon size={18} />
        </button>
      </div>
      <div className="auth-body" style={{ padding: '20px', maxHeight: '72dvh', overflowY: 'auto', textAlign: 'left' }}>
        {loadingOrders ? (
          <div style={{ textAlign: 'center', padding: '32px', color: 'var(--store-text-muted)', fontSize: '14px' }}>Cargando pedidos...</div>
        ) : userOrders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--store-text-muted)' }}>
            <CartIcon size={20} />
            <p style={{ marginTop: '12px', fontSize: '14px' }}>No tienes pedidos registrados.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Tarjeta de Fidelidad */}
            <div
              className="loyalty-card"
              style={{
                background: 'var(--store-raised)',
                border: '1px solid var(--store-hairline)',
                borderRadius: '12px',
                padding: '16px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                <div>
                  <div className="section-kicker" style={{ marginBottom: '2px' }}>
                    <span className="wax-dot" aria-hidden="true" />
                    Club fidelidad Velitas Vanesa
                  </div>
                  <div style={{ fontWeight: 500, fontSize: '14px', color: 'var(--store-text)' }}>
                    {rewardReady
                      ? 'Completaste 5 pedidos. Reclama tu detalle especial por WhatsApp.'
                      : `Llevas ${stampsInCycle} de ${loyaltyGoal} pedidos para tu detalle especial`}
                  </div>
                </div>
                <span className="tabular-nums" style={{
                  fontSize: '12px',
                  fontWeight: 500,
                  padding: '4px 10px',
                  borderRadius: '6px',
                  backgroundColor: 'var(--store-card)',
                  border: '1px solid var(--store-hairline)',
                  color: rewardReady ? '#16a34a' : 'var(--primary-color)'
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
                      className={`loyalty-stamp tabular-nums ${filled ? 'filled' : ''}`}
                      style={{
                        borderRadius: '8px',
                        border: filled ? '1px solid var(--primary-color)' : '1px dashed var(--store-hairline)',
                        backgroundColor: 'var(--store-card)',
                        color: filled ? 'var(--primary-color)' : 'var(--store-text-muted)',
                        boxShadow: 'none'
                      }}
                      title={filled ? `Pedido #${idx + 1} completado` : `Sello ${idx + 1} pendiente`}
                    >
                      {filled ? <FlameIcon size={16} /> : idx + 1}
                    </span>
                  );
                })}
              </div>
            </div>

            {userOrders.map((order) => (
              <div key={order.id} style={{ border: '1px solid var(--store-hairline)', borderRadius: '12px', padding: '16px', backgroundColor: 'var(--store-bg)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <strong className="tabular-nums" style={{ fontWeight: 500, fontSize: '15px', color: 'var(--store-text)' }}>
                      Pedido #{order.id.slice(0, 8)}
                    </strong>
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
                      className="btn-secondary"
                      style={{ minHeight: '26px', padding: '0 8px', fontSize: '12px', borderRadius: '6px' }}
                    >
                      Copiar ID
                    </button>
                  </div>
                  <span style={{ padding: '2px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: 500, backgroundColor: 'var(--store-raised)', color: 'var(--store-text)' }}>
                    {order.estado || 'Pendiente'}
                  </span>
                </div>
                <p className="tabular-nums" style={{ margin: '0 0 6px 0', fontSize: '13px', color: 'var(--store-text-muted)' }}>
                  Fecha: {toDateSafe(order.fecha)?.toLocaleString('es-CO') || 'N/A'}
                </p>
                {order.clienteDireccion && (
                  <p style={{ margin: '0 0 8px 0', fontSize: '13px', color: 'var(--store-text-secondary)' }}>
                    <strong style={{ fontWeight: 500 }}>Entregar en:</strong> {order.clienteDireccion} {order.clienteTelefono ? `(Tel: ${order.clienteTelefono})` : ''}
                  </p>
                )}
                {(order.transportadora || order.guiaEnvio || order.guia || isSafeHttpUrl(order.linkRastreo)) && (
                  <div style={{ margin: '0 0 10px 0', padding: '10px 12px', backgroundColor: 'var(--store-card)', borderRadius: '8px', border: '1px solid var(--store-hairline)', fontSize: '13px', color: 'var(--store-text-secondary)' }}>
                    {order.transportadora && <div><strong style={{ fontWeight: 500, color: 'var(--store-text)' }}>Transportadora:</strong> {order.transportadora}</div>}
                    {(order.guiaEnvio || order.guia) && <div className="tabular-nums"><strong style={{ fontWeight: 500, color: 'var(--store-text)' }}>Guía:</strong> {order.guiaEnvio || order.guia}</div>}
                    {isSafeHttpUrl(order.linkRastreo) && (
                      <a href={order.linkRastreo} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary-color)', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '6px' }}>
                        <span>Rastrear envío</span>
                        <ArrowRightIcon size={14} />
                      </a>
                    )}
                  </div>
                )}
                <ul style={{ margin: '0 0 8px 0', paddingLeft: '18px', fontSize: '13px', color: 'var(--store-text)', lineHeight: 1.6 }}>
                  {(Array.isArray(order.items) ? order.items : []).filter((it) => it && typeof it === 'object').map((item, idx) => (
                    <li key={idx}>
                      {item.nombre || 'Producto'} (x{item.quantity || item.cantidad || 1})
                    </li>
                  ))}
                </ul>
                {order.dedicatoria && (order.dedicatoria.para || order.dedicatoria.mensaje || order.dedicatoria.de) && (
                  <p style={{ margin: '8px 0', padding: '8px 12px', backgroundColor: 'var(--store-card)', border: '1px solid var(--store-hairline)', borderRadius: '8px', fontSize: '13px', color: 'var(--store-text-secondary)' }}>
                    <strong style={{ fontWeight: 500, color: 'var(--store-text)' }}>Dedicatoria ({order.dedicatoria.para || 'Especial'}):</strong> “{order.dedicatoria.mensaje || ''}” {order.dedicatoria.de ? `— ${order.dedicatoria.de}` : ''}
                  </p>
                )}
                {order.notaPedido && (
                  <p style={{ margin: '8px 0', padding: '8px 12px', backgroundColor: 'var(--store-card)', border: '1px solid var(--store-hairline)', borderRadius: '8px', fontSize: '13px', color: 'var(--store-text-secondary)' }}>
                    <strong style={{ fontWeight: 500, color: 'var(--store-text)' }}>Nota:</strong> {order.notaPedido}
                  </p>
                )}
                {isSafeHttpUrl(order.comprobanteUrl) && (
                  <div style={{ margin: '8px 0', fontSize: '13px' }}>
                    <a href={order.comprobanteUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary-color)', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <span>Ver comprobante de pago</span>
                      <ArrowRightIcon size={14} />
                    </a>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', borderTop: '1px solid var(--store-hairline)', paddingTop: '12px', flexWrap: 'wrap', gap: '8px' }}>
                  <div className="tabular-nums" style={{ fontWeight: 500, fontSize: '15px', color: 'var(--store-text)' }}>
                    Total: ${formatCOP(order.total)}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => downloadOrderReceiptPdf(order, storeConfig)}
                      className="btn-secondary"
                      style={{ minHeight: '32px', padding: '0 10px', fontSize: '12px' }}
                    >
                      Recibo PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => onReorder(order)}
                      className="btn-secondary"
                      style={{ minHeight: '32px', padding: '0 10px', fontSize: '12px', borderColor: 'var(--primary-color)', color: 'var(--primary-color)' }}
                    >
                      Volver a pedir
                    </button>
                    {order.estado === 'Pendiente' && order.metodoPago !== 'Contra Entrega' && !isSafeHttpUrl(order.comprobanteUrl) && (
                      <label
                        className="btn-secondary"
                        style={{ minHeight: '32px', padding: '0 10px', fontSize: '12px', cursor: uploadingProofOrderId === order.id ? 'wait' : 'pointer' }}
                      >
                        {uploadingProofOrderId === order.id ? 'Subiendo...' : 'Subir comprobante'}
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
                        className="btn-secondary"
                        style={{ minHeight: '32px', padding: '0 10px', fontSize: '12px', color: '#dc2626', borderColor: 'rgba(220, 38, 38, 0.28)', opacity: cancellingOrderId === order.id ? 0.6 : 1 }}
                      >
                        {cancellingOrderId === order.id ? 'Cancelando...' : 'Cancelar'}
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
