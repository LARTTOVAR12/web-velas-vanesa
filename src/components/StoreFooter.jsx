import { SmartphoneIcon } from './StoreIcons';

export default function StoreFooter({
  showInstallButton,
  onInstallApp,
  onOpenLegal
}) {
  return (
    <footer className="store-footer">
      <div className="store-footer-inner">
        <h3 className="store-footer-brand">Velitas Vanesa</h3>
        <p className="store-footer-tagline">Velas artesanales de cera de soja hechas a mano en Bogotá</p>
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
