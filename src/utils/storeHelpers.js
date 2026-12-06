export const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const isSafeHttpUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const parseFiniteNumber = (val, fallback) => {
  if (val === '' || val === null || val === undefined) return fallback;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const formatCOP = (val) => {
  const num = Number(val);
  return Number.isFinite(num) ? Math.round(num).toLocaleString('es-CO') : '0';
};

export const toDateSafe = (val) => {
  if (!val) return null;
  if (typeof val.toDate === 'function') return val.toDate();
  if (typeof val.seconds === 'number') return new Date(val.seconds * 1000);
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const normalizeWhatsAppNumber = (raw) => {
  const digits = String(raw || '+573228575725').replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('3')) return `57${digits}`;
  return digits || '573228575725';
};

export const stripVariantSuffix = (name) =>
  String(name || '').replace(/\s*\((Aroma|Tamaño):[^)]*\)\s*$/i, '').trim();

export const isVerifiedAdminUser = (u) =>
  Boolean(u && u.emailVerified && (u.email === 'velitasvans@gmail.com' || u.email === 'erp-sync@velasvanesa.com'));

export const isTrackedStock = (item) =>
  Boolean(item && item.tipoEntrega !== 'bajo_pedido' && typeof item.stock === 'number');

export const isOutOfStock = (item) => isTrackedStock(item) && item.stock <= 0;

export const hasProductVariants = (item) =>
  Boolean(item && ((Array.isArray(item.aromas) && item.aromas.length > 0) || (Array.isArray(item.tamanos) && item.tamanos.length > 0)));

export const getCartItemKey = (item) => item.cartKey || String(item.id);

export const getCompareAtPrice = (item) => {
  const current = parseFloat(item?.precio) || 0;
  const previous = parseFloat(item?.precioAnterior) || 0;
  return previous > current ? previous : null;
};

export const getPromoBadgeLabel = (item) => {
  if (item?.promocion || item?.discount) return item.promocion || item.discount;
  const prev = getCompareAtPrice(item);
  const curr = parseFloat(item?.precio) || 0;
  if (prev && curr > 0) {
    const pct = Math.round(((prev - curr) / prev) * 100);
    if (pct >= 1) return `-${pct}%`;
  }
  return '';
};

export const getProductGallery = (product) => {
  if (!product) return [];
  const main = product.image || product.imageUrl;
  const extras = Array.isArray(product.imagenes) ? product.imagenes.filter(Boolean) : [];
  const list = [main, ...extras].filter(Boolean);
  if (list.length === 0) {
    return [`https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=600&sig=${product.id}`];
  }
  return Array.from(new Set(list));
};

export const getTodayISO = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

export const PLACEHOLDER_PRODUCTS = [
  { id: 1, nombre: 'Vela Vainilla', precio: '35000', promocion: '-20%', categoria: 'Dulces', rating: 4.8, numReviews: 24, image: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=800' },
  { id: 2, nombre: 'Vela Canela', precio: '35000', categoria: 'Especiadas', rating: 4.5, numReviews: 18, image: 'https://images.unsplash.com/photo-1602928321679-560bb453f190?auto=format&fit=crop&q=80&w=800' },
  { id: 3, nombre: 'Vela Lavanda', precio: '35000', promocion: '-15%', categoria: 'Relajantes', rating: 4.9, numReviews: 45, image: 'https://images.unsplash.com/photo-1572620703889-b883011400e9?auto=format&fit=crop&q=80&w=800' }
];

const DEFAULT_SEO = {
  title: 'Velitas Vanesa — Velas Aromáticas Artesanales',
  description: 'Velas aromáticas artesanales de cera de soja, decoración y recordatorios para eventos en Bogotá y toda Colombia.',
  image: 'https://velas-vanesa-lt.web.app/logo.jpg',
  url: 'https://velas-vanesa-lt.web.app/',
};

export const updateDocumentSeo = (product) => {
  if (typeof document === 'undefined') return;
  const title = product?.nombre ? `${product.nombre} | Velitas Vanesa` : DEFAULT_SEO.title;
  const description = product?.descripcion
    ? `${product.descripcion.slice(0, 155)} — $${formatCOP(product.precio)} COP.`
    : DEFAULT_SEO.description;
  const image = product ? (product.image || product.imageUrl || DEFAULT_SEO.image) : DEFAULT_SEO.image;
  const url = product?.id ? `${window.location.origin}/producto/${product.id}` : DEFAULT_SEO.url;

  document.title = title;
  const setMeta = (selector, attr, val) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute(attr, val);
  };
  setMeta('meta[name="description"]', 'content', description);
  setMeta('meta[property="og:title"]', 'content', title);
  setMeta('meta[property="og:description"]', 'content', description);
  setMeta('meta[property="og:image"]', 'content', image);
  setMeta('meta[property="og:url"]', 'content', url);
  setMeta('meta[name="twitter:title"]', 'content', title);
  setMeta('meta[name="twitter:description"]', 'content', description);
  setMeta('meta[name="twitter:image"]', 'content', image);
  setMeta('link[rel="canonical"]', 'href', url);
};
