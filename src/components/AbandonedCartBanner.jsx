import { useState, useEffect } from 'react';
import { formatCOP } from '../utils/storeHelpers';

export default function AbandonedCartBanner({
  cartCount = 0,
  cartSubtotal = 0,
  isCartOpen = false,
  onOpenCart
}) {
  const [dismissed, setDismissed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (cartCount <= 0) {
      setReady(false);
      return undefined;
    }
    const timer = setTimeout(() => setReady(true), 2500);
    return () => clearTimeout(timer);
  }, [cartCount]);

  if (!ready || dismissed || isCartOpen || cartCount <= 0) return null;

  return (
    <div className="abandoned-cart-pill" role="status">
      <button
        type="button"
        className="abandoned-cart-main"
        onClick={onOpenCart}
      >
        <span>🕯️</span>
        <span>
          Tienes <strong>{cartCount}</strong> {cartCount === 1 ? 'vela guardada' : 'velas guardadas'} (${formatCOP(cartSubtotal)}) · <u>Retomar pedido</u>
        </span>
      </button>
      <button
        type="button"
        className="abandoned-cart-close"
        aria-label="Ocultar recordatorio de carrito"
        onClick={() => setDismissed(true)}
      >
        ×
      </button>
    </div>
  );
}
