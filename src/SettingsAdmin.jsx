import { useState, useEffect } from 'react';
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import Swal from 'sweetalert2';
import { formatCOP, normalizeVolumeTiers, syncFreeShippingInBanner } from './utils/storeHelpers';
import { isValidGa4Id, isValidMetaPixelId } from './utils/analytics';
import {
  isEmailJsConfigured,
  isValidEmailJsToken,
  RECOMMENDED_EMAILJS_HTML,
  sendTestEmail
} from './utils/emailService';
import { uploadImageToCloudinary } from './cloudinary';
import {
  SEASON_THEMES,
  SEASON_THEMES_LIST,
  isValidSeasonThemeId,
  isValidIsoDate,
  resolveActiveSeasonTheme
} from './utils/seasonThemes';

const SaveIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
);

const DEFAULT_CONFIG = {
  topBannerText: 'Envío gratis en pedidos superiores a $50.000',
  whatsappNumber: '+573228575725',
  instagramUrl: 'https://instagram.com/velitas_vans',
  tiktokUrl: '',
  facebookUrl: '',
  contactEmail: 'velitasvans@gmail.com',
  vacationMode: false,
  shippingBogota: 7000,
  shippingFreeThreshold: 50000,
  nequiNumber: '',
  daviplataNumber: '',
  nequiQrUrl: '',
  daviplataQrUrl: '',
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
  metaPixelId: '',
  emailjsEnabled: false,
  emailjsServiceId: '',
  emailjsPublicKey: '',
  emailjsOrderTemplateId: '',
  emailjsShippingTemplateId: '',
  emailjsNotifyAdmin: true,
  clubEnabled: true,
  clubTitle: 'Únete al Club Velitas Vanesa',
  clubSubtitle: 'Recibe lanzamientos exclusivos, fechas especiales y beneficios en tus próximas compras.',
  clubWelcomeCoupon: '',
  seasonTheme: 'clasica',
  seasonEffectsEnabled: true,
  seasonStartDate: '',
  seasonEndDate: '',
  seasonCountdownEnabled: false,
  seasonCountdownDate: '',
  seasonCountdownLabel: ''
};

