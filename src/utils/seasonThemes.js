export const SEASON_THEME_IDS = [
  'clasica',
  'velitas',
  'navidad',
  'madre',
  'amor',
  'halloween',
  'blackfriday'
];

export const SEASON_THEMES = {
  clasica: {
    id: 'clasica',
    name: 'Clásica Artesanal',
    shortName: 'Clásica',
    icon: '🕯️',
    seasonLabel: 'Todo el año',
    description: 'Paleta cálida original de Velitas Vanesa en crema y bronce.',
    suggestedBannerText: 'Envío gratis en pedidos superiores a $50.000',
    suggestedNoticeText: '',
    suggestedNoticeType: 'info',
    effectLabel: 'Sin efecto ambiental',
    effectType: 'none',
    particles: [],
    preview: {
      bannerBg: '#1c1b1b',
      bannerText: '#ffffff',
      primary: '#9a6234',
      surface: '#fcf9f8',
      accentSoft: '#f6f3f2'
    }
  },
  velitas: {
    id: 'velitas',
    name: '7 de Diciembre · Velitas',
    shortName: 'Velitas 7 Dic',
    icon: '✨',
    seasonLabel: 'Diciembre 1 – 8',
    description: 'Azul noche profundo con destellos dorados inspirados en la Noche de las Velitas.',
    suggestedBannerText: '✨ Especial 7 de Diciembre · Packs de velitas artesanales · Envío gratis desde $50.000',
    suggestedNoticeText: '🕯️ Noche de las Velitas: agenda tu pedido con anticipación para asegurar entrega antes del 7 de diciembre.',
    suggestedNoticeType: 'promo',
    effectLabel: 'Destellos dorados de vela',
    effectType: 'float',
    particles: ['✨', '🕯️', '✦', '⋆'],
    preview: {
      bannerBg: '#16203a',
      bannerText: '#fde68a',
      primary: '#b45309',
      surface: '#fdfbf7',
      accentSoft: '#fef3c7'
    }
  },
  navidad: {
    id: 'navidad',
    name: 'Navidad',
    shortName: 'Navidad',
    icon: '🎄',
    seasonLabel: 'Diciembre',
    description: 'Rojo vino elegante, verde pino y dorado con copos de nieve suaves.',
    suggestedBannerText: '🎄 Especial Navidad · Regalos artesanales y kits navideños · Envío gratis desde $50.000',
    suggestedNoticeText: '🎁 Temporada Navideña: tiempos de preparación de 1 a 2 días hábiles. ¡Haz tu pedido con tiempo!',
    suggestedNoticeType: 'promo',
    effectLabel: 'Nieve suave navideña',
    effectType: 'fall',
    particles: ['❄', '✦', '❅', '✧'],
    preview: {
      bannerBg: '#14452f',
      bannerText: '#fef3c7',
      primary: '#9b1c1c',
      surface: '#fdfaf8',
      accentSoft: '#fef2f2'
    }
  },
  madre: {
    id: 'madre',
    name: 'Día de la Madre',
    shortName: 'Día Madre',
    icon: '💐',
    seasonLabel: 'Mayo',
    description: 'Rosa palo, ciruela suave y crema floral con pétalos delicados.',
    suggestedBannerText: '💐 Especial Día de la Madre · Velas y kits de regalo con tarjeta · Envío gratis desde $50.000',
    suggestedNoticeText: '🌷 Día de la Madre: incluye dedicatoria personalizada gratis en todos los kits de regalo.',
    suggestedNoticeType: 'promo',
    effectLabel: 'Pétalos suaves cayendo',
    effectType: 'fall',
    particles: ['🌸', '✿', '❀', '✦'],
    preview: {
      bannerBg: '#7a284b',
      bannerText: '#fff5f7',
      primary: '#a83b64',
      surface: '#fffafc',
      accentSoft: '#fdf2f8'
    }
  },
  amor: {
    id: 'amor',
    name: 'Amor y Amistad / San Valentín',
    shortName: 'Amor y Amistad',
    icon: '💘',
    seasonLabel: 'Febrero / Septiembre',
    description: 'Borgoña romántico, rosa cálido y destellos sutiles para regalar.',
    suggestedBannerText: '💘 Especial Amor y Amistad · Detalles aromáticos para sorprender · Envío gratis desde $50.000',
    suggestedNoticeText: '❤️ Fechas especiales: personaliza el mensaje de tu regalo en las notas del pedido.',
    suggestedNoticeType: 'promo',
    effectLabel: 'Corazones y brillos suaves',
    effectType: 'float',
    particles: ['♥', '✦', '♡', '✧'],
    preview: {
      bannerBg: '#6b1839',
      bannerText: '#ffe4e6',
      primary: '#be185d',
      surface: '#fff9fa',
      accentSoft: '#fff1f2'
    }
  },
  halloween: {
    id: 'halloween',
    name: 'Otoño / Halloween',
    shortName: 'Halloween',
    icon: '🎃',
    seasonLabel: 'Octubre',
    description: 'Terracota, ámbar especiado y carbón elegante con atmósfera otoñal.',
    suggestedBannerText: '🎃 Edición Otoño & Halloween · Aromas especiados de calabaza y canela · Envío gratis desde $50.000',
    suggestedNoticeText: '🍂 Colección de Otoño disponible por tiempo limitado hasta el 31 de octubre.',
    suggestedNoticeType: 'warning',
    effectLabel: 'Hojas y brillos ámbar',
    effectType: 'fall',
    particles: ['🍂', '✦', '✨', '🍁'],
    preview: {
      bannerBg: '#271c19',
      bannerText: '#fdba74',
      primary: '#c2410c',
      surface: '#fcf9f5',
      accentSoft: '#fff7ed'
    }
  },
  blackfriday: {
    id: 'blackfriday',
    name: 'Black Friday / Cyber',
    shortName: 'Black Friday',
    icon: '🖤',
    seasonLabel: 'Noviembre',
    description: 'Estética nocturna de lujo con acentos dorados para campañas de descuentos.',
    suggestedBannerText: '🖤 BLACK FRIDAY · Descuentos especiales en velas y kits seleccionados · Envío gratis desde $50.000',
    suggestedNoticeText: '⚡ Ofertas Black Friday válidas hasta agotar existencias. ¡Aprovecha los descuentos por volumen!',
    suggestedNoticeType: 'warning',
    effectLabel: 'Destellos dorados sutiles',
    effectType: 'float',
    particles: ['✦', '★', '✧', '⋆'],
    preview: {
      bannerBg: '#0f0f10',
      bannerText: '#f5d061',
      primary: '#a16207',
      surface: '#faf8f5',
      accentSoft: '#fefce8'
    }
  }
};

