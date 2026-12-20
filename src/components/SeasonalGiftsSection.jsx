import { ArrowRightIcon } from './StoreIcons';

export default function SeasonalGiftsSection({
  seasonTheme,
  onOpenKit,
  onOpenQuote,
  onShowOffers
}) {
  if (!seasonTheme || !seasonTheme.giftsSection) return null;

  const { eyebrow, title, subtitle, cards } = seasonTheme.giftsSection;

  const handleCardAction = (action) => {
    if (action === 'kit3') {
      onOpenKit?.(3);
    } else if (action === 'kit6') {
      onOpenKit?.(6);
    } else if (action === 'quote') {
      onOpenQuote?.();
    } else if (action === 'offers') {
      onShowOffers?.();
    }
  };

  return (
    <section
      className={`seasonal-gifts-section seasonal-gifts-${seasonTheme.id}`}
      aria-label={title}
    >
      <div className="seasonal-gifts-container">
        <div className="seasonal-gifts-header">
          <span className="seasonal-gifts-eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>

        <div className="seasonal-gifts-grid">
          {cards.map((card, idx) => (
            <article key={idx} className="seasonal-gift-card">
              <div className="seasonal-gift-card-top">
                <span className="seasonal-gift-icon" aria-hidden="true">{card.icon}</span>
                <span className="seasonal-gift-badge">{card.badge}</span>
              </div>
              <h3>{card.title}</h3>
              <p>{card.description}</p>
              <button
                type="button"
                className="seasonal-gift-cta"
                onClick={() => handleCardAction(card.action)}
              >
                {card.cta} <ArrowRightIcon />
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
