import { useState, useEffect } from 'react';
import { ArrowRightIcon } from './StoreIcons';
import { getResponsiveCloudinaryUrl } from '../cloudinary';

export default function HeroCarousel({ heroImages, bannersLoaded, onExploreClick }) {
  const [currentHeroImage, setCurrentHeroImage] = useState(0);

  useEffect(() => {
    if (!heroImages || heroImages.length === 0) return;
    setCurrentHeroImage((prev) => (prev >= heroImages.length ? 0 : prev));
  }, [heroImages]);

  useEffect(() => {
    if (!heroImages || heroImages.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentHeroImage((prev) => (prev + 1) % heroImages.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [heroImages]);

  const rawImage = heroImages[currentHeroImage] || heroImages[0] || (bannersLoaded ? '/logo.jpg' : '');
  const activeImage = rawImage ? getResponsiveCloudinaryUrl(rawImage, 900) : '';

  return (
    <div className="hero-wrapper">
      <section className="hero" aria-label="Colección destacada">
        <div className="hero-content">
          <h1>Ambientes Cálidos,<br />Naturalmente<br />Radiantes.</h1>
          <p>
            Velas aromáticas formuladas cuidadosamente con ingredientes limpios y cera de soja para nutrir, iluminar y restaurar tu espacio, todos los días.
          </p>
          <button
            type="button"
            className="hero-btn"
            onClick={onExploreClick}
          >
            Explorar Productos <ArrowRightIcon />
          </button>
        </div>
        <div className="hero-image-container">
          {activeImage ? (
            <img
              src={activeImage}
              alt="Velas aromáticas artesanales de cera de soja Velitas Vanesa"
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
        {heroImages.length > 1 && (
          <div className="carousel-indicators" role="tablist" aria-label="Imágenes destacadas">
            {heroImages.map((_, index) => (
              <button
                key={index}
                type="button"
                role="tab"
                className={`indicator-btn ${currentHeroImage === index ? 'active' : ''}`}
                aria-label={`Ver imagen destacada ${index + 1} de ${heroImages.length}`}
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
