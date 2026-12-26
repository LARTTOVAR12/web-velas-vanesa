import { MapPinIcon, PhoneIcon, InstagramIcon, TikTokIcon, FacebookIcon } from './StoreIcons';

function formatSocialHandle(url, fallback) {
  try {
    const parsed = new URL(url);
    const segment = parsed.pathname.split('/').filter(Boolean)[0];
    if (!segment) return fallback;
    return segment.startsWith('@') ? segment : `@${segment}`;
  } catch {
    return fallback;
  }
}

export default function NosotrosSection({ storeConfig, whatsappClean }) {
  const igUrl = String(storeConfig?.instagramUrl || '').trim();
  const tiktokUrl = String(storeConfig?.tiktokUrl || '').trim();
  const fbUrl = String(storeConfig?.facebookUrl || '').trim();

  const socialItems = [
    igUrl && {
      key: 'instagram',
      href: igUrl,
      label: formatSocialHandle(igUrl, '@velitas_vans'),
      Icon: InstagramIcon
    },
    tiktokUrl && {
      key: 'tiktok',
      href: tiktokUrl,
      label: `TikTok · ${formatSocialHandle(tiktokUrl, 'Velitas Vanesa')}`,
      Icon: TikTokIcon
    },
    fbUrl && {
      key: 'facebook',
      href: fbUrl,
      label: 'Facebook',
      Icon: FacebookIcon
    }
  ].filter(Boolean);

  return (
    <section id="nosotros-section" className="nosotros-section">
      <div className="nosotros-inner">
        <span className="section-kicker">
          <span className="wax-dot" aria-hidden="true" />
          Taller en Bogotá
        </span>
        <h2 className="section-title-display">Nuestra historia</h2>
        <p className="nosotros-lead">
          En <strong>Velitas Vanesa</strong> vertemos cada vela a mano con cera de soja 100% natural y fragancias seleccionadas, pensadas para acompañar momentos de calma en casa o convertirse en recuerdos duraderos para tus eventos.
        </p>

        <div className="nosotros-grid">
          <div className="nosotros-card">
            <div className="nosotros-card-head">
              <MapPinIcon size={18} />
              <h4>Dirección</h4>
            </div>
            <p>
              Transversal 73 G Bis A #73 B Sur-23
              <br />
              Bogotá, Colombia
            </p>
          </div>
          <div className="nosotros-card">
            <div className="nosotros-card-head">
              <PhoneIcon size={18} />
              <h4>Contacto</h4>
            </div>
            <p>
              <a href={`https://wa.me/${whatsappClean}`} target="_blank" rel="noreferrer">
                {storeConfig.whatsappNumber}
              </a>
              <br />
              <a href={`mailto:${storeConfig.contactEmail}`}>{storeConfig.contactEmail}</a>
            </p>
          </div>
          <div className="nosotros-card">
            <div className="nosotros-card-head">
              <InstagramIcon size={18} />
              <h4>{socialItems.length > 1 ? 'Redes sociales' : 'Instagram'}</h4>
            </div>
            <div className="nosotros-social-list">
              {socialItems.map(({ key, href, label, Icon }) => (
                <a key={key} href={href} target="_blank" rel="noreferrer" className="nosotros-social-link">
                  {socialItems.length > 1 && <Icon size={15} />}
                  <span>{label}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
