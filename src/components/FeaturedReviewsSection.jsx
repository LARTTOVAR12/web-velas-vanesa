import { StarIcon } from './StoreIcons';
import { toDateSafe } from '../utils/storeHelpers';

export default function FeaturedReviewsSection({
  reviews = [],
  totalReviewsCount = 0,
  overallAverage = 0,
  productsById,
  onSelectProduct
}) {
  if (!Array.isArray(reviews) || reviews.length === 0) return null;

  return (
    <section id="reviews-section" className="featured-reviews-section" aria-labelledby="featured-reviews-title">
      <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
        <span className="featured-reviews-pill">
          ★ {overallAverage > 0 ? overallAverage.toFixed(1) : '5.0'} · {totalReviewsCount} {totalReviewsCount === 1 ? 'reseña verificada' : 'reseñas verificadas'}
        </span>
        <h2 id="featured-reviews-title" style={{ fontSize: '1.95rem', fontFamily: 'serif', color: '#1f2937', margin: '0.55rem 0 0.3rem' }}>
          Lo que dicen nuestros clientes
        </h2>
        <p style={{ margin: 0, color: '#6b7280', fontSize: '0.94rem' }}>
          Opiniones reales de personas que ya disfrutan nuestras velas artesanales.
        </p>
      </div>

      <div className="featured-reviews-grid">
        {reviews.map((rev) => {
          const linkedProduct = rev.productId && productsById ? productsById.get(String(rev.productId)) : null;
          const dateLabel = toDateSafe(rev.fecha)?.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' }) || '';
          const initials = String(rev.userName || 'C').trim().charAt(0).toUpperCase();

          return (
            <article key={rev.id} className="featured-review-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ display: 'flex', gap: '2px' }} aria-label={`${rev.rating} de 5 estrellas`}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <StarIcon key={star} size={15} filled={star <= Number(rev.rating || 5)} />
                  ))}
                </div>
                {dateLabel && (
                  <span style={{ fontSize: '0.74rem', color: '#9ca3af' }}>{dateLabel}</span>
                )}
              </div>

              <p className="featured-review-text">
                &ldquo;{rev.text}&rdquo;
              </p>

              <footer style={{ marginTop: 'auto', paddingTop: '0.75rem', borderTop: '1px solid #f3ede7', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                  {rev.userPhoto ? (
                    <img
                      src={rev.userPhoto}
                      alt={rev.userName || 'Cliente'}
                      width={30}
                      height={30}
                      loading="lazy"
                      decoding="async"
                      style={{ width: '30px', height: '30px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                    />
                  ) : (
                    <div style={{ width: '30px', height: '30px', borderRadius: '50%', backgroundColor: '#f3e8dd', color: '#7c4a21', fontWeight: 700, fontSize: '0.82rem', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {initials}
                    </div>
                  )}
                  <span style={{ fontWeight: 700, fontSize: '0.84rem', color: '#1f2937', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {rev.userName || 'Cliente verificado'}
                  </span>
                </div>

                {linkedProduct && typeof onSelectProduct === 'function' && (
                  <button
                    type="button"
                    onClick={() => onSelectProduct(linkedProduct)}
                    className="featured-review-product-link"
                  >
                    🕯️ {linkedProduct.nombre} →
                  </button>
                )}
              </footer>
            </article>
          );
        })}
      </div>
    </section>
  );
}
