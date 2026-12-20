// Structured data (JSON-LD) helpers for rich Google Search snippets.

import { isOutOfStock, getProductPriceBounds } from './storeHelpers';

const CANONICAL_ORIGIN = 'https://velas-vanesa-lt.web.app';

const upsertJsonLd = (id, data) => {
  if (typeof document === 'undefined') return;
  let el = document.getElementById(id);
  if (!data) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('script');
    el.type = 'application/ld+json';
    el.id = id;
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
};

export const updateStoreJsonLd = ({ storeSettings, faqItems = [] }) => {
  const origin = CANONICAL_ORIGIN;
  const sameAs = storeSettings?.instagramUrl ? [storeSettings.instagramUrl] : [];

  upsertJsonLd('jsonld-store', {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: 'Velitas Vanesa',
    description: 'Velas aromáticas artesanales de cera de soja, decoración y recordatorios para eventos en Bogotá y toda Colombia.',
    url: origin,
    logo: `${origin}/logo.jpg`,
    image: `${origin}/logo.jpg`,
    telephone: storeSettings?.whatsappNumber || '+573228575725',
    email: storeSettings?.contactEmail || 'velitasvans@gmail.com',
    priceRange: '$$',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Bogotá',
      addressRegion: 'Cundinamarca',
      addressCountry: 'CO'
    },
    areaServed: {
      '@type': 'Country',
      name: 'Colombia'
    },
    sameAs
  });

  if (Array.isArray(faqItems) && faqItems.length > 0) {
    upsertJsonLd('jsonld-faq', {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqItems.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a
        }
      }))
    });
  }
};

export const updateProductJsonLd = (product, ratingSummary = null) => {
  if (!product) {
    upsertJsonLd('jsonld-product', null);
    return;
  }

  const origin = CANONICAL_ORIGIN;
  const { minPrice, maxPrice, hasRange } = getProductPriceBounds(product);
  const availability = isOutOfStock(product)
    ? 'https://schema.org/OutOfStock'
    : 'https://schema.org/InStock';
  const offerCount = Array.isArray(product.tamanos) && product.tamanos.length > 0 ? product.tamanos.length : 2;

  const offer = hasRange
    ? {
        '@type': 'AggregateOffer',
        priceCurrency: 'COP',
        lowPrice: minPrice,
        highPrice: maxPrice,
        offerCount,
        availability,
        url: `${origin}/producto/${product.id}`
      }
    : {
        '@type': 'Offer',
        priceCurrency: 'COP',
        price: minPrice,
        availability,
        url: `${origin}/producto/${product.id}`
      };

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.nombre || 'Vela Artesanal',
    description: product.descripcion || 'Vela aromática artesanal de cera de soja elaborada a mano por Velitas Vanesa.',
    image: [product.image || product.imageUrl || `${origin}/logo.jpg`],
    brand: {
      '@type': 'Brand',
      name: 'Velitas Vanesa'
    },
    category: product.categoria || 'Velas Aromáticas',
    offers: offer
  };

  if (ratingSummary && ratingSummary.count > 0 && ratingSummary.avg > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(ratingSummary.avg).toFixed(1),
      reviewCount: ratingSummary.count
    };
  }

  upsertJsonLd('jsonld-product', schema);
};
