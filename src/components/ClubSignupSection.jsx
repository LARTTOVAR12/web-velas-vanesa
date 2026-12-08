import { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import Swal from 'sweetalert2';
import { sendClubWelcomeEmail } from '../utils/emailService';
import { trackLead } from '../utils/analytics';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+0-9 ()-]{7,30}$/;

export default function ClubSignupSection({ storeConfig = {}, onApplyWelcomeCoupon, onOpenPrivacy }) {
  const [nombre, setNombre] = useState('');
  const [contacto, setContacto] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [joined, setJoined] = useState(() => {
    try {
      return localStorage.getItem('velas_club_joined') === 'true';
    } catch {
      return false;
    }
  });

  if (storeConfig.clubEnabled === false) return null;

  const title = storeConfig.clubTitle || 'Únete al Club Velitas Vanesa';
  const subtitle = storeConfig.clubSubtitle ||
    'Recibe lanzamientos exclusivos, fechas especiales y beneficios en tus próximas compras.';
  const welcomeCoupon = String(storeConfig.clubWelcomeCoupon || '').trim().toUpperCase();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const cleanContact = contacto.trim();
    const cleanName = nombre.trim().slice(0, 150);
    const isEmail = cleanContact.includes('@');
    const tipoContacto = isEmail ? 'email' : 'whatsapp';

    if (isEmail && !EMAIL_PATTERN.test(cleanContact)) {
      Swal.fire('Correo inválido', 'Revisa el formato de tu correo electrónico.', 'warning');
      return;
    }
    if (!isEmail && (!PHONE_PATTERN.test(cleanContact) || cleanContact.replace(/\D/g, '').length < 7)) {
      Swal.fire('Contacto inválido', 'Ingresa un correo electrónico válido o un número de WhatsApp (mínimo 7 dígitos).', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'suscriptores'), {
        nombre: cleanName,
        contacto: cleanContact.slice(0, 254),
        tipoContacto,
        fecha: serverTimestamp(),
        activo: true,
        origen: 'club_tienda'
      });

      trackLead('club_suscriptor');
      setJoined(true);
      setNombre('');
      setContacto('');
      try {
        localStorage.setItem('velas_club_joined', 'true');
      } catch {
        // ignore storage restrictions
      }

      if (isEmail) {
        sendClubWelcomeEmail({
          config: storeConfig,
          subscriberEmail: cleanContact,
          subscriberName: cleanName,
          couponCode: welcomeCoupon
        }).catch(() => {});
      }

      Swal.fire({
        icon: 'success',
        title: '¡Bienvenida/o al Club!',
        text: welcomeCoupon
          ? `Tu cupón de bienvenida es ${welcomeCoupon}. Puedes copiarlo o aplicarlo ahora mismo.`
          : 'Gracias por suscribirte. Te mantendremos al tanto de nuestras colecciones especiales.',
        confirmButtonColor: '#9a6234'
      });
    } catch (error) {
      console.error('Error registrando suscriptor:', error);
      Swal.fire('No pudimos completar el registro', 'Verifica tu correo o WhatsApp e intenta nuevamente.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCoupon = async () => {
    if (!welcomeCoupon) return;
    try {
      await navigator.clipboard.writeText(welcomeCoupon);
      Swal.fire({
        icon: 'success',
        title: `Cupón ${welcomeCoupon} copiado`,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 2000
      });
    } catch {
      Swal.fire('Tu cupón de bienvenida', welcomeCoupon, 'info');
    }
  };

  return (
    <section id="club-section" className="club-section" aria-labelledby="club-section-title">
      <div className="club-card">
        <span className="club-pill">💌 Club Velitas Vanesa</span>
        <h2 id="club-section-title" style={{ margin: '0.5rem 0 0.35rem', fontFamily: 'serif', fontSize: '1.8rem', color: '#1f2937' }}>
          {title}
        </h2>
        <p style={{ margin: '0 auto 1.25rem', maxWidth: '580px', fontSize: '0.94rem', color: '#57534e', lineHeight: 1.55 }}>
          {subtitle}
          {welcomeCoupon && !joined && (
            <strong style={{ color: '#9a6234' }}> ¡Recibe un cupón de bienvenida al instante!</strong>
          )}
        </p>

        {joined ? (
          <div className="club-joined-box">
            <div style={{ fontWeight: 700, color: '#065f46', fontSize: '0.98rem' }}>
              ✨ ¡Ya haces parte del Club Velitas Vanesa!
            </div>
            {welcomeCoupon && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
                <span style={{ fontSize: '0.84rem', color: '#374151' }}>Tu cupón de bienvenida:</span>
                <code style={{ background: '#ffffff', border: '1.5px dashed #9a6234', color: '#7c4a21', fontWeight: 800, fontSize: '1rem', padding: '0.3rem 0.85rem', borderRadius: '8px', letterSpacing: '0.6px' }}>
                  {welcomeCoupon}
                </code>
                <button type="button" onClick={handleCopyCoupon} className="btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
                  Copiar
                </button>
                {typeof onApplyWelcomeCoupon === 'function' && (
                  <button
                    type="button"
                    onClick={() => onApplyWelcomeCoupon(welcomeCoupon)}
                    className="btn-primary"
                    style={{ padding: '0.42rem 0.9rem', fontSize: '0.8rem' }}
                  >
                    Usar en el carrito
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="club-form">
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Tu nombre (opcional)"
              maxLength={150}
              aria-label="Tu nombre"
              className="club-input"
            />
            <input
              type="text"
              required
              value={contacto}
              onChange={(e) => setContacto(e.target.value)}
              placeholder="Tu correo o WhatsApp"
              maxLength={254}
              aria-label="Tu correo electrónico o número de WhatsApp"
              className="club-input"
            />
            <button type="submit" disabled={submitting} className="club-submit-btn">
              {submitting ? 'Registrando...' : 'Unirme al Club'}
            </button>
          </form>
        )}

        <p style={{ margin: '0.85rem 0 0', fontSize: '0.76rem', color: '#78716c' }}>
          Sin spam. Al registrarte aceptas nuestra{' '}
          <button
            type="button"
            onClick={onOpenPrivacy}
            style={{ background: 'none', border: 'none', padding: 0, color: '#9a6234', textDecoration: 'underline', cursor: 'pointer', fontSize: 'inherit', fontWeight: 600 }}
          >
            Política de Privacidad (Ley 1581)
          </button>.
        </p>
      </div>
    </section>
  );
}
