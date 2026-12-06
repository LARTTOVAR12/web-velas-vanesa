// Safe lazy loaders and event helpers for GA4 and Meta Pixel.
// Scripts are only injected when a valid ID is saved in storeConfig/general.

const GA4_ID_REGEX = /^G-[A-Z0-9]{6,15}$/i;
const META_PIXEL_REGEX = /^\d{8,20}$/;

let loadedGaId = null;
let loadedPixelId = null;

export const isValidGa4Id = (id) => typeof id === 'string' && GA4_ID_REGEX.test(id.trim());
export const isValidMetaPixelId = (id) => typeof id === 'string' && META_PIXEL_REGEX.test(id.trim());

export const initAnalytics = ({ gaMeasurementId, metaPixelId } = {}) => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const cleanGa = String(gaMeasurementId || '').trim();
  if (isValidGa4Id(cleanGa) && loadedGaId !== cleanGa) {
    loadedGaId = cleanGa;
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function gtag() {
        window.dataLayer.push(arguments);
      };
      window.gtag('js', new Date());
    }
    if (!document.querySelector(`script[data-ga4-id="${cleanGa}"]`)) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cleanGa)}`;
      script.dataset.ga4Id = cleanGa;
      document.head.appendChild(script);
    }
    window.gtag('config', cleanGa, { anonymize_ip: true });
  }

  const cleanPixel = String(metaPixelId || '').trim();
  if (isValidMetaPixelId(cleanPixel) && loadedPixelId !== cleanPixel) {
    loadedPixelId = cleanPixel;
    if (typeof window.fbq !== 'function') {
      const n = function fbq() {
        if (n.callMethod) {
          n.callMethod.apply(n, arguments);
        } else {
          n.queue.push(arguments);
        }
      };
      n.push = n;
      n.loaded = true;
      n.version = '2.0';
      n.queue = [];
      window.fbq = n;
      if (!window._fbq) window._fbq = n;
    }
    if (!document.querySelector('script[data-meta-pixel="true"]')) {
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      script.dataset.metaPixel = 'true';
      document.head.appendChild(script);
    }
    window.fbq('init', cleanPixel);
    window.fbq('track', 'PageView');
  }
};

export const trackViewItem = (product, price) => {
  if (typeof window === 'undefined' || !product) return;
  const numericPrice = Number(price ?? product.precio) || 0;
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'view_item', {
      currency: 'COP',
      value: numericPrice,
      items: [{ item_id: String(product.id), item_name: product.nombre || 'Vela', item_category: product.categoria || 'Velas', price: numericPrice }]
    });
  }
  if (typeof window.fbq === 'function') {
    window.fbq('track', 'ViewContent', {
      content_ids: [String(product.id)],
      content_name: product.nombre || 'Vela',
      content_type: 'product',
      value: numericPrice,
      currency: 'COP'
    });
  }
};

export const trackAddToCart = (product, price, quantity = 1) => {
  if (typeof window === 'undefined' || !product) return;
  const numericPrice = Number(price ?? product.precio) || 0;
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'add_to_cart', {
      currency: 'COP',
      value: numericPrice * quantity,
      items: [{ item_id: String(product.id), item_name: product.nombre || 'Vela', price: numericPrice, quantity }]
    });
  }
  if (typeof window.fbq === 'function') {
    window.fbq('track', 'AddToCart', {
      content_ids: [String(product.id)],
      content_name: product.nombre || 'Vela',
      content_type: 'product',
      value: numericPrice * quantity,
      currency: 'COP'
    });
  }
};

export const trackBeginCheckout = (value, itemCount) => {
  if (typeof window === 'undefined') return;
  const numericValue = Number(value) || 0;
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'begin_checkout', { currency: 'COP', value: numericValue });
  }
  if (typeof window.fbq === 'function') {
    window.fbq('track', 'InitiateCheckout', { value: numericValue, num_items: itemCount || 1, currency: 'COP' });
  }
};

export const trackPurchase = ({ transactionId, value, shipping = 0, items = [] }) => {
  if (typeof window === 'undefined') return;
  const numericValue = Number(value) || 0;
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'purchase', {
      transaction_id: String(transactionId || ''),
      currency: 'COP',
      value: numericValue,
      shipping: Number(shipping) || 0,
      items: items.map((it) => ({
        item_id: String(it.id || ''),
        item_name: it.nombre || 'Vela',
        price: Number(it.precio) || 0,
        quantity: Number(it.quantity) || 1
      }))
    });
  }
  if (typeof window.fbq === 'function') {
    window.fbq('track', 'Purchase', {
      value: numericValue,
      currency: 'COP',
      content_type: 'product',
      num_items: items.reduce((acc, it) => acc + (Number(it.quantity) || 1), 0)
    });
  }
};

export const trackLead = (label) => {
  if (typeof window === 'undefined') return;
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'generate_lead', { event_label: String(label || 'lead') });
  }
  if (typeof window.fbq === 'function') {
    window.fbq('track', 'Lead', { content_name: String(label || 'lead') });
  }
};