export const SEASON_THEMES_LIST = SEASON_THEME_IDS.map((id) => SEASON_THEMES[id]);

export const isValidSeasonThemeId = (value) =>
  typeof value === 'string' && SEASON_THEME_IDS.includes(value);

export const isValidIsoDate = (value) =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

export const getLocalIsoDate = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const resolveActiveSeasonTheme = (config = {}, now = new Date()) => {
  const selectedId = isValidSeasonThemeId(config.seasonTheme) ? config.seasonTheme : 'clasica';
  const selectedTheme = SEASON_THEMES[selectedId] || SEASON_THEMES.clasica;

  if (selectedId === 'clasica') {
    return {
      theme: SEASON_THEMES.clasica,
      selectedTheme,
      isScheduledOutsideRange: false,
      scheduleStatus: 'always'
    };
  }

  const start = isValidIsoDate(config.seasonStartDate) ? config.seasonStartDate : '';
  const end = isValidIsoDate(config.seasonEndDate) ? config.seasonEndDate : '';
  const today = getLocalIsoDate(now);

  if (start && today < start) {
    return {
      theme: SEASON_THEMES.clasica,
      selectedTheme,
      isScheduledOutsideRange: true,
      scheduleStatus: 'upcoming'
    };
  }

  if (end && today > end) {
    return {
      theme: SEASON_THEMES.clasica,
      selectedTheme,
      isScheduledOutsideRange: true,
      scheduleStatus: 'ended'
    };
  }

  return {
    theme: selectedTheme,
    selectedTheme,
    isScheduledOutsideRange: false,
    scheduleStatus: start || end ? 'in-range' : 'always'
  };
};
