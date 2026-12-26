import { MapPinIcon, PhoneIcon, InstagramIcon } from './StoreIcons';

export default function NosotrosSection({ storeConfig, whatsappClean }) {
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
              <h4>Instagram</h4>
            </div>
            <p>
              <a href={storeConfig.instagramUrl} target="_blank" rel="noreferrer">
                @velitas_vans
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
