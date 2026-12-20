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
    garland: null,
    hero: null,
    giftsSection: null,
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
    description: 'Azul noche profundo con faroles, velitas encendidas y destellos dorados.',
    suggestedBannerText: '✨ Especial 7 de Diciembre · Packs de velitas artesanales · Envío gratis desde $50.000',
    suggestedNoticeText: '🕯️ Noche de las Velitas: agenda tu pedido con anticipación para asegurar entrega antes del 7 de diciembre.',
    suggestedNoticeType: 'promo',
    effectLabel: 'Destellos dorados y velitas',
    effectType: 'float',
    particles: ['🕯️', '✨', '🏮', '⭐', '✨', '🕯️'],
    garland: {
      label: 'Especial Noche de las Velitas · 7 de Diciembre',
      icons: ['🕯️', '✨', '🏮', '✨', '🕯️']
    },
    hero: {
      badge: '✨ Edición 7 de Diciembre · Día de las Velitas',
      titleLines: ['Ilumina la Noche', 'de las Velitas', 'con Luz Artesanal.'],
      subtitle: 'Velas de cera de soja y packs especiales hechos a mano para encender deseos en familia con aromas cálidos que perduran.',
      ctaText: 'Ver Colección Velitas',
      image: '/seasons/velitas.webp',
      alt: 'Velas artesanales encendidas con faroles colombianos para el 7 de Diciembre'
    },
    giftsSection: {
      eyebrow: '🕯️ Especial 7 de Diciembre',
      title: 'Packs y Regalos para la Noche de las Velitas',
      subtitle: 'Enciende tus deseos con packs artesanales listos para compartir en familia, regalar a vecinos o llevar a tu celebración.',
      cards: [
        {
          icon: '🕯️',
          badge: 'Más elegido',
          title: 'Kit Familiar · 3 Velas Aromáticas',
          description: 'Elige tus 3 aromas favoritos en presentación lista para encender o regalar el 7 de diciembre.',
          cta: 'Armar Kit de 3',
          action: 'kit3'
        },
        {
          icon: '🎁',
          badge: 'Ahorro en pack',
          title: 'Caja Celebración · 6 Velas',
          description: 'Ideal para compartir en familia o armar faroles con aromas cálidos de canela, vainilla y frutos rojos.',
          cta: 'Armar Caja de 6',
          action: 'kit6'
        },
        {
          icon: '🏮',
          badge: 'Eventos y empresas',
          title: 'Pedidos por Volumen y Recordatorios',
          description: 'Personalizamos etiquetas y aromas desde 10 unidades para novenas, conjuntos y regalos de oficina.',
          cta: 'Cotizar Pedido',
          action: 'quote'
        }
      ]
    },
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
    description: 'Rojo vino elegante, verde pino, regalos navideños y copos de nieve suaves.',
    suggestedBannerText: '🎄 Especial Navidad · Regalos artesanales y kits navideños · Envío gratis desde $50.000',
    suggestedNoticeText: '🎁 Temporada Navideña: tiempos de preparación de 1 a 2 días hábiles. ¡Haz tu pedido con tiempo!',
    suggestedNoticeType: 'promo',
    effectLabel: 'Nieve, estrellas y regalos navideños',
    effectType: 'fall',
    particles: ['❄️', '❅', '✨', '⭐', '🎁', '❄️', '🎄'],
    garland: {
      label: 'Colección Navideña · Regalos hechos a mano',
      icons: ['🎄', '✨', '🎁', '⭐', '🎄']
    },
    hero: {
      badge: '🎄 Colección Especial de Navidad',
      titleLines: ['Magia de Navidad,', 'Aromas que', 'Abrigan el Hogar.'],
      subtitle: 'Sorprende esta Navidad con velas artesanales de cera de soja, cajas de regalo listas para entregar y aromas cálidos de pino, canela y vainilla.',
      ctaText: 'Ver Regalos de Navidad',
      image: '/seasons/navidad.webp',
      alt: 'Velas artesanales de Navidad rodeadas de regalos, ramas de pino y luces cálidas'
    },
    giftsSection: {
      eyebrow: '🎄 Regalos de Navidad',
      title: 'Regalos Navideños Listos para Sorprender',
      subtitle: 'Cajas artesanales con empaque festivo, tarjeta dedicatoria y los aromas más queridos de diciembre.',
      cards: [
        {
          icon: '🎁',
          badge: 'Regalo ideal',
          title: 'Kit Navideño · 3 Velas',
          description: 'Combina tus 3 velas favoritas en una caja lista para poner debajo del árbol con lazo navideño.',
          cta: 'Armar Kit de 3',
          action: 'kit3'
        },
        {
          icon: '🎄',
          badge: 'Edición Premium',
          title: 'Cofre de Navidad · 6 Velas',
          description: 'Perfecto para regalar en novenas, intercambios o repartir detalles artesanales con descuento.',
          cta: 'Armar Cofre de 6',
          action: 'kit6'
        },
        {
          icon: '✨',
          badge: 'Empresas y novenas',
          title: 'Regalos Corporativos de Fin de Año',
          description: 'Velas con etiqueta personalizada con el logo de tu empresa o mensaje navideño desde 10 unidades.',
          cta: 'Cotizar Regalos',
          action: 'quote'
        }
      ]
    },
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
    description: 'Rosa palo, ciruela suave, flores y regalos delicados para mamá.',
    suggestedBannerText: '💐 Especial Día de la Madre · Velas y kits de regalo con tarjeta · Envío gratis desde $50.000',
    suggestedNoticeText: '🌷 Día de la Madre: incluye dedicatoria personalizada gratis en todos los kits de regalo.',
    suggestedNoticeType: 'promo',
    effectLabel: 'Pétalos y flores cayendo',
    effectType: 'fall',
    particles: ['🌸', '🌷', '🌸', '✨', '💐', '✿'],
    garland: {
      label: 'Especial Día de la Madre · Regalos con amor',
      icons: ['💐', '🌸', '🎁', '🌸', '💐']
    },
    hero: {
      badge: '💐 Edición Especial · Día de la Madre',
      titleLines: ['Un Regalo Cálido', 'y Único para', 'Consentir a Mamá.'],
      subtitle: 'Velas aromáticas artesanales con notas florales y dulces, empacadas con lazo y tarjeta dedicatoria lista para emocionar a mamá.',
      ctaText: 'Ver Regalos para Mamá',
      image: '/seasons/madre.webp',
      alt: 'Velas artesanales con rosas, peonías y caja de regalo para el Día de la Madre'
    },
    giftsSection: {
      eyebrow: '💐 Regalos para Mamá',
      title: 'Detalles Aromáticos Pensados para Ella',
      subtitle: 'Arma un regalo memorable con sus aromas favoritos y dedicatoria incluida.',
      cards: [
        {
          icon: '🌷',
          badge: 'Favorito',
          title: 'Kit Spa en Casa · 3 Velas',
          description: 'Aromas relajantes de lavanda, rosas y vainilla en caja de regalo con tarjeta dedicatoria.',
          cta: 'Armar Kit de 3',
          action: 'kit3'
        },
        {
          icon: '💐',
          badge: 'Regalo Premium',
          title: 'Caja Consentida · 6 Velas',
          description: 'Una colección completa de aromas para que cada rincón de su hogar huela delicioso.',
          cta: 'Armar Caja de 6',
          action: 'kit6'
        },
        {
          icon: '💌',
          badge: 'Empresas y colegios',
          title: 'Detalles para Mamás por Volumen',
          description: 'Personalizamos etiquetas con mensaje especial para celebraciones empresariales o familiares.',
          cta: 'Cotizar Detalles',
          action: 'quote'
        }
      ]
    },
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
    description: 'Borgoña romántico, pétalos de rosa y cajas de regalo para sorprender.',
    suggestedBannerText: '💘 Especial Amor y Amistad · Detalles aromáticos para sorprender · Envío gratis desde $50.000',
    suggestedNoticeText: '❤️ Fechas especiales: personaliza el mensaje de tu regalo en las notas del pedido.',
    suggestedNoticeType: 'promo',
    effectLabel: 'Corazones y brillos románticos',
    effectType: 'float',
    particles: ['❤️', '💘', '✨', '🌹', '♥', '💖'],
    garland: {
      label: 'Especial Amor y Amistad · Detalles inolvidables',
      icons: ['💘', '🌹', '🎁', '🌹', '💘']
    },
    hero: {
      badge: '💘 Edición Especial · Amor y Amistad',
      titleLines: ['Enciende Momentos', 'Inolvidables con', 'Aromas que Enamoran.'],
      subtitle: 'Sorprende a tu persona favorita o amigo secreto con velas artesanales, cajas románticas y aromas envolventes.',
      ctaText: 'Ver Regalos Románticos',
      image: '/seasons/amor.webp',
      alt: 'Velas artesanales románticas con pétalos de rosa borgoña y caja de regalo'
    },
    giftsSection: {
      eyebrow: '💘 Regalos de Amor y Amistad',
      title: 'Sorprende a tu Persona Favorita',
      subtitle: 'Detalles listos para entregar en cenas románticas, aniversarios o amigo secreto.',
      cards: [
        {
          icon: '🌹',
          badge: 'Romántico',
          title: 'Kit Noche Especial · 3 Velas',
          description: 'Tres velas aromáticas elegidas por ti en empaque de regalo con nota personalizada.',
          cta: 'Armar Kit de 3',
          action: 'kit3'
        },
        {
          icon: '🎁',
          badge: 'Para compartir',
          title: 'Caja Amigo Secreto · 6 Velas',
          description: 'Ideal para repartir detalles entre amigos, pareja o compañeros con precio especial.',
          cta: 'Armar Caja de 6',
          action: 'kit6'
        },
        {
          icon: '💌',
          badge: 'Eventos',
          title: 'Recordatorios y Cenas Especiales',
          description: 'Personalizamos etiquetas con nombres, fechas o frases especiales desde 10 unidades.',
          cta: 'Cotizar Evento',
          action: 'quote'
        }
      ]
    },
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
    description: 'Terracota, ámbar especiado, calabazas elegantes y atmósfera otoñal.',
    suggestedBannerText: '🎃 Edición Otoño & Halloween · Aromas especiados de calabaza y canela · Envío gratis desde $50.000',
    suggestedNoticeText: '🍂 Colección de Otoño disponible por tiempo limitado hasta el 31 de octubre.',
    suggestedNoticeType: 'warning',
    effectLabel: 'Hojas otoñales y destellos ámbar',
    effectType: 'fall',
    particles: ['🍂', '🍁', '🎃', '✨', '🍂', '🍁'],
    garland: {
      label: 'Edición Otoño & Halloween · Aromas especiados',
      icons: ['🎃', '🍂', '🕯️', '🍁', '🎃']
    },
    hero: {
      badge: '🎃 Edición Limitada · Otoño & Halloween',
      titleLines: ['Noches de Otoño,', 'Aromas Especiados', 'y Calidez Ámbar.'],
      subtitle: 'Descubre nuestras velas artesanales de temporada con notas de calabaza especiada, canela, manzana y maderas cálidas.',
      ctaText: 'Explorar Edición Otoño',
      image: '/seasons/halloween.webp',
      alt: 'Velas artesanales de otoño en frascos ámbar con hojas secas, canela y mini calabazas'
    },
    giftsSection: {
      eyebrow: '🎃 Edición de Octubre',
      title: 'Packs de Otoño y Noches Acogedoras',
      subtitle: 'Aromas intensos y especiados por tiempo limitado para transformar tus tardes y noches.',
      cards: [
        {
          icon: '🍂',
          badge: 'Edición limitada',
          title: 'Trío Otoñal · 3 Velas',
          description: 'Combina aromas especiados y dulces en un pack acogedor para tu sala o habitación.',
          cta: 'Armar Kit de 3',
          action: 'kit3'
        },
        {
          icon: '🎃',
          badge: 'Mejor valor',
          title: 'Caja Halloween · 6 Velas',
          description: 'Seis velas artesanales ideales para ambientar reuniones de octubre o regalar.',
          cta: 'Armar Caja de 6',
          action: 'kit6'
        },
        {
          icon: '🕯️',
          badge: 'Fiestas y reuniones',
          title: 'Recordatorios Temáticos',
          description: 'Velas personalizadas para cenas, fiestas temáticas y regalos corporativos de octubre.',
          cta: 'Cotizar Pedido',
          action: 'quote'
        }
      ]
    },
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
    description: 'Estética nocturna de lujo en negro y oro para campañas de descuentos.',
    suggestedBannerText: '🖤 BLACK FRIDAY · Descuentos especiales en velas y kits seleccionados · Envío gratis desde $50.000',
    suggestedNoticeText: '⚡ Ofertas Black Friday válidas hasta agotar existencias. ¡Aprovecha los descuentos por volumen!',
    suggestedNoticeType: 'warning',
    effectLabel: 'Destellos dorados y rayos',
    effectType: 'float',
    particles: ['✨', '⚡', '★', '✦', '✨', '💛'],
    garland: {
      label: 'Black Friday · Ofertas exclusivas por tiempo limitado',
      icons: ['🖤', '✨', '⚡', '✨', '🖤']
    },
    hero: {
      badge: '🖤 BLACK FRIDAY · Ofertas Exclusivas',
      titleLines: ['Lujo Artesanal', 'con Descuentos', 'Irrepetibles.'],
      subtitle: 'Adelanta tus regalos de diciembre y aprovecha precios especiales en velas de cera de soja, kits de regalo y descuentos por volumen.',
      ctaText: 'Ver Ofertas Black Friday',
      image: '/seasons/blackfriday.webp',
      alt: 'Velas artesanales de lujo en negro mate y dorado con cajas de regalo Black Friday'
    },
    giftsSection: {
      eyebrow: '⚡ Black Friday · Adelanta tus Regalos',
      title: 'Ahorra Más en Kits y Compras por Volumen',
      subtitle: 'Combina nuestras ofertas de temporada con kits armables antes de que se agote el stock.',
      cards: [
        {
          icon: '⚡',
          badge: 'Ahorro inmediato',
          title: 'Kit Black · 3 Velas',
          description: 'Arma tu trío de velas favoritas y aprovecha envío gratis desde el monto mínimo.',
          cta: 'Armar Kit de 3',
          action: 'kit3'
        },
        {
          icon: '🖤',
          badge: 'Máximo ahorro',
          title: 'Caja VIP · 6 Velas',
          description: 'Adelanta los regalos de Navidad y Velitas con descuento automático por volumen.',
          cta: 'Armar Caja de 6',
          action: 'kit6'
        },
        {
          icon: '🎁',
          badge: 'Catálogo completo',
          title: 'Ver Todas las Ofertas',
          description: 'Explora todas las velas con descuento activo antes de que termine la campaña.',
          cta: 'Ver Ofertas',
          action: 'offers'
        }
      ]
    },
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
