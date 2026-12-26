import { StarIcon, ArrowRightIcon } from './StoreIcons';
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
      <div className="featured-reviews-header">
        <span className="section-kicker tabular-nums">
          <span className="wax-dot" aria-hidden="true" />
          {overallAverage > 0 ? overallAverage.toFixed(1) : '5.0'} de 5 · {totalReviewsCount}{' '}
          {totalReviewsCount === 1 ? 'reseña verificada' : 'reseñas verificadas'}
        </span>
        <h2 id="featured-reviews-title" className="section-title-display">
          Lo que dicen quienes encienden nuestras velas
        </h2>
        <p className="section-subtitle-muted">
          Opiniones reales de clientes en Bogotá y Colombia
        </p>
      </div>

      <div className="featured-reviews-grid">
        {reviews.map((rev) => {
          const linkedProduct = rev.productId && productsById ? productsById.get(String(rev.productId)) : null;
          const dateLabel = toDateSafe(rev.fecha)?.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' }) || '';
          const initials = String(rev.userName || 'C').trim().charAt(0).toUpperCase();

          return (
            <article key={rev.id} className="featured-review-card">
              <div className="featured-review-top">
                <div className="stars-row" aria-label={`${rev.rating} de 5 estrellas`}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <StarIcon key={star} size={14} filled={star <= Number(rev.rating || 5)} />
                  ))}
                </div>
                {dateLabel && (
                  <span className="featured-review-date tabular-nums">{dateLabel}</span>
                )}
              </div>

              <p className="featured-review-text">
                &ldquo;{rev.text}&rdquo;
              </p>

              <footer className="featured-review-footer">
                <div className="featured-review-author">
                  {rev.userPhoto ? (
                    <img
                      src={rev.userPhoto}
                      alt={rev.userName || 'Cliente'}
                      width={28}
                      height={28}
                      loading="lazy"
                      decoding="async"
                      className="featured-review-avatar"
                    />
                  ) : (
                    <div className="featured-review-initials" aria-hidden="true">
                      {initials}
                    </div>
                  )}
                  <span className="featured-review-name">
                    {rev.userName || 'Cliente verificado'}
                  </span>
                </div>

                {linkedProduct && typeof onSelectProduct === 'function' && (
                  <button
                    type="button"
                    onClick={() => onSelectProduct(linkedProduct)}
                    className="featured-review-product-link"
                  >
                    <span>{linkedProduct.nombre}</span>
                    <ArrowRightIcon size={14} />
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
