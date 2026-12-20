import AccessibleModal from './AccessibleModal';
import { formatCOP } from '../utils/storeHelpers';

const TABS = [
  { id: 'privacidad', label: 'Privacidad (Ley 1581)' },
  { id: 'terminos', label: 'Términos y Condiciones' },
  { id: 'envios', label: 'Envíos y Garantías' }
];

export default function LegalModal({ isOpen, activeSection = 'privacidad', onChangeSection, onClose, storeSettings }) {
  const email = storeSettings?.contactEmail || 'velitasvans@gmail.com';
  const whatsapp = storeSettings?.whatsappNumber || '+573228575725';
  const shippingBogota = Number(storeSettings?.shippingBogota ?? 7000);
  const freeThreshold = Number(storeSettings?.shippingFreeThreshold ?? 50000);

  return (
    <AccessibleModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Políticas legales de Velitas Vanesa"
      zIndex={120}
      contentStyle={{ maxWidth: '640px' }}
    >
      <div className="modal-header" style={{ padding: '1.15rem 1.25rem' }}>
        <h2 style={{ fontSize: '1.2rem', margin: 0 }}>Información Legal y Políticas</h2>
        <button
          type="button"
          className="btn-close"
          onClick={onClose}
          aria-label="Cerrar políticas"
          style={{ fontSize: '1.4rem', lineHeight: 1, padding: '0.25rem 0.45rem' }}
        >
          &times;
        </button>
      </div>

      <div style={{ display: 'flex', gap: '0.4rem', padding: '0.75rem 1.25rem', borderBottom: '1px solid var(--border-color)', overflowX: 'auto', flexShrink: 0 }}>
        {TABS.map((tab) => {
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeSection(tab.id)}
              style={{
                padding: '0.45rem 0.85rem',
                borderRadius: '999px',
                border: `1px solid ${active ? 'var(--primary-color)' : 'var(--border-color)'}`,
                backgroundColor: active ? 'var(--primary-color)' : '#ffffff',
                color: active ? '#ffffff' : 'var(--text-main)',
                fontSize: '0.82rem',
                fontWeight: active ? 600 : 500,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div style={{ padding: '1.25rem', overflowY: 'auto', flex: 1, fontSize: '0.9rem', lineHeight: 1.65, color: '#374151', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        {activeSection === 'privacidad' && (
          <>
            <h3 style={{ fontSize: '1.05rem', color: '#1c1b1b', margin: 0 }}>Política de Tratamiento de Datos Personales</h3>
            <p style={{ margin: 0 }}>
              En cumplimiento de la <strong>Ley 1581 de 2012</strong> y el Decreto 1377 de 2013 de la República de Colombia, <strong>Velitas Vanesa</strong> informa que los datos personales suministrados voluntariamente al realizar un pedido, solicitar una cotización o suscribirse a avisos de disponibilidad (nombre, correo electrónico, teléfono y dirección de entrega) serán utilizados exclusivamente para:
            </p>
            <ul style={{ margin: 0, paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <li>Procesar, facturar, despachar y hacer seguimiento a tus pedidos y cotizaciones.</li>
              <li>Enviar notificaciones relacionadas con el estado de tu compra o disponibilidad de productos solicitados.</li>
              <li>Atender solicitudes de soporte, cambios, garantías o peticiones (PQR).</li>
            </ul>
            <p style={{ margin: 0 }}>
              No vendemos ni cedemos tus datos a terceros con fines publicitarios. Solo compartimos los datos estrictamente necesarios con las transportadoras para realizar la entrega.
            </p>
            <p style={{ margin: 0 }}>
              <strong>Derechos del titular (Habeas Data):</strong> Puedes conocer, actualizar, rectificar o solicitar la supresión de tus datos personales en cualquier momento escribiendo a <strong>{email}</strong> o al WhatsApp <strong>{whatsapp}</strong>.
            </p>
          </>
        )}

        {activeSection === 'terminos' && (
          <>
            <h3 style={{ fontSize: '1.05rem', color: '#1c1b1b', margin: 0 }}>Términos y Condiciones de Compra</h3>
            <p style={{ margin: 0 }}>
              Al realizar una compra en <strong>Velitas Vanesa</strong>, aceptas las siguientes condiciones aplicables a nuestros productos artesanales de cera de soja:
            </p>
            <ul style={{ margin: 0, paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <li><strong>Carácter artesanal:</strong> Cada vela se elabora a mano; pueden existir ligeras variaciones naturales en tono, textura o acabado propias de la cera de soja 100% natural.</li>
              <li><strong>Precios y moneda:</strong> Todos los precios están expresados en Pesos Colombianos (COP) e incluyen los impuestos aplicables.</li>
              <li><strong>Confirmación de pagos:</strong> Los pedidos pagados por Nequi, Daviplata o transferencia bancaria pasan a preparación una vez verificado el comprobante.</li>
              <li><strong>Pedidos bajo pedido / eventos:</strong> Los recordatorios personalizados y referencias bajo pedido requieren el tiempo de fabricación indicado en la ficha del producto y no admiten cancelación una vez iniciada su producción.</li>
            </ul>
          </>
        )}

        {activeSection === 'envios' && (
          <>
            <h3 style={{ fontSize: '1.05rem', color: '#1c1b1b', margin: 0 }}>Política de Envíos, Cambios y Garantías</h3>
            <ul style={{ margin: 0, paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <li>
                <strong>Bogotá y Sabana:</strong> Tarifa estándar de <strong>${formatCOP(shippingBogota)} COP</strong>.{' '}
                {freeThreshold > 0 && <>Envío <strong>gratis</strong> en compras superiores a <strong>${formatCOP(freeThreshold)} COP</strong>.</>}
              </li>
              <li>
                <strong>Envíos Nacionales (resto de Colombia):</strong> Despacho por transportadora aliada (Interrapidísimo / Servientrega / Coordinadora) con flete contra entrega y número de guía para rastreo.
              </li>
              <li>
                <strong>Garantía por daño en transporte:</strong> Si tu vela llega fracturada o dañada, escríbenos dentro de las <strong>48 horas</strong> siguientes a la entrega enviando foto del empaque y del producto al WhatsApp <strong>{whatsapp}</strong> para gestionar reposición sin costo adicional.
              </li>
              <li>
                <strong>Derecho de retracto (Ley 1480 de 2011):</strong> Para productos de línea (no personalizados), cuentas con hasta 5 días hábiles después de la entrega siempre que la vela esté sin encender, en su empaque original y en perfecto estado.
              </li>
            </ul>
          </>
        )}
      </div>

      <div style={{ padding: '0.9rem 1.25rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end' }}>
        <button type="button" className="btn-primary" onClick={onClose} style={{ padding: '0.55rem 1.35rem', fontSize: '0.9rem' }}>
          Entendido
        </button>
      </div>
    </AccessibleModal>
  );
}
