import { useState, useEffect, useMemo } from 'react';
import { ArrowRightIcon } from './StoreIcons';
import { getResponsiveCloudinaryUrl } from '../cloudinary';
import SeasonCountdown from './SeasonCountdown';

export default function HeroCarousel({
  heroImages,
  bannersLoaded,
  onExploreClick,
  onOpenQuiz,
  seasonTheme,
  countdown
}) {
  const [currentHeroImage, setCurrentHeroImage] = useState(0);

  const seasonalHero = seasonTheme?.hero || null;

  const effectiveImages = useMemo(() => {
    const base = Array.isArray(heroImages) ? heroImages.filter(Boolean) : [];
    if (seasonalHero?.image) {
      return [seasonalHero.image, ...base];
    }
    return base;
  }, [heroImages, seasonalHero]);

  useEffect(() => {
    setCurrentHeroImage(0);
  }, [seasonTheme?.id]);

  useEffect(() => {
    if (effectiveImages.length === 0) return;
    setCurrentHeroImage((prev) => (prev >= effectiveImages.length ? 0 : prev));
  }, [effectiveImages]);

  useEffect(() => {
    if (effectiveImages.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentHeroImage((prev) => (prev + 1) % effectiveImages.length);
    }, 5500);
    return () => clearInterval(interval);
  }, [effectiveImages]);

  const rawImage = effectiveImages[currentHeroImage] || effectiveImages[0] || (bannersLoaded ? '/logo.jpg' : '');
  const activeImage = rawImage
    ? (rawImage.startsWith('/') ? rawImage : getResponsiveCloudinaryUrl(rawImage, 900))
    : '';

  const titleLines = seasonalHero?.titleLines || [
    'Ambientes Cálidos,',
    'Naturalmente',
    'Radiantes.'
  ];
  const subtitle = seasonalHero?.subtitle ||
    'Velas aromáticas formuladas cuidadosamente con ingredientes limpios y cera de soja para nutrir, iluminar y restaurar tu espacio, todos los días.';
  const ctaText = seasonalHero?.ctaText || 'Explorar Productos';
  const imageAlt = seasonalHero?.alt || 'Velas aromáticas artesanales de cera de soja Velitas Vanesa';

  return (
    <div
      className={`hero-wrapper ${seasonalHero ? `hero-wrapper-seasonal hero-season-${seasonTheme.id}` : ''}`}
      style={seasonalHero?.image ? { '--season-hero-bg': `url("${seasonalHero.image}")` } : undefined}
    >
      {seasonTheme?.garland && (
        <div className="season-garland-strip" aria-hidden="true">
          <span className="season-garland-icons">{seasonTheme.garland.icons.join('  ')}</span>
          <span className="season-garland-label">{seasonTheme.garland.label}</span>
          <span className="season-garland-icons">{seasonTheme.garland.icons.join('  ')}</span>
        </div>
      )}
      <section className="hero" aria-label="Colección destacada">
        <div className="hero-content">
          {seasonalHero?.badge && (
            <span className="hero-season-badge">{seasonalHero.badge}</span>
          )}
          <h1>
            {titleLines.map((line, i) => (
              <span key={i}>
                {line}
                {i < titleLines.length - 1 && <br />}
              </span>
            ))}
          </h1>
          <p>{subtitle}</p>
          {countdown?.enabled && countdown?.date && (
            <SeasonCountdown
              enabled={countdown.enabled}
              targetDate={countdown.date}
              label={countdown.label}
            />
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.7rem', alignItems: 'center' }}>
            <button
              type="button"
              className="hero-btn"
              onClick={onExploreClick}
            >
              {ctaText} <ArrowRightIcon />
            </button>
            {onOpenQuiz && (
              <button
                type="button"
                className="hero-quiz-btn"
                onClick={onOpenQuiz}
              >
                🧠 Encuentra tu vela
              </button>
            )}
          </div>
        </div>
        <div className="hero-image-container">
          {activeImage ? (
            <img
              src={activeImage}
              alt={imageAlt}
              className="hero-image"
              width={450}
              height={550}
              fetchPriority="high"
              decoding="async"
              onError={(e) => {
                if (e.currentTarget.src !== `${window.location.origin}/logo.jpg`) {
                  e.currentTarget.src = '/logo.jpg';
                }
              }}
              style={{ transition: 'opacity 0.4s ease-in-out' }}
            />
          ) : (
            <div className="hero-image hero-image-skeleton" aria-hidden="true" />
          )}
        </div>
        {effectiveImages.length > 1 && (
          <div className="carousel-indicators" role="tablist" aria-label="Imágenes destacadas">
            {effectiveImages.map((_, index) => (
              <button
                key={index}
                type="button"
                role="tab"
                className={`indicator-btn ${currentHeroImage === index ? 'active' : ''}`}
                aria-label={`Ver imagen destacada ${index + 1} de ${effectiveImages.length}`}
                aria-selected={currentHeroImage === index}
                onClick={() => setCurrentHeroImage(index)}
              >
                <span className={`indicator ${currentHeroImage === index ? 'active' : ''}`} />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
