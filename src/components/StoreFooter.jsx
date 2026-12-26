import { SmartphoneIcon, InstagramIcon, TikTokIcon, FacebookIcon } from './StoreIcons';

export default function StoreFooter({
  storeConfig,
  showInstallButton,
  onInstallApp,
  onOpenLegal
}) {
  const socials = [
    storeConfig?.instagramUrl?.trim() && {
      key: 'instagram',
      label: 'Instagram',
      href: storeConfig.instagramUrl.trim(),
      Icon: InstagramIcon
    },
    storeConfig?.tiktokUrl?.trim() && {
      key: 'tiktok',
      label: 'TikTok',
      href: storeConfig.tiktokUrl.trim(),
      Icon: TikTokIcon
    },
    storeConfig?.facebookUrl?.trim() && {
      key: 'facebook',
      label: 'Facebook',
      href: storeConfig.facebookUrl.trim(),
      Icon: FacebookIcon
    }
  ].filter(Boolean);

  return (
    <footer className="store-footer">
      <div className="store-footer-inner">
        <h3 className="store-footer-brand">Velitas Vanesa</h3>
        <p className="store-footer-tagline">Velas artesanales de cera de soja hechas a mano en Bogotá</p>
        {socials.length > 0 && (
          <div className="store-footer-socials" aria-label="Redes sociales">
            {socials.map(({ key, label, href, Icon }) => (
              <a
                key={key}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                title={label}
                className="store-footer-social-btn"
              >
                <Icon size={17} />
              </a>
            ))}
          </div>
        )}
        {showInstallButton && (
          <div className="store-footer-install">
            <button
              type="button"
              onClick={onInstallApp}
              className="btn-primary"
            >
              <SmartphoneIcon size={16} />
              Instalar app
            </button>
          </div>
        )}
        <div className="store-footer-links">
          <button type="button" onClick={() => onOpenLegal('privacidad')}>
            Política de Privacidad (Ley 1581)
          </button>
          <button type="button" onClick={() => onOpenLegal('terminos')}>
            Términos y Condiciones
          </button>
          <button type="button" onClick={() => onOpenLegal('envios')}>
            Envíos y Garantías
          </button>
        </div>
        <div className="store-footer-copy">
          &copy; {new Date().getFullYear()} Velitas Vanesa. Todos los derechos reservados.
        </div>
      </div>
    </footer>
  );
}
