import AccessibleModal from './AccessibleModal';
import { CloseIcon, GoogleIcon } from './StoreIcons';

export default function LoginModal({ isOpen, onClose, onSignInWithGoogle }) {
  return (
    <AccessibleModal isOpen={isOpen} onClose={onClose} labelledBy="login-modal-title" zIndex={130}>
      <div className="modal-header">
        <h2 id="login-modal-title">Iniciar Sesión</h2>
        <button type="button" className="btn-close" aria-label="Cerrar ventana de inicio de sesión" onClick={onClose}>
          <CloseIcon />
        </button>
      </div>
      <div className="auth-body">
        <p className="auth-subtitle">Inicia sesión para guardar tus favoritos y gestionar tus pedidos.</p>
        <button type="button" onClick={onSignInWithGoogle} className="btn-google">
          <GoogleIcon />
          Continuar con Google
        </button>
      </div>
    </AccessibleModal>
  );
}
