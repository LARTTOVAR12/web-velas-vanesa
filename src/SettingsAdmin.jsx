import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import Swal from 'sweetalert2';
import { normalizeVolumeTiers } from './utils/storeHelpers';
import { isValidGa4Id, isValidMetaPixelId } from './utils/analytics';

const SaveIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
);

export default function SettingsAdmin() {
  const [config, setConfig] = useState({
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
  });
  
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
    setConfig(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (type === 'number' ? (value === '' ? '' : Number(value)) : value)
    }));
  };

  const handleTierChange = (idx, field, value) => {
    setConfig((prev) => {
      const tiers = Array.isArray(prev.volumeTiers) ? [...prev.volumeTiers] : [];
      tiers[idx] = { ...tiers[idx], [field]: value === '' ? '' : Number(value) };
      return { ...prev, volumeTiers: tiers };
    });
  };

  const handleAddTier = () => {
    setConfig((prev) => {
      const tiers = Array.isArray(prev.volumeTiers) ? [...prev.volumeTiers] : [];
      if (tiers.length >= 5) return prev;
      const lastQty = tiers.length > 0 ? Number(tiers[tiers.length - 1].minQty || 6) : 3;
      const lastPct = tiers.length > 0 ? Number(tiers[tiers.length - 1].percent || 10) : 5;
      return { ...prev, volumeTiers: [...tiers, { minQty: lastQty + 6, percent: Math.min(50, lastPct + 5) }] };
    });
  };

  const handleRemoveTier = (idx) => {
    setConfig((prev) => ({
      ...prev,
      volumeTiers: (Array.isArray(prev.volumeTiers) ? prev.volumeTiers : []).filter((_, i) => i !== idx)
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    const cleanGa = String(config.gaMeasurementId || '').trim();
    const cleanPixel = String(config.metaPixelId || '').trim();
    if (cleanGa && !isValidGa4Id(cleanGa)) {
      Swal.fire('ID de Google Analytics inválido', 'Debe tener el formato G-XXXXXXXXXX (ej: G-1A2B3C4D5E).', 'warning');
      return;
    }
    if (cleanPixel && !isValidMetaPixelId(cleanPixel)) {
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
      Swal.fire({
        icon: 'success',
        title: 'Configuración guardada',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000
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

  return (
    <>
      <div className="main-header">
        <h1>Ajustes de Tienda</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1.5rem' }}>
        
        <form onSubmit={handleSave} style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Banner Top */}
            <div className="form-group">
              <label>Texto del Banner Superior (Anuncio)</label>
              <input
                type="text"
                name="topBannerText"
                value={config.topBannerText}
                onChange={handleChange}
                placeholder="Ej: Envíos gratis por compras..."
              />
              <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>Este texto aparece en la franja negra más alta de la tienda pública.</p>
            </div>

            {/* Redes y Contacto */}
            <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: '1.5rem' }}>
              <h3 style={{ marginBottom: '1rem', color: '#374151', fontSize: '1.1rem' }}>Redes y Contacto</h3>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label>Número de WhatsApp</label>
                <input
                  type="text"
                  name="whatsappNumber"
                  value={config.whatsappNumber}
                  onChange={handleChange}
                  placeholder="+573001234567"
                />
              </div>
              
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label>Enlace de Instagram</label>
                <input
                  type="url"
                  name="instagramUrl"
                  value={config.instagramUrl}
                  onChange={handleChange}
                  placeholder="https://instagram.com/tu_cuenta"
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

            {/* Tarifas de Envío */}
            <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: '1.5rem' }}>
              <h3 style={{ marginBottom: '1rem', color: '#374151', fontSize: '1.1rem' }}>Tarifas de Envío</h3>
              
              <div className="form-row">
                <div className="form-group" style={{ marginBottom: '1rem' }}>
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
                  <p style={{ fontSize: '0.8rem', color: '#9ca3af', margin: '0.2rem 0 0 0' }}>El envío nacional se cobra Contra Entrega automáticamente.</p>
                </div>
                
                <div className="form-group" style={{ marginBottom: '1rem' }}>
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
                  <p style={{ fontSize: '0.8rem', color: '#9ca3af', margin: '0.2rem 0 0 0' }}>Compras superiores a este valor tendrán envío gratis.</p>
                </div>
              </div>
            </div>

            {/* Datos de Pago */}
            <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: '1.5rem' }}>
              <h3 style={{ marginBottom: '1rem', color: '#374151', fontSize: '1.1rem' }}>Datos de Pago (Checkout)</h3>
              <div className="form-row">
                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label>Número de Nequi</label>
                  <input
                    type="text"
                    name="nequiNumber"
                    value={config.nequiNumber || ''}
                    onChange={handleChange}
                    placeholder="Ej: 322 857 5725"
                  />
                </div>
                <div className="form-group" style={{ marginBottom: '1rem' }}>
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
                <p style={{ fontSize: '0.8rem', color: '#9ca3af', margin: '0.25rem 0 0 0' }}>Se mostrará al cliente en el carrito según el método de pago que elija.</p>
              </div>
            </div>

            {/* Descuentos por Volumen */}
            <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: '1.5rem' }}>
              <h3 style={{ marginBottom: '0.75rem', color: '#374151', fontSize: '1.1rem' }}>Descuentos por Volumen</h3>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer', marginBottom: '0.85rem', fontWeight: 600, color: '#374151', fontSize: '0.92rem' }}>
                <input
                  type="checkbox"
                  name="volumeDiscountEnabled"
                  checked={Boolean(config.volumeDiscountEnabled)}
                  onChange={handleChange}
                  style={{ width: '1.15rem', height: '1.15rem', accentColor: '#9a6234', cursor: 'pointer' }}
                />
                Activar descuento automático por cantidad de velas en el carrito
              </label>

              {config.volumeDiscountEnabled && (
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
                    Se aplica automáticamente según la cantidad total de velas en el carrito (máximo 50%).
                  </p>
                </div>
              )}
            </div>

            {/* Aviso Especial / Fechas Pico */}
            <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: '1.5rem' }}>
              <h3 style={{ marginBottom: '0.75rem', color: '#374151', fontSize: '1.1rem' }}>Aviso de Fechas Pico / Tiempos de Entrega</h3>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer', marginBottom: '0.85rem', fontWeight: 600, color: '#374151', fontSize: '0.92rem' }}>
                <input
                  type="checkbox"
                  name="specialNoticeEnabled"
                  checked={Boolean(config.specialNoticeEnabled)}
                  onChange={handleChange}
                  style={{ width: '1.15rem', height: '1.15rem', accentColor: '#9a6234', cursor: 'pointer' }}
                />
                Mostrar aviso destacado en la tienda y el carrito
              </label>

              {config.specialNoticeEnabled && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', backgroundColor: '#faf8f6', padding: '1rem', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                  <div className="form-group">
                    <label>Estilo del aviso</label>
                    <select
                      name="specialNoticeType"
                      value={config.specialNoticeType || 'info'}
                      onChange={handleChange}
                      style={{ padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', backgroundColor: 'white' }}
                    >
                      <option value="info">Informativo (tiempos de entrega / novedades)</option>
                      <option value="warning">Temporada alta / Alerta (fechas pico)</option>
                      <option value="promo">Promoción especial</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Mensaje del aviso</label>
                    <textarea
                      name="specialNoticeText"
                      rows={2}
                      maxLength={400}
                      value={config.specialNoticeText || ''}
                      onChange={handleChange}
                      placeholder="Ej: Temporada Día de la Madre — pedidos personalizados requieren 5 días hábiles de anticipación."
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Analítica y Seguimiento */}
            <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: '1.5rem' }}>
              <h3 style={{ marginBottom: '0.75rem', color: '#374151', fontSize: '1.1rem' }}>Analítica y Seguimiento</h3>
              <div className="form-row">
                <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                  <label>Google Analytics 4 (ID de medición)</label>
                  <input
                    type="text"
                    name="gaMeasurementId"
                    value={config.gaMeasurementId || ''}
                    onChange={handleChange}
                    placeholder="Ej: G-XXXXXXXXXX"
                  />
                </div>
                <div className="form-group" style={{ marginBottom: '0.75rem' }}>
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
              <p style={{ fontSize: '0.8rem', color: '#6b7280', margin: 0 }}>
                Déjalos vacíos si aún no los usas. Cuando pegues tu ID, la tienda enviará automáticamente vistas de producto, carritos, compras y solicitudes.
              </p>
            </div>

            {/* Configuración Avanzada */}
            <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: '1.5rem' }}>
              <h3 style={{ marginBottom: '1rem', color: '#374151', fontSize: '1.1rem' }}>Estado de la Tienda</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', backgroundColor: config.vacationMode ? '#fee2e2' : '#f9fafb', padding: '1rem', borderRadius: '8px', border: config.vacationMode ? '1px solid #f87171' : '1px solid #e5e7eb', transition: 'all 0.3s' }}>
                <input
                  type="checkbox"
                  id="vacationMode"
                  name="vacationMode"
                  checked={config.vacationMode}
                  onChange={handleChange}
                  style={{ width: '1.2rem', height: '1.2rem', accentColor: '#ba1a1a', cursor: 'pointer' }}
                />
                <label htmlFor="vacationMode" style={{ fontWeight: 'bold', color: config.vacationMode ? '#991b1b' : '#4b5563', cursor: 'pointer', margin: 0, flex: 1 }}>
                  Activar Modo Mantenimiento / Vacaciones
                </label>
              </div>
              <p style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: '0.5rem' }}>Si se activa, el carrito se deshabilitará y los clientes verán un aviso de que no se están aceptando pedidos por el momento.</p>
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={saving}
              style={{ marginTop: '1rem', display: 'flex', justifyContent: 'center', opacity: saving ? 0.7 : 1 }}
            >
              <SaveIcon />
              {saving ? 'Guardando...' : 'Guardar Configuración'}
            </button>
            
          </div>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ backgroundColor: '#fff7ed', border: '1px solid #fed7aa', padding: '1.5rem', borderRadius: '12px' }}>
            <h3 style={{ color: '#9a3412', marginBottom: '0.5rem', fontSize: '1rem' }}>¿Por qué usar esta pantalla?</h3>
            <p style={{ color: '#c2410c', fontSize: '0.9rem', lineHeight: 1.5 }}>Tener estos textos configurados aquí te permite responder ágilmente a eventualidades (como cambiar el mensaje de envío gratis para una promoción especial) sin tener que esperar a modificar el código fuente de tu tienda.</p>
          </div>
        </div>

      </div>
    </>
  );
}
