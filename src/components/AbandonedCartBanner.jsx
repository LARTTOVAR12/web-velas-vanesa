import { useState, useEffect } from 'react';
import { formatCOP } from '../utils/storeHelpers';
import { CloseIcon } from './StoreIcons';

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
        className="abandoned-cart-main tabular-nums"
        onClick={onOpenCart}
      >
        <span className="wax-dot" aria-hidden="true" />
        <span>
          <strong>{cartCount}</strong> {cartCount === 1 ? 'vela en tu carrito' : 'velas en tu carrito'} (${formatCOP(cartSubtotal)}) · <u>Retomar pedido</u>
        </span>
      </button>
      <button
        type="button"
        className="abandoned-cart-close"
        aria-label="Ocultar recordatorio de carrito"
        onClick={() => setDismissed(true)}
      >
        <CloseIcon size={14} />
      </button>
    </div>
  );
}
