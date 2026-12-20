import { useMemo } from 'react';
import { getResponsiveCloudinaryUrl } from '../cloudinary';
import { formatCOP, getProductPriceBounds, normalizeVolumeTiers } from '../utils/storeHelpers';

export default function CartUpsellBar({
  cart = [],
  products = [],
  cartSubtotal = 0,
  cartTotalUnits = 0,
  ubicacion = 'bogota',
  storeConfig = {},
  volumeDiscountInfo = null,
  onQuickAdd
}) {
  const freeThreshold = Number(storeConfig.shippingFreeThreshold) || 0;
  const showFreeShipping = ubicacion === 'bogota' && freeThreshold > 0;
  const missingForFree = Math.max(0, freeThreshold - cartSubtotal);
  const freePct = freeThreshold > 0 ? Math.min(100, Math.round((cartSubtotal / freeThreshold) * 100)) : 0;

  const nextVolumeTier = useMemo(() => {
    if (!storeConfig.volumeDiscountEnabled) return null;
    const tiers = normalizeVolumeTiers(storeConfig.volumeTiers);
    if (!tiers.length) return null;
    return tiers.find((t) => cartTotalUnits < t.minQty) || null;
  }, [storeConfig.volumeDiscountEnabled, storeConfig.volumeTiers, cartTotalUnits]);

  const suggestions = useMemo(() => {
    const needsMore = (showFreeShipping && missingForFree > 0) || Boolean(nextVolumeTier);
    if (!needsMore) return [];
    const inCartIds = new Set(cart.map((item) => item.productId || item.id));
    const candidates = products
      .filter((p) => {
        if (!p || inCartIds.has(p.id)) return false;
        const stockNum = Number(p.stock);
        return Number.isNaN(stockNum) || stockNum > 0;
      })
      .map((p) => ({ product: p, price: getProductPriceBounds(p).minPrice }))
      .filter((x) => x.price > 0)
      .sort((a, b) => a.price - b.price);
    return candidates.slice(0, 2);
  }, [cart, products, showFreeShipping, missingForFree, nextVolumeTier]);

  if (!showFreeShipping && !nextVolumeTier && !volumeDiscountInfo?.activeTier) return null;

  return (
    <div className="cart-upsell-wrapper" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '0.95rem' }}>
      {showFreeShipping && (
        <div className={`cart-upsell-card ${missingForFree === 0 ? 'achieved' : 'pending'}`} style={{
          padding: '0.65rem 0.85rem',
          borderRadius: '10px',
          backgroundColor: missingForFree === 0 ? '#ecfdf5' : '#fffbeb',
          border: `1px solid ${missingForFree === 0 ? '#a7f3d0' : '#fde68a'}`
        }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 600, color: missingForFree === 0 ? '#065f46' : '#92400e', marginBottom: '0.35rem' }}>
            {missingForFree === 0
              ? '🎉 ¡Desbloqueaste ENVÍO GRATIS en Bogotá!'
              : `🚚 Te faltan $${formatCOP(missingForFree)} para Envío Gratis`}
          </div>
          <div style={{ height: '6px', backgroundColor: 'rgba(0,0,0,0.08)', borderRadius: '999px', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${freePct}%`,
              backgroundColor: missingForFree === 0 ? '#10b981' : '#f59e0b',
              transition: 'width 0.35s ease'
            }} />
          </div>
        </div>
      )}

      {(volumeDiscountInfo?.activeTier || nextVolumeTier) && (
        <div className="cart-upsell-volume" style={{
          padding: '0.55rem 0.85rem',
          borderRadius: '10px',
          backgroundColor: volumeDiscountInfo?.activeTier ? '#ecfdf5' : '#eff6ff',
          border: `1px solid ${volumeDiscountInfo?.activeTier ? '#a7f3d0' : '#bfdbfe'}`,
          fontSize: '0.8rem',
          fontWeight: 600,
          color: volumeDiscountInfo?.activeTier ? '#065f46' : '#1e40af'
        }}>
          {volumeDiscountInfo?.activeTier ? (
            <>
              🏷️ ¡Descuento por volumen aplicado ({volumeDiscountInfo.percent}% OFF)!
              {nextVolumeTier && (
                <span style={{ display: 'block', fontWeight: 500, marginTop: '0.2rem' }}>
                  Agrega <strong>{nextVolumeTier.minQty - cartTotalUnits}</strong> {nextVolumeTier.minQty - cartTotalUnits === 1 ? 'vela más' : 'velas más'} para subir a <strong>{nextVolumeTier.percent}% OFF</strong>.
                </span>
              )}
            </>
          ) : (
            <>
              🏷️ Agrega <strong>{nextVolumeTier.minQty - cartTotalUnits}</strong> {nextVolumeTier.minQty - cartTotalUnits === 1 ? 'vela más' : 'velas más'} y activa <strong>{nextVolumeTier.percent}% OFF</strong> por volumen.
            </>
          )}
        </div>
      )}

      {suggestions.length > 0 && (
        <div className="cart-upsell-suggestions" style={{
          backgroundColor: '#faf8f6',
          border: '1px solid #ebe3dc',
          borderRadius: '10px',
          padding: '0.6rem 0.75rem'
        }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.45rem' }}>
            ✨ Completa tu pedido rápido
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {suggestions.map(({ product, price }) => {
              const img = product.image || product.imageUrl || '/logo.jpg';
              return (
                <div key={product.id} style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                  <img
                    src={img.startsWith('/') ? img : getResponsiveCloudinaryUrl(img, 120)}
                    alt={product.nombre}
                    style={{ width: '38px', height: '38px', borderRadius: '7px', objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1f2937', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {product.nombre}
                    </div>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--primary-color)' }}>
                      ${formatCOP(price)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickAdd?.(product)}
                    style={{
                      padding: '0.32rem 0.65rem',
                      borderRadius: '7px',
                      border: 'none',
                      backgroundColor: 'var(--primary-color)',
                      color: '#ffffff',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      flexShrink: 0
                    }}
                  >
                    + Agregar
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
