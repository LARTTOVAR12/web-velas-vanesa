import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import Swal from 'sweetalert2';
import { formatCOP, normalizeVolumeTiers } from './utils/storeHelpers';
import { isValidGa4Id, isValidMetaPixelId } from './utils/analytics';

const SaveIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
);

const DEFAULT_CONFIG = {
  topBannerText: 'Envío gratis en pedidos superiores a $50.000',
  whatsappNumber: '+573228575725',
  instagramUrl: 'https://instagram.com/velitas_vans',
  contactEmail: 'velitasvans@gmail.com',
  vacationMode: false,
  shippingBogota: 7000,
  shippingFreeThreshold: 50000,
  nequiNumber: '',
  daviplataNumber: '',
  bankAccountInfo: '',
  specialNoticeEnabled: false,
  specialNoticeText: '',
  specialNoticeType: 'info',
  volumeDiscountEnabled: false,
  volumeTiers: [
    { minQty: 6, percent: 10 },
    { minQty: 12, percent: 15 }
  ],
  gaMeasurementId: '',
  metaPixelId: ''
};

export default function SettingsAdmin() {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [activeCard, setActiveCard] = useState('general');
  const [hasChanges, setHasChanges] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const docRef = doc(db, "storeConfig", "general");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setConfig(prev => ({ ...prev, ...docSnap.data() }));
        }
      } catch (error) {
        console.error("Error fetching config:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setHasChanges(true);
    setConfig(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (type === 'number' ? (value === '' ? '' : Number(value)) : value)
    }));
  };

  const handleTierChange = (idx, field, value) => {
    setHasChanges(true);
    setConfig((prev) => {
      const tiers = Array.isArray(prev.volumeTiers) ? [...prev.volumeTiers] : [];
      tiers[idx] = { ...tiers[idx], [field]: value === '' ? '' : Number(value) };
      return { ...prev, volumeTiers: tiers };
    });
  };

  const handleAddTier = () => {
    setHasChanges(true);
    setConfig((prev) => {
      const tiers = Array.isArray(prev.volumeTiers) ? [...prev.volumeTiers] : [];
      if (tiers.length >= 5) return prev;
      const lastQty = tiers.length > 0 ? Number(tiers[tiers.length - 1].minQty || 6) : 3;
      const lastPct = tiers.length > 0 ? Number(tiers[tiers.length - 1].percent || 10) : 5;
      return { ...prev, volumeTiers: [...tiers, { minQty: lastQty + 6, percent: Math.min(50, lastPct + 5) }] };
    });
  };

  const handleRemoveTier = (idx) => {
    setHasChanges(true);
    setConfig((prev) => ({
      ...prev,
      volumeTiers: (Array.isArray(prev.volumeTiers) ? prev.volumeTiers : []).filter((_, i) => i !== idx)
    }));
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();

    const cleanGa = String(config.gaMeasurementId || '').trim();
    const cleanPixel = String(config.metaPixelId || '').trim();
    if (cleanGa && !isValidGa4Id(cleanGa)) {
      setActiveCard('analytics');
      Swal.fire('ID de Google Analytics inválido', 'Debe tener el formato G-XXXXXXXXXX (ej: G-1A2B3C4D5E).', 'warning');
      return;
    }
    if (cleanPixel && !isValidMetaPixelId(cleanPixel)) {
      setActiveCard('analytics');
      Swal.fire('ID de Meta Pixel inválido', 'Debe contener solo números (entre 8 y 20 dígitos).', 'warning');
      return;
    }

    setSaving(true);
    try {
      const cleanTiers = normalizeVolumeTiers(config.volumeTiers);
      const validNoticeType = ['info', 'warning', 'promo'].includes(config.specialNoticeType)
        ? config.specialNoticeType
        : 'info';

      const normalizedConfig = {
        topBannerText: String(config.topBannerText || '').trim().slice(0, 300),
        whatsappNumber: String(config.whatsappNumber || '').trim().slice(0, 40),
        instagramUrl: String(config.instagramUrl || '').trim().slice(0, 2048),
        contactEmail: String(config.contactEmail || '').trim().slice(0, 254),
        vacationMode: Boolean(config.vacationMode),
        shippingBogota: Math.max(0, Number(config.shippingBogota) || 0),
        shippingFreeThreshold: Math.max(0, Number(config.shippingFreeThreshold) || 0),
        nequiNumber: String(config.nequiNumber || '').trim().slice(0, 40),
        daviplataNumber: String(config.daviplataNumber || '').trim().slice(0, 40),
        bankAccountInfo: String(config.bankAccountInfo || '').trim().slice(0, 300),
        specialNoticeEnabled: Boolean(config.specialNoticeEnabled),
        specialNoticeText: String(config.specialNoticeText || '').trim().slice(0, 400),
        specialNoticeType: validNoticeType,
        volumeDiscountEnabled: Boolean(config.volumeDiscountEnabled && cleanTiers.length > 0),
        volumeTiers: cleanTiers,
        gaMeasurementId: cleanGa,
        metaPixelId: cleanPixel
      };
      await setDoc(doc(db, "storeConfig", "general"), normalizedConfig);
      setConfig(normalizedConfig);
      setHasChanges(false);
      Swal.fire({
        icon: 'success',
        title: 'Configuración guardada',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 2600
      });
    } catch (error) {
      console.error("Error saving config:", error);
      Swal.fire('Error', 'No se pudo guardar la configuración', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>Cargando configuración...</div>;
  }

  const activeTiersCount = normalizeVolumeTiers(config.volumeTiers).length;
  const analyticsCount = (config.gaMeasurementId ? 1 : 0) + (config.metaPixelId ? 1 : 0);

  const cards = [
    {
      id: 'general',
      icon: '🏪',
      title: 'General y Contacto',
      summary: config.whatsappNumber || 'Banner y redes',
      badge: 'Activo',
      badgeBg: '#f3f4f6',
      badgeColor: '#374151'
    },
    {
      id: 'shipping',
      icon: '🚚',
      title: 'Envíos y Pagos',
      summary: `Bogotá $${formatCOP(config.shippingBogota)}`,
      badge: config.shippingFreeThreshold > 0 ? `Gratis ≥$${formatCOP(config.shippingFreeThreshold)}` : 'Tarifa fija',
      badgeBg: '#eff6ff',
      badgeColor: '#1e40af'
    },
    {
      id: 'volume',
      icon: '🏷️',
      title: 'Desc. por Volumen',
      summary: config.volumeDiscountEnabled ? `${activeTiersCount} ${activeTiersCount === 1 ? 'nivel' : 'niveles'}` : 'Desactivado',
      badge: config.volumeDiscountEnabled ? 'Activo' : 'Inactivo',
      badgeBg: config.volumeDiscountEnabled ? '#dcfce7' : '#f3f4f6',
      badgeColor: config.volumeDiscountEnabled ? '#166534' : '#6b7280'
    },
    {
      id: 'notice',
      icon: '📅',
      title: 'Fechas Pico / Avisos',
      summary: config.specialNoticeEnabled ? 'Visible en tienda' : 'Sin aviso especial',
      badge: config.specialNoticeEnabled ? 'Activo' : 'Inactivo',
      badgeBg: config.specialNoticeEnabled ? '#fef3c7' : '#f3f4f6',
      badgeColor: config.specialNoticeEnabled ? '#92400e' : '#6b7280'
    },
    {
      id: 'analytics',
      icon: '📊',
      title: 'Analítica y Pixel',
      summary: analyticsCount > 0 ? `${analyticsCount}/2 conectados` : 'GA4 y Meta Pixel',
      badge: analyticsCount > 0 ? 'Conectado' : 'Opcional',
      badgeBg: analyticsCount > 0 ? '#dcfce7' : '#f3f4f6',
      badgeColor: analyticsCount > 0 ? '#166534' : '#6b7280'
    },
    {
      id: 'status',
      icon: config.vacationMode ? '⏸️' : '✅',
      title: 'Estado de Tienda',
      summary: config.vacationMode ? 'Pedidos pausados' : 'Recibiendo pedidos',
      badge: config.vacationMode ? 'En Pausa' : 'Abierta',
      badgeBg: config.vacationMode ? '#fee2e2' : '#dcfce7',
      badgeColor: config.vacationMode ? '#991b1b' : '#166534'
    }
  ];

  return (
    <>
      <div className="main-header" style={{ marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1>Ajustes de Tienda</h1>
          <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.88rem', color: '#6b7280' }}>
            Selecciona una tarjeta para editar esa sección sin desplazarte.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="btn-primary"
          disabled={saving}
          style={{ padding: '0.65rem 1.3rem', opacity: saving ? 0.7 : 1 }}
        >
          <SaveIcon />
          {saving ? 'Guardando...' : (hasChanges ? 'Guardar Cambios *' : 'Guardar Configuración')}
        </button>
      </div>

      {/* Selector visual por tarjetas */}
      <div className="settings-cards-grid" role="tablist" aria-label="Secciones de ajustes">
        {cards.map((card) => {
          const isActive = activeCard === card.id;
          return (
            <button
              key={card.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveCard(card.id)}
              className={`settings-selector-card ${isActive ? 'active' : ''}`}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '0.4rem' }}>
                <span style={{ fontSize: '1.2rem', lineHeight: 1 }} aria-hidden="true">{card.icon}</span>
                <span style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  padding: '0.18rem 0.5rem',
                  borderRadius: '999px',
                  backgroundColor: card.badgeBg,
                  color: card.badgeColor,
                  whiteSpace: 'nowrap'
                }}>
                  {card.badge}
                </span>
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1f2937', textAlign: 'left', marginTop: '0.35rem' }}>
                {card.title}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#6b7280', textAlign: 'left', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%' }}>
                {card.summary}
              </div>
            </button>
          );
        })}
      </div>

      {/* Panel de edición de la tarjeta seleccionada */}
      <form onSubmit={handleSave} className="settings-editor-card">
        {activeCard === 'general' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '0.65rem' }}>
              <h2 style={{ fontSize: '1.15rem', margin: 0, color: '#1f2937' }}>🏪 General, Banner y Contacto</h2>
            </div>

            <div className="form-group">
              <label>Texto del Banner Superior (franja negra superior)</label>
              <input
                type="text"
                name="topBannerText"
                value={config.topBannerText}
                onChange={handleChange}
                placeholder="Ej: Envíos gratis en pedidos superiores a $50.000"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Número de WhatsApp</label>
                <input
                  type="text"
                  name="whatsappNumber"
                  value={config.whatsappNumber}
                  onChange={handleChange}
                  placeholder="+573001234567"
                />
              </div>
              <div className="form-group">
                <label>Correo de Contacto Público</label>
                <input
                  type="email"
                  name="contactEmail"
                  value={config.contactEmail}
                  onChange={handleChange}
                  placeholder="contacto@empresa.com"
                />
              </div>
            </div>

            <div className="form-group">
              <label>Enlace de Instagram</label>
              <input
                type="url"
                name="instagramUrl"
                value={config.instagramUrl}
                onChange={handleChange}
                placeholder="https://instagram.com/tu_cuenta"
              />
            </div>
          </div>
        )}

        {activeCard === 'shipping' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '0.65rem' }}>
              <h2 style={{ fontSize: '1.15rem', margin: 0, color: '#1f2937' }}>🚚 Tarifas de Envío y Datos de Pago</h2>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Tarifa a Bogotá y Sabana ($)</label>
                <input
                  type="number"
                  name="shippingBogota"
                  min="0"
                  step="100"
                  value={config.shippingBogota}
                  onChange={handleChange}
                  placeholder="Ej: 7000"
                />
                <p style={{ fontSize: '0.78rem', color: '#6b7280', margin: 0 }}>El envío nacional se cobra Contra Entrega.</p>
              </div>
              <div className="form-group">
                <label>Umbral de Envío Gratis ($)</label>
                <input
                  type="number"
                  name="shippingFreeThreshold"
                  min="0"
                  step="1000"
                  value={config.shippingFreeThreshold}
                  onChange={handleChange}
                  placeholder="Ej: 50000"
                />
                <p style={{ fontSize: '0.78rem', color: '#6b7280', margin: 0 }}>Compras desde este monto tienen envío gratis.</p>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Número de Nequi</label>
                <input
                  type="text"
                  name="nequiNumber"
                  value={config.nequiNumber || ''}
                  onChange={handleChange}
                  placeholder="Ej: 322 857 5725"
                />
              </div>
              <div className="form-group">
                <label>Número de Daviplata</label>
                <input
                  type="text"
                  name="daviplataNumber"
                  value={config.daviplataNumber || ''}
                  onChange={handleChange}
                  placeholder="Ej: 322 857 5725"
                />
              </div>
            </div>

            <div className="form-group">
              <label>Cuenta Bancaria / Llave Bre-B / Titular</label>
              <input
                type="text"
                name="bankAccountInfo"
                value={config.bankAccountInfo || ''}
                onChange={handleChange}
                placeholder="Ej: Bancolombia Ahorros 123-456789-00 — Titular: Vanesa..."
              />
            </div>
          </div>
        )}

        {activeCard === 'volume' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '0.65rem' }}>
              <h2 style={{ fontSize: '1.15rem', margin: 0, color: '#1f2937' }}>🏷️ Descuentos Automáticos por Volumen</h2>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer', fontWeight: 600, color: '#374151', fontSize: '0.92rem', backgroundColor: config.volumeDiscountEnabled ? '#ecfdf5' : '#f9fafb', padding: '0.85rem 1rem', borderRadius: '10px', border: `1px solid ${config.volumeDiscountEnabled ? '#a7f3d0' : '#e5e7eb'}` }}>
              <input
                type="checkbox"
                name="volumeDiscountEnabled"
                checked={Boolean(config.volumeDiscountEnabled)}
                onChange={handleChange}
                style={{ width: '1.15rem', height: '1.15rem', accentColor: '#9a6234', cursor: 'pointer' }}
              />
              Activar descuento automático por cantidad de velas en el carrito
            </label>

            {config.volumeDiscountEnabled ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', backgroundColor: '#faf8f6', padding: '1rem', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                {(Array.isArray(config.volumeTiers) ? config.volumeTiers : []).map((tier, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.85rem', color: '#4b5563' }}>Desde</span>
                    <input
                      type="number"
                      min="2"
                      max="500"
                      value={tier.minQty}
                      onChange={(e) => handleTierChange(idx, 'minQty', e.target.value)}
                      style={{ width: '76px', padding: '0.45rem 0.6rem', borderRadius: '6px', border: '1px solid #d1d5db' }}
                      aria-label="Cantidad mínima"
                    />
                    <span style={{ fontSize: '0.85rem', color: '#4b5563' }}>unidades →</span>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      step="0.5"
                      value={tier.percent}
                      onChange={(e) => handleTierChange(idx, 'percent', e.target.value)}
                      style={{ width: '76px', padding: '0.45rem 0.6rem', borderRadius: '6px', border: '1px solid #d1d5db' }}
                      aria-label="Porcentaje de descuento"
                    />
                    <span style={{ fontSize: '0.85rem', color: '#4b5563' }}>% dto.</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTier(idx)}
                      className="btn-secondary"
                      style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem', color: '#b91c1c' }}
                    >
                      Quitar
                    </button>
                  </div>
                ))}
                {(Array.isArray(config.volumeTiers) ? config.volumeTiers.length : 0) < 5 && (
                  <div>
                    <button type="button" onClick={handleAddTier} className="btn-secondary" style={{ fontSize: '0.82rem', padding: '0.4rem 0.85rem' }}>
                      + Agregar nivel
                    </button>
                  </div>
                )}
                <p style={{ fontSize: '0.78rem', color: '#6b7280', margin: 0 }}>
                  El carrito mostrará automáticamente cuántas velas faltan para desbloquear el siguiente nivel (máximo 50%).
                </p>
              </div>
            ) : (
              <p style={{ fontSize: '0.86rem', color: '#6b7280', margin: 0 }}>
                Ideal para incentivar compras de regalos o recordatorios (ej. 6+ velas con 10% dto., 12+ velas con 15% dto.).
              </p>
            )}
          </div>
        )}

        {activeCard === 'notice' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '0.65rem' }}>
              <h2 style={{ fontSize: '1.15rem', margin: 0, color: '#1f2937' }}>📅 Aviso de Fechas Pico / Tiempos de Entrega</h2>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer', fontWeight: 600, color: '#374151', fontSize: '0.92rem', backgroundColor: config.specialNoticeEnabled ? '#fffbeb' : '#f9fafb', padding: '0.85rem 1rem', borderRadius: '10px', border: `1px solid ${config.specialNoticeEnabled ? '#fcd34d' : '#e5e7eb'}` }}>
              <input
                type="checkbox"
                name="specialNoticeEnabled"
                checked={Boolean(config.specialNoticeEnabled)}
                onChange={handleChange}
                style={{ width: '1.15rem', height: '1.15rem', accentColor: '#9a6234', cursor: 'pointer' }}
              />
              Mostrar aviso destacado debajo del menú y en el carrito
            </label>

            <div className="form-group">
              <label>Estilo visual del aviso</label>
              <select
                name="specialNoticeType"
                value={config.specialNoticeType || 'info'}
                onChange={handleChange}
                style={{ padding: '0.65rem 0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', backgroundColor: 'white' }}
              >
                <option value="info">Informativo (azul — tiempos de entrega / novedades)</option>
                <option value="warning">Temporada alta (ámbar — fechas pico / alta demanda)</option>
                <option value="promo">Promoción especial (verde — campañas y regalos)</option>
              </select>
            </div>

            <div className="form-group">
              <label>Mensaje del aviso</label>
              <textarea
                name="specialNoticeText"
                rows={3}
                maxLength={400}
                value={config.specialNoticeText || ''}
                onChange={handleChange}
                placeholder="Ej: Temporada Día de la Madre — pedidos personalizados requieren 5 días hábiles de anticipación."
              />
            </div>
          </div>
        )}

        {activeCard === 'analytics' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '0.65rem' }}>
              <h2 style={{ fontSize: '1.15rem', margin: 0, color: '#1f2937' }}>📊 Analítica y Seguimiento</h2>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Google Analytics 4 (ID de medición)</label>
                <input
                  type="text"
                  name="gaMeasurementId"
                  value={config.gaMeasurementId || ''}
                  onChange={handleChange}
                  placeholder="Ej: G-XXXXXXXXXX"
                />
              </div>
              <div className="form-group">
                <label>Meta Pixel ID (Instagram / Facebook)</label>
                <input
                  type="text"
                  name="metaPixelId"
                  value={config.metaPixelId || ''}
                  onChange={handleChange}
                  placeholder="Ej: 123456789012345"
                />
              </div>
            </div>

            <p style={{ fontSize: '0.84rem', color: '#6b7280', margin: 0, lineHeight: 1.5 }}>
              Déjalos vacíos si aún no los utilizas. Cuando pegues tu ID y guardes, la tienda enviará automáticamente vistas de producto, productos añadidos al carrito, inicios de compra, pedidos y solicitudes de cotización/stock.
            </p>
          </div>
        )}

        {activeCard === 'status' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '0.65rem' }}>
              <h2 style={{ fontSize: '1.15rem', margin: 0, color: '#1f2937' }}>⚙️ Estado de la Tienda</h2>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', backgroundColor: config.vacationMode ? '#fee2e2' : '#ecfdf5', padding: '1rem', borderRadius: '10px', border: config.vacationMode ? '1px solid #f87171' : '1px solid #a7f3d0', transition: 'all 0.25s' }}>
              <input
                type="checkbox"
                id="vacationMode"
                name="vacationMode"
                checked={config.vacationMode}
                onChange={handleChange}
                style={{ width: '1.25rem', height: '1.25rem', accentColor: '#ba1a1a', cursor: 'pointer' }}
              />
              <label htmlFor="vacationMode" style={{ fontWeight: 700, color: config.vacationMode ? '#991b1b' : '#065f46', cursor: 'pointer', margin: 0, flex: 1 }}>
                {config.vacationMode ? 'Modo Mantenimiento / Vacaciones ACTIVO' : 'Activar Modo Mantenimiento / Vacaciones'}
              </label>
            </div>

            <p style={{ fontSize: '0.86rem', color: '#6b7280', margin: 0, lineHeight: 1.5 }}>
              Si lo activas, los clientes podrán ver el catálogo pero el carrito y el checkout quedarán pausados temporalmente con un aviso rojo en la parte superior.
            </p>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.75rem', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #f3f4f6' }}>
          {hasChanges && (
            <span style={{ fontSize: '0.82rem', color: '#b45309', fontWeight: 600 }}>
              Tienes cambios sin guardar
            </span>
          )}
          <button
            type="submit"
            className="btn-primary"
            disabled={saving}
            style={{ opacity: saving ? 0.7 : 1 }}
          >
            <SaveIcon />
            {saving ? 'Guardando...' : 'Guardar Configuración'}
          </button>
        </div>
      </form>
    </>
  );
}
