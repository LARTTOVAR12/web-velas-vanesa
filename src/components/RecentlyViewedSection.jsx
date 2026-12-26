import { getResponsiveCloudinaryUrl } from '../cloudinary';
import { formatCOP } from '../utils/storeHelpers';

export default function RecentlyViewedSection({ products, onSelectProduct }) {
  if (!products || products.length === 0) return null;

  return (
    <section className="recently-viewed-section">
      <h2 className="recently-viewed-title">Vistos recientemente</h2>
      <div className="recently-viewed-grid">
        {products.map((item) => (
          <button
            type="button"
            key={item.id}
            onClick={() => onSelectProduct(item)}
            className="recently-viewed-card"
          >
            <img
              src={getResponsiveCloudinaryUrl(item.image || item.imageUrl, 160) || '/logo-thumb.webp'}
              alt={item.nombre}
              width={56}
              height={56}
              loading="lazy"
              decoding="async"
              className="recently-viewed-img"
            />
            <div className="recently-viewed-meta">
              <div className="recently-viewed-name">{item.nombre}</div>
              <div className="recently-viewed-price tabular-nums">${formatCOP(item.precio)}</div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