export default function SettingsAdmin({ initialCard = 'general' }) {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [activeCard, setActiveCard] = useState(initialCard);
  const [hasChanges, setHasChanges] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingTestEmail, setSendingTestEmail] = useState(false);
  const [uploadingQr, setUploadingQr] = useState({ nequi: false, daviplata: false });
  const [availableCoupons, setAvailableCoupons] = useState([]);

  useEffect(() => {
    const fetchCoupons = async () => {
      try {
        const snap = await getDocs(collection(db, 'coupons'));
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((c) => c && c.active !== false && c.code);
        setAvailableCoupons(list);
      } catch (err) {
        console.warn('No se pudieron cargar los cupones para sugerencia:', err);
      }
    };
    fetchCoupons();
  }, []);

  const handleUploadQr = async (provider, file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      Swal.fire('Archivo inválido', 'Selecciona una imagen PNG, JPG o WebP de tu código QR.', 'warning');
      return;
    }
    if (file.size >= 5 * 1024 * 1024) {
      Swal.fire('Imagen muy pesada', 'La imagen del QR debe pesar menos de 5 MB.', 'warning');
      return;
    }
    setUploadingQr((prev) => ({ ...prev, [provider]: true }));
    try {
      const url = await uploadImageToCloudinary(file);
      const fieldName = provider === 'nequi' ? 'nequiQrUrl' : 'daviplataQrUrl';
      setHasChanges(true);
      setConfig((prev) => ({ ...prev, [fieldName]: url }));
      Swal.fire({
        icon: 'success',
        title: `QR de ${provider === 'nequi' ? 'Nequi' : 'Daviplata'} cargado`,
        text: 'Pulsa "Guardar Configuración" para publicarlo en el checkout.',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 2800
      });
    } catch (err) {
      console.error('Error subiendo QR:', err);
      Swal.fire('Error', 'No se pudo subir la imagen del QR. Intenta nuevamente.', 'error');
    } finally {
      setUploadingQr((prev) => ({ ...prev, [provider]: false }));
    }
  };

  useEffect(() => {
    if (initialCard) setActiveCard(initialCard);
  }, [initialCard]);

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
    setConfig((prev) => {
      const nextValue = type === 'checkbox'
        ? checked
        : (type === 'number' ? (value === '' ? '' : Number(value)) : value);
      const nextState = { ...prev, [name]: nextValue };
      if (name === 'shippingFreeThreshold' && nextValue !== '' && Number(nextValue) > 0) {
        nextState.topBannerText = syncFreeShippingInBanner(prev.topBannerText, nextValue);
      }
      return nextState;
    });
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
    const cleanEmailjsService = String(config.emailjsServiceId || '').trim();
    const cleanEmailjsKey = String(config.emailjsPublicKey || '').trim();
    const cleanEmailjsOrderTpl = String(config.emailjsOrderTemplateId || '').trim();
    const cleanEmailjsShipTpl = String(config.emailjsShippingTemplateId || '').trim();
    const cleanClubCoupon = String(config.clubWelcomeCoupon || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '');

    if (cleanClubCoupon && !/^[A-Za-z0-9_-]{2,50}$/.test(cleanClubCoupon)) {
      setActiveCard('club');
      Swal.fire('Código de cupón inválido', 'Usa solo letras, números, guión o guión bajo (ej: BIENVENIDA10).', 'warning');
      return;
    }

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
    if (config.emailjsEnabled) {
      if (!cleanEmailjsService || !cleanEmailjsKey || !cleanEmailjsOrderTpl) {
        setActiveCard('emails');
        Swal.fire(
          'Faltan datos de EmailJS',
          'Para activar los correos automáticos debes completar Service ID, Public Key y Template ID de pedidos.',
          'warning'
        );
        return;
      }
    }
    const emailTokens = [
      ['Service ID', cleanEmailjsService],
      ['Public Key', cleanEmailjsKey],
      ['Template ID (Pedidos)', cleanEmailjsOrderTpl],
      ['Template ID (Envíos)', cleanEmailjsShipTpl]
    ];
    for (const [label, token] of emailTokens) {
      if (token && !isValidEmailJsToken(token)) {
        setActiveCard('emails');
        Swal.fire(`${label} inválido`, 'Solo puede contener letras, números, guiones, puntos o guión bajo (sin espacios).', 'warning');
        return;
      }
    }

    setSaving(true);
    try {
      const cleanTiers = normalizeVolumeTiers(config.volumeTiers);
      const validNoticeType = ['info', 'warning', 'promo'].includes(config.specialNoticeType)
        ? config.specialNoticeType
        : 'info';

      const safeShippingFreeThreshold = Math.max(0, Number(config.shippingFreeThreshold) || 0);
      const syncedBannerText = safeShippingFreeThreshold > 0
        ? syncFreeShippingInBanner(config.topBannerText, safeShippingFreeThreshold)
        : String(config.topBannerText || '');

      const cleanSeasonTheme = isValidSeasonThemeId(config.seasonTheme) ? config.seasonTheme : 'clasica';
      const cleanSeasonStart = isValidIsoDate(String(config.seasonStartDate || '').trim())
        ? String(config.seasonStartDate).trim()
        : '';
      const cleanSeasonEnd = isValidIsoDate(String(config.seasonEndDate || '').trim())
        ? String(config.seasonEndDate).trim()
        : '';

      if (cleanSeasonStart && cleanSeasonEnd && cleanSeasonStart > cleanSeasonEnd) {
        setActiveCard('seasons');
        setSaving(false);
        Swal.fire(
          'Fechas de temporada inválidas',
          'La fecha de inicio no puede ser posterior a la fecha de fin.',
          'warning'
        );
        return;
      }

      const cleanCountdownDate = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(String(config.seasonCountdownDate || '').trim())
        ? String(config.seasonCountdownDate).trim()
        : '';
      const cleanCountdownLabel = String(config.seasonCountdownLabel || '').trim().slice(0, 120);
      const cleanNequiQr = String(config.nequiQrUrl || '').trim().slice(0, 2048);
      const cleanDaviplataQr = String(config.daviplataQrUrl || '').trim().slice(0, 2048);

      const normalizedConfig = {
        topBannerText: syncedBannerText.trim().slice(0, 300),
        whatsappNumber: String(config.whatsappNumber || '').trim().slice(0, 40),
        instagramUrl: String(config.instagramUrl || '').trim().slice(0, 2048),
        tiktokUrl: String(config.tiktokUrl || '').trim().slice(0, 2048),
        facebookUrl: String(config.facebookUrl || '').trim().slice(0, 2048),
        contactEmail: String(config.contactEmail || '').trim().slice(0, 254),
        vacationMode: Boolean(config.vacationMode),
        shippingBogota: Math.max(0, Number(config.shippingBogota) || 0),
        shippingFreeThreshold: safeShippingFreeThreshold,
        nequiNumber: String(config.nequiNumber || '').trim().slice(0, 40),
        daviplataNumber: String(config.daviplataNumber || '').trim().slice(0, 40),
        nequiQrUrl: cleanNequiQr,
        daviplataQrUrl: cleanDaviplataQr,
        bankAccountInfo: String(config.bankAccountInfo || '').trim().slice(0, 300),
        specialNoticeEnabled: Boolean(config.specialNoticeEnabled),
        specialNoticeText: String(config.specialNoticeText || '').trim().slice(0, 400),
        specialNoticeType: validNoticeType,
        volumeDiscountEnabled: Boolean(config.volumeDiscountEnabled && cleanTiers.length > 0),
        volumeTiers: cleanTiers,
        gaMeasurementId: cleanGa,
        metaPixelId: cleanPixel,
        emailjsEnabled: Boolean(config.emailjsEnabled),
        emailjsServiceId: cleanEmailjsService,
        emailjsPublicKey: cleanEmailjsKey,
        emailjsOrderTemplateId: cleanEmailjsOrderTpl,
        emailjsShippingTemplateId: cleanEmailjsShipTpl,
        emailjsNotifyAdmin: Boolean(config.emailjsNotifyAdmin),
        clubEnabled: config.clubEnabled !== false,
        clubTitle: String(config.clubTitle || '').trim().slice(0, 120),
        clubSubtitle: String(config.clubSubtitle || '').trim().slice(0, 300),
        clubWelcomeCoupon: cleanClubCoupon,
        seasonTheme: cleanSeasonTheme,
        seasonEffectsEnabled: config.seasonEffectsEnabled !== false,
        seasonStartDate: cleanSeasonStart,
        seasonEndDate: cleanSeasonEnd,
        seasonCountdownEnabled: Boolean(config.seasonCountdownEnabled && cleanCountdownDate),
        seasonCountdownDate: cleanCountdownDate,
        seasonCountdownLabel: cleanCountdownLabel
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
      console.error("Error saving config:", error, {
        userEmail: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
        keysCount: Object.keys(config || {}).length,
        instagramUrl: config.instagramUrl,
        contactEmail: config.contactEmail,
        seasonTheme: config.seasonTheme,
        clubWelcomeCoupon: config.clubWelcomeCoupon,
        nequiQrUrl: config.nequiQrUrl,
        daviplataQrUrl: config.daviplataQrUrl,
        seasonStartDate: config.seasonStartDate,
        seasonEndDate: config.seasonEndDate,
        seasonCountdownDate: config.seasonCountdownDate
      });
      const detail = error?.code ? ` (${error.code})` : (error?.message ? `: ${error.message}` : '');
      Swal.fire(
        'Error al guardar',
        `No se pudo guardar la configuración${detail}. Si acabas de actualizar, recarga la página (Ctrl+Shift+R) e intenta de nuevo.`,
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCopyEmailTemplate = async () => {
    try {
      await navigator.clipboard.writeText(RECOMMENDED_EMAILJS_HTML);
      Swal.fire({
        icon: 'success',
        title: 'Plantilla HTML copiada',
        text: 'Pégala en EmailJS → Email Templates → botón Source Code (<>).',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3200
      });
    } catch {
      Swal.fire('No se pudo copiar automáticamente', 'Copia el código manualmente desde la guía desplegable.', 'info');
    }
  };

  const handleSendTestEmail = async () => {
    const cleanService = String(config.emailjsServiceId || '').trim();
    const cleanKey = String(config.emailjsPublicKey || '').trim();
    const cleanTpl = String(config.emailjsOrderTemplateId || '').trim();
    if (!isValidEmailJsToken(cleanService) || !isValidEmailJsToken(cleanKey) || !isValidEmailJsToken(cleanTpl)) {
      Swal.fire('Datos incompletos', 'Completa Service ID, Public Key y Template ID (Pedidos) antes de enviar una prueba.', 'warning');
      return;
    }

    const { value: targetEmail } = await Swal.fire({
      title: 'Enviar correo de prueba',
      input: 'email',
      inputLabel: '¿A qué correo quieres enviar la prueba?',
      inputValue: config.contactEmail || 'velitasvans@gmail.com',
      inputPlaceholder: 'tu-correo@gmail.com',
      showCancelButton: true,
      confirmButtonText: 'Enviar prueba',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#9a6234'
    });

    if (!targetEmail) return;

    setSendingTestEmail(true);
    try {
      const result = await sendTestEmail({
        config: {
          ...config,
          emailjsEnabled: true,
          emailjsServiceId: cleanService,
          emailjsPublicKey: cleanKey,
          emailjsOrderTemplateId: cleanTpl
        },
        targetEmail
      });

      if (result.ok) {
        Swal.fire(
          '¡Correo de prueba enviado!',
          `Revisa la bandeja de entrada (o spam) de ${targetEmail}. No olvides hacer clic en "Guardar Configuración".`,
          'success'
        );
      } else {
        Swal.fire(
          'No se pudo enviar la prueba',
          `Respuesta de EmailJS: ${result.error || 'Verifica tus IDs y que la plantilla tenga {{to_email}} en "To Email".'}`,
          'error'
        );
      }
    } finally {
      setSendingTestEmail(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>Cargando configuración...</div>;
  }

  const activeTiersCount = normalizeVolumeTiers(config.volumeTiers).length;
  const analyticsCount = (config.gaMeasurementId ? 1 : 0) + (config.metaPixelId ? 1 : 0);
  const emailReady = isEmailJsConfigured(config);
  const seasonResolution = resolveActiveSeasonTheme(config);
  const selectedSeason = SEASON_THEMES[isValidSeasonThemeId(config.seasonTheme) ? config.seasonTheme : 'clasica'];

  const handleSelectSeason = (themeId) => {
    setHasChanges(true);
    setConfig((prev) => ({
      ...prev,
      seasonTheme: themeId,
      ...(themeId === 'clasica' ? { seasonStartDate: '', seasonEndDate: '' } : {})
    }));
  };

  const handleApplySeasonTexts = (theme) => {
    if (!theme) return;
    setHasChanges(true);
    setConfig((prev) => {
      const freeThreshold = Math.max(0, Number(prev.shippingFreeThreshold) || 0);
      const nextBanner = freeThreshold > 0
        ? syncFreeShippingInBanner(theme.suggestedBannerText, freeThreshold)
        : theme.suggestedBannerText;
      return {
        ...prev,
        topBannerText: nextBanner,
        specialNoticeEnabled: Boolean(theme.suggestedNoticeText),
        specialNoticeText: theme.suggestedNoticeText || '',
        specialNoticeType: theme.suggestedNoticeType || 'info'
      };
    });
    Swal.fire({
      icon: 'success',
      title: `Textos de "${theme.shortName}" aplicados`,
      text: 'Recuerda pulsar "Guardar Configuración" para publicarlos en la tienda.',
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 3000
    });
  };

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
      id: 'seasons',
      icon: selectedSeason.icon,
      title: 'Temporadas',
      summary: selectedSeason.name,
      badge: selectedSeason.id === 'clasica'
        ? 'Clásica'
        : (seasonResolution.isScheduledOutsideRange ? 'Programada' : 'Activa'),
      badgeBg: selectedSeason.id === 'clasica'
        ? '#f3f4f6'
        : (seasonResolution.isScheduledOutsideRange ? '#fef3c7' : '#dcfce7'),
      badgeColor: selectedSeason.id === 'clasica'
        ? '#374151'
        : (seasonResolution.isScheduledOutsideRange ? '#92400e' : '#166534')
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
      id: 'emails',
      icon: '📧',
      title: 'Correos Automáticos',
      summary: emailReady ? 'EmailJS conectado' : (config.emailjsEnabled ? 'Faltan claves' : 'Confirmación y envío'),
      badge: emailReady ? 'Activo' : (config.emailjsEnabled ? 'Incompleto' : 'Inactivo'),
      badgeBg: emailReady ? '#dcfce7' : (config.emailjsEnabled ? '#fef3c7' : '#f3f4f6'),
      badgeColor: emailReady ? '#166534' : (config.emailjsEnabled ? '#92400e' : '#6b7280')
    },
    {
      id: 'club',
      icon: '💌',
      title: 'Club y Cupón',
      summary: config.clubEnabled === false ? 'Oculto en tienda' : (config.clubWelcomeCoupon ? `Cupón: ${config.clubWelcomeCoupon}` : 'Sin cupón asignado'),
      badge: config.clubEnabled === false ? 'Inactivo' : 'Activo',
      badgeBg: config.clubEnabled === false ? '#f3f4f6' : '#dcfce7',
      badgeColor: config.clubEnabled === false ? '#6b7280' : '#166534'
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
              <h2 style={{ fontSize: '18px', fontWeight: 500, margin: 0, color: '#171717' }}>General, banner y contacto</h2>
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

            <div className="form-row">
              <div className="form-group">
                <label>Enlace de TikTok (opcional)</label>
                <input
                  type="url"
                  name="tiktokUrl"
                  value={config.tiktokUrl || ''}
                  onChange={handleChange}
                  placeholder="https://tiktok.com/@tu_cuenta"
                />
              </div>
              <div className="form-group">
                <label>Enlace de Facebook (opcional)</label>
                <input
                  type="url"
                  name="facebookUrl"
                  value={config.facebookUrl || ''}
                  onChange={handleChange}
                  placeholder="https://facebook.com/tu_pagina"
                />
              </div>
            </div>
            <p style={{ margin: '-0.5rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Si dejas TikTok o Facebook vacíos, no se mostrarán en la tienda hasta que agregues su enlace.
            </p>
          </div>
        )}

        {activeCard === 'shipping' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '0.65rem' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 500, margin: 0, color: '#171717' }}>Tarifas de envío y datos de pago</h2>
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
                <p style={{ fontSize: '0.78rem', color: '#6b7280', margin: 0 }}>
                  Compras desde este monto tienen envío gratis. Al cambiarlo, se actualiza automáticamente en el banner superior.
                </p>
                {config.topBannerText && /env[ií]os?\s+gratis/i.test(config.topBannerText) && (
                  <p style={{ fontSize: '0.76rem', color: '#047857', margin: '0.2rem 0 0', fontWeight: 600 }}>
                    Banner actual: &ldquo;{config.topBannerText}&rdquo;
                  </p>
                )}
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

            <div className="form-row">
              <div className="form-group">
                <label>QR de Nequi (opcional — se muestra en el checkout)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {config.nequiQrUrl && (
                    <img
                      src={config.nequiQrUrl}
                      alt="QR Nequi"
                      style={{ width: '72px', height: '72px', objectFit: 'contain', borderRadius: '8px', border: '1px solid #e9d5ff', backgroundColor: '#fff', padding: '3px' }}
                    />
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingQr.nequi}
                      onChange={(e) => {
                        handleUploadQr('nequi', e.target.files?.[0]);
                        e.target.value = '';
                      }}
                      style={{ fontSize: '0.8rem' }}
                    />
                    {config.nequiQrUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setHasChanges(true);
                          setConfig((prev) => ({ ...prev, nequiQrUrl: '' }));
                        }}
                        style={{ alignSelf: 'flex-start', background: 'none', border: 'none', color: '#b91c1c', fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                      >
                        Quitar QR Nequi
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label>QR de Daviplata (opcional — se muestra en el checkout)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {config.daviplataQrUrl && (
                    <img
                      src={config.daviplataQrUrl}
                      alt="QR Daviplata"
                      style={{ width: '72px', height: '72px', objectFit: 'contain', borderRadius: '8px', border: '1px solid #fecaca', backgroundColor: '#fff', padding: '3px' }}
                    />
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingQr.daviplata}
                      onChange={(e) => {
                        handleUploadQr('daviplata', e.target.files?.[0]);
                        e.target.value = '';
                      }}
                      style={{ fontSize: '0.8rem' }}
                    />
                    {config.daviplataQrUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setHasChanges(true);
                          setConfig((prev) => ({ ...prev, daviplataQrUrl: '' }));
                        }}
                        style={{ alignSelf: 'flex-start', background: 'none', border: 'none', color: '#b91c1c', fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                      >
                        Quitar QR Daviplata
                      </button>
                    )}
                  </div>
                </div>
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
              <h2 style={{ fontSize: '18px', fontWeight: 500, margin: 0, color: '#171717' }}>Aviso de fechas pico y tiempos de entrega</h2>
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

        {activeCard === 'emails' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '0.65rem' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 500, margin: 0, color: '#171717' }}>Correos automáticos (EmailJS)</h2>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer', fontWeight: 600, color: '#374151', fontSize: '0.92rem', backgroundColor: config.emailjsEnabled ? '#ecfdf5' : '#f9fafb', padding: '0.85rem 1rem', borderRadius: '10px', border: `1px solid ${config.emailjsEnabled ? '#a7f3d0' : '#e5e7eb'}` }}>
              <input
                type="checkbox"
                name="emailjsEnabled"
                checked={Boolean(config.emailjsEnabled)}
                onChange={handleChange}
                style={{ width: '1.15rem', height: '1.15rem', accentColor: '#9a6234', cursor: 'pointer' }}
              />
              Activar envío real de correos (confirmación de compra, envíos con guía y alertas de stock)
            </label>

            <div className="form-row">
              <div className="form-group">
                <label>Service ID (EmailJS)</label>
                <input
                  type="text"
                  name="emailjsServiceId"
                  value={config.emailjsServiceId || ''}
                  onChange={handleChange}
                  placeholder="Ej: service_xxxxxxx"
                  autoComplete="off"
                />
              </div>
              <div className="form-group">
                <label>Public Key (EmailJS)</label>
                <input
                  type="text"
                  name="emailjsPublicKey"
                  value={config.emailjsPublicKey || ''}
                  onChange={handleChange}
                  placeholder="Ej: AbCdEf123456789"
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Template ID — Pedidos / Universal</label>
                <input
                  type="text"
                  name="emailjsOrderTemplateId"
                  value={config.emailjsOrderTemplateId || ''}
                  onChange={handleChange}
                  placeholder="Ej: template_xxxxxxx"
                  autoComplete="off"
                />
                <p style={{ fontSize: '0.77rem', color: '#6b7280', margin: 0 }}>
                  Con una sola plantilla universal puedes enviar todos los correos (plan gratis incluye 200/mes).
                </p>
              </div>
              <div className="form-group">
                <label>Template ID — Envíos y Guías (opcional)</label>
                <input
                  type="text"
                  name="emailjsShippingTemplateId"
                  value={config.emailjsShippingTemplateId || ''}
                  onChange={handleChange}
                  placeholder="Opcional — usa la plantilla anterior si se deja vacío"
                  autoComplete="off"
                />
              </div>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontSize: '0.88rem', color: '#374151', backgroundColor: '#faf8f6', padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
              <input
                type="checkbox"
                name="emailjsNotifyAdmin"
                checked={Boolean(config.emailjsNotifyAdmin)}
                onChange={handleChange}
                style={{ width: '1.05rem', height: '1.05rem', accentColor: '#9a6234', cursor: 'pointer' }}
              />
              <span>
                Enviarme también alerta de nuevo pedido a <strong>{config.contactEmail || 'mi correo de contacto'}</strong>{' '}
                <span style={{ color: '#6b7280', fontSize: '0.8rem' }}>(usa 1 correo extra de tu cuota mensual)</span>
              </span>
            </label>

            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                onClick={handleSendTestEmail}
                disabled={sendingTestEmail}
                className="btn-secondary"
                style={{ fontSize: '0.85rem', padding: '0.55rem 1rem', backgroundColor: '#fffaf5', borderColor: '#d6bfa9', color: '#7c4a21', fontWeight: 600 }}
              >
                {sendingTestEmail ? 'Enviando prueba...' : '📧 Enviar correo de prueba'}
              </button>
              <button
                type="button"
                onClick={handleCopyEmailTemplate}
                className="btn-secondary"
                style={{ fontSize: '0.85rem', padding: '0.55rem 1rem' }}
              >
                📋 Copiar plantilla HTML recomendada
              </button>
            </div>

            <details style={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '10px', padding: '0.8rem 1rem', fontSize: '0.84rem', color: '#374151' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 700, color: '#1f2937' }}>
                Guía rápida de configuración en EmailJS (5 minutos, $0)
              </summary>
              <ol style={{ margin: '0.75rem 0 0 1.2rem', padding: 0, lineHeight: 1.65 }}>
                <li>Crea una cuenta gratis en <strong>emailjs.com</strong> (200 correos/mes gratis).</li>
                <li>En <strong>Email Services → Add New Service</strong>, conecta tu Gmail (<code>velitasvans@gmail.com</code>) y copia el <strong>Service ID</strong>.</li>
                <li>En <strong>Email Templates → Create New Template</strong>:
                  <ul style={{ margin: '0.25rem 0 0.25rem 1rem', padding: 0 }}>
                    <li><strong>To Email:</strong> <code>{'{{to_email}}'}</code></li>
                    <li><strong>Subject:</strong> <code>{'{{subject}}'}</code></li>
                    <li><strong>Reply To:</strong> <code>{'{{reply_to}}'}</code></li>
                    <li><strong>From Name:</strong> <code>{'{{from_name}}'}</code></li>
                    <li>En el cuerpo haz clic en el ícono de código <code>&lt;&gt;</code> y pega la <strong>plantilla HTML recomendada</strong> (botón arriba). Guarda y copia el <strong>Template ID</strong>.</li>
                  </ul>
                </li>
                <li>En <strong>Account → General</strong> copia tu <strong>Public Key</strong>. (Opcional recomendado: en <strong>Account → Security</strong> restringe el dominio a <code>velas-vanesa-lt.web.app</code>).</li>
                <li>Pega los 3 datos aquí arriba, haz clic en <strong>Enviar correo de prueba</strong> y luego en <strong>Guardar Configuración</strong>.</li>
              </ol>
            </details>
          </div>
        )}

        {activeCard === 'club' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '0.65rem' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 500, margin: 0, color: '#171717' }}>Club de suscriptores y cupón de bienvenida</h2>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer', fontWeight: 600, color: '#374151', fontSize: '0.92rem', backgroundColor: config.clubEnabled !== false ? '#ecfdf5' : '#f9fafb', padding: '0.85rem 1rem', borderRadius: '10px', border: `1px solid ${config.clubEnabled !== false ? '#a7f3d0' : '#e5e7eb'}` }}>
              <input
                type="checkbox"
                name="clubEnabled"
                checked={config.clubEnabled !== false}
                onChange={handleChange}
                style={{ width: '1.15rem', height: '1.15rem', accentColor: '#9a6234', cursor: 'pointer' }}
              />
              Mostrar tarjeta de suscripción al Club en la tienda
            </label>

            <div className="form-row">
              <div className="form-group">
                <label>Título de la sección</label>
                <input
                  type="text"
                  name="clubTitle"
                  maxLength={120}
                  value={config.clubTitle || ''}
                  onChange={handleChange}
                  placeholder="Ej: Únete al Club Velitas Vanesa"
                />
              </div>
              <div className="form-group">
                <label>Cupón de bienvenida (opcional)</label>
                <input
                  type="text"
                  name="clubWelcomeCoupon"
                  maxLength={50}
                  value={config.clubWelcomeCoupon || ''}
                  onChange={(e) => {
                    const sanitized = e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
                    setHasChanges(true);
                    setConfig((prev) => ({ ...prev, clubWelcomeCoupon: sanitized }));
                  }}
                  placeholder="Ej: BIENVENIDA10"
                  style={{ textTransform: 'uppercase' }}
                />
                {availableCoupons.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.4rem' }}>
                    {availableCoupons.map((c) => {
                      const code = String(c.code || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '');
                      if (!code) return null;
                      const selected = config.clubWelcomeCoupon === code;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setHasChanges(true);
                            setConfig((prev) => ({ ...prev, clubWelcomeCoupon: code }));
                          }}
                          style={{
                            padding: '0.22rem 0.6rem',
                            borderRadius: '999px',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            border: selected ? '1.5px solid #9a6234' : '1px solid #d1d5db',
                            backgroundColor: selected ? '#fff7ed' : '#f9fafb',
                            color: selected ? '#9a6234' : '#374151'
                          }}
                        >
                          🏷️ {code}
                        </button>
                      );
                    })}
                  </div>
                )}
                <p style={{ fontSize: '0.76rem', color: '#6b7280', margin: 0 }}>
                  Crea ese mismo código en la pestaña <strong>Cupones</strong> para que aplique automáticamente.
                </p>
              </div>
            </div>

            <div className="form-group">
              <label>Texto descriptivo</label>
              <textarea
                name="clubSubtitle"
                rows={2}
                maxLength={300}
                value={config.clubSubtitle || ''}
                onChange={handleChange}
                placeholder="Ej: Recibe lanzamientos exclusivos, fechas especiales y un 10% de descuento en tu primera compra."
              />
            </div>
          </div>
        )}

        {activeCard === 'analytics' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '0.65rem' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 500, margin: 0, color: '#171717' }}>Analítica y seguimiento</h2>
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

        {activeCard === 'seasons' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <div style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '0.65rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 500, margin: 0, color: '#171717' }}>Plantillas de temporada</h2>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: '#6b7280' }}>
                  Cambia la ambientación, paleta y decoración de toda la tienda con un clic (ideal para 7 de Diciembre, Navidad, Día de la Madre y más).
                </p>
              </div>
              {selectedSeason.id !== 'clasica' && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleApplySeasonTexts(selectedSeason)}
                  style={{ fontSize: '0.82rem', padding: '0.5rem 0.9rem', fontWeight: 600 }}
                >
                  ✨ Aplicar textos sugeridos de {selectedSeason.shortName}
                </button>
              )}
            </div>

            {/* Grid de 7 plantillas */}
            <div className="season-templates-grid">
              {SEASON_THEMES_LIST.map((theme) => {
                const isSelected = selectedSeason.id === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => handleSelectSeason(theme.id)}
                    className={`season-template-card ${isSelected ? 'selected' : ''}`}
                    aria-pressed={isSelected}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '0.4rem' }}>
                      <span style={{ fontSize: '1.35rem', lineHeight: 1 }} aria-hidden="true">{theme.icon}</span>
                      <span style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '0.16rem 0.5rem',
                        borderRadius: '999px',
                        backgroundColor: isSelected ? '#dcfce7' : '#f3f4f6',
                        color: isSelected ? '#166534' : '#6b7280'
                      }}>
                        {isSelected ? 'Seleccionada' : theme.seasonLabel}
                      </span>
                    </div>

                    {/* Mini portada temática si aplica */}
                    {theme.hero?.image && (
                      <div style={{
                        width: '100%',
                        height: '86px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        marginTop: '0.5rem',
                        marginBottom: '0.35rem',
                        backgroundColor: theme.preview.accentSoft,
                        border: '1px solid rgba(0,0,0,0.06)'
                      }}>
                        <img
                          src={theme.hero.image}
                          alt={theme.name}
                          loading="lazy"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      </div>
                    )}

                    <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#1f2937', textAlign: 'left', marginTop: theme.hero?.image ? '0.15rem' : '0.45rem' }}>
                      {theme.name}
                    </div>
                    <p style={{ margin: '0.2rem 0 0.6rem', fontSize: '0.77rem', color: '#6b7280', textAlign: 'left', lineHeight: 1.4 }}>
                      {theme.description}
                    </p>

                    {/* Mini paleta visual */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', width: '100%', marginTop: 'auto' }}>
                      {[theme.preview.bannerBg, theme.preview.primary, theme.preview.accentSoft, theme.preview.surface].map((hex, idx) => (
                        <span
                          key={idx}
                          title={hex}
                          style={{
                            width: '20px',
                            height: '20px',
                            borderRadius: '6px',
                            backgroundColor: hex,
                            border: '1px solid rgba(0,0,0,0.12)',
                            display: 'inline-block'
                          }}
                        />
                      ))}
                      <span style={{ fontSize: '0.72rem', color: '#6b7280', marginLeft: 'auto' }}>
                        {theme.effectLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Vista previa en vivo del banner y botón */}
            <div style={{
              border: '1px solid #e5e7eb',
              borderRadius: '12px',
              overflow: 'hidden',
              backgroundColor: selectedSeason.preview.surface
            }}>
              <div style={{
                backgroundColor: selectedSeason.preview.bannerBg,
                color: selectedSeason.preview.bannerText,
                textAlign: 'center',
                padding: '0.55rem 0.9rem',
                fontSize: '0.78rem',
                letterSpacing: '0.6px',
                textTransform: 'uppercase',
                fontWeight: 600
              }}>
                {config.topBannerText || selectedSeason.suggestedBannerText}
              </div>
              <div style={{
                padding: '0.95rem 1.1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem'
              }}>
                <div>
                  <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.8px', color: '#6b7280', fontWeight: 700 }}>
                    Vista previa en tienda
                  </div>
                  <div style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.05rem', fontWeight: 700, color: '#1f2937' }}>
                    {selectedSeason.icon} Velitas Vanesa — {selectedSeason.name}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{
                    backgroundColor: selectedSeason.preview.accentSoft,
                    color: selectedSeason.preview.primary,
                    padding: '0.32rem 0.7rem',
                    borderRadius: '999px',
                    fontSize: '0.78rem',
                    fontWeight: 700
                  }}>
                    Edición {selectedSeason.shortName}
                  </span>
                  <span style={{
                    backgroundColor: selectedSeason.preview.primary,
                    color: '#ffffff',
                    padding: '0.45rem 0.95rem',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 600
                  }}>
                    Agregar al carrito
                  </span>
                </div>
              </div>
            </div>

            {/* Efecto visual + programación por fechas */}
            {selectedSeason.id !== 'clasica' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  cursor: 'pointer',
                  fontWeight: 600,
                  color: '#374151',
                  fontSize: '0.88rem',
                  backgroundColor: config.seasonEffectsEnabled !== false ? '#ecfdf5' : '#f9fafb',
                  padding: '0.9rem 1rem',
                  borderRadius: '10px',
                  border: `1px solid ${config.seasonEffectsEnabled !== false ? '#a7f3d0' : '#e5e7eb'}`
                }}>
                  <input
                    type="checkbox"
                    name="seasonEffectsEnabled"
                    checked={config.seasonEffectsEnabled !== false}
                    onChange={handleChange}
                    style={{ width: '1.15rem', height: '1.15rem', accentColor: '#059669', cursor: 'pointer' }}
                  />
                  <div>
                    <div>Efecto ambiental sutil ({selectedSeason.effectLabel})</div>
                    <div style={{ fontSize: '0.76rem', color: '#6b7280', fontWeight: 400, marginTop: '0.15rem' }}>
                      100% CSS ligero y desactivado automáticamente si el cliente prefiere menos movimiento.
                    </div>
                  </div>
                </label>

                <div style={{
                  backgroundColor: '#f9fafb',
                  border: '1px solid #e5e7eb',
                  borderRadius: '10px',
                  padding: '0.9rem 1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.85rem', color: '#1f2937' }}>
                      📅 Programación automática (opcional)
                    </span>
                    {(config.seasonStartDate || config.seasonEndDate) && (
                      <button
                        type="button"
                        onClick={() => {
                          setHasChanges(true);
                          setConfig((prev) => ({ ...prev, seasonStartDate: '', seasonEndDate: '' }));
                        }}
                        style={{ background: 'none', border: 'none', color: '#b91c1c', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Limpiar fechas
                      </button>
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                    <div>
                      <label style={{ fontSize: '0.74rem', color: '#6b7280', display: 'block', marginBottom: '0.2rem' }}>Desde</label>
                      <input
                        type="date"
                        name="seasonStartDate"
                        value={config.seasonStartDate || ''}
                        onChange={handleChange}
                        style={{ width: '100%', padding: '0.4rem 0.5rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.82rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', color: '#6b7280', display: 'block', marginBottom: '0.2rem' }}>Hasta</label>
                      <input
                        type="date"
                        name="seasonEndDate"
                        value={config.seasonEndDate || ''}
                        onChange={handleChange}
                        style={{ width: '100%', padding: '0.4rem 0.5rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.82rem' }}
                      />
                    </div>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.74rem', color: seasonResolution.isScheduledOutsideRange ? '#92400e' : '#6b7280' }}>
                    {seasonResolution.scheduleStatus === 'upcoming' && `⏳ Programada: se activará automáticamente el ${config.seasonStartDate}.`}
                    {seasonResolution.scheduleStatus === 'ended' && `ℹ️ Finalizada el ${config.seasonEndDate}: la tienda muestra la plantilla Clásica.`}
                    {seasonResolution.scheduleStatus === 'in-range' && '✅ Dentro del rango activo: visible ahora mismo en la tienda.'}
                    {seasonResolution.scheduleStatus === 'always' && 'Si dejas las fechas vacías, la plantilla queda activa de inmediato hasta que la cambies.'}
                  </p>
                </div>
              </div>
            )}

            {/* Cuenta regresiva de temporada */}
            <div style={{
              backgroundColor: config.seasonCountdownEnabled ? '#fffbeb' : '#f9fafb',
              border: `1px solid ${config.seasonCountdownEnabled ? '#fcd34d' : '#e5e7eb'}`,
              borderRadius: '12px',
              padding: '0.95rem 1.05rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem'
            }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem', color: '#1f2937' }}>
                <input
                  type="checkbox"
                  name="seasonCountdownEnabled"
                  checked={Boolean(config.seasonCountdownEnabled)}
                  onChange={handleChange}
                  style={{ width: '1.15rem', height: '1.15rem', accentColor: '#b45309', cursor: 'pointer' }}
                />
                <span>⏳ Activar cuenta regresiva en el Hero de la tienda</span>
              </label>

              {config.seasonCountdownEnabled && (
                <div className="form-row">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Fecha y hora objetivo</label>
                    <input
                      type="datetime-local"
                      name="seasonCountdownDate"
                      value={config.seasonCountdownDate || ''}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Mensaje del contador</label>
                    <input
                      type="text"
                      name="seasonCountdownLabel"
                      maxLength={120}
                      value={config.seasonCountdownLabel || ''}
                      onChange={handleChange}
                      placeholder="Ej: Faltan para el 7 de Diciembre — ¡Pide a tiempo!"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeCard === 'status' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '0.65rem' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 500, margin: 0, color: '#171717' }}>Estado de la tienda</h2>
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
