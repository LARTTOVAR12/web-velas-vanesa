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
    <div className="cart-upsell-wrapper" style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
      {showFreeShipping && (
        <div
          className={`cart-upsell-card ${missingForFree === 0 ? 'achieved' : 'pending'}`}
          style={{
            padding: '12px 14px',
            borderRadius: '10px',
            backgroundColor: 'var(--store-raised)',
            border: '1px solid var(--store-hairline)'
          }}
        >
          <div className="tabular-nums" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 500, color: missingForFree === 0 ? '#16a34a' : 'var(--store-text)', marginBottom: '8px' }}>
            <span className="wax-dot" style={missingForFree === 0 ? { backgroundColor: '#16a34a' } : undefined} aria-hidden="true" />
            <span>
              {missingForFree === 0
                ? 'Envío gratis en Bogotá desbloqueado'
                : `Te faltan $${formatCOP(missingForFree)} para envío gratis en Bogotá`}
            </span>
          </div>
          <div style={{ height: '4px', backgroundColor: 'var(--store-hairline)', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${freePct}%`,
              backgroundColor: missingForFree === 0 ? '#16a34a' : 'var(--primary-color)',
              transition: 'width 300ms var(--ease-out)'
            }} />
          </div>
        </div>
      )}

      {(volumeDiscountInfo?.activeTier || nextVolumeTier) && (
        <div
          className="cart-upsell-volume tabular-nums"
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            backgroundColor: 'var(--store-raised)',
            border: '1px solid var(--store-hairline)',
            fontSize: '13px',
            fontWeight: 500,
            color: volumeDiscountInfo?.activeTier ? '#16a34a' : 'var(--store-text-secondary)'
          }}
        >
          {volumeDiscountInfo?.activeTier ? (
            <>
              Descuento por volumen aplicado ({volumeDiscountInfo.percent}%)
              {nextVolumeTier && (
                <span style={{ display: 'block', fontWeight: 400, color: 'var(--store-text-secondary)', marginTop: '4px' }}>
                  Agrega {nextVolumeTier.minQty - cartTotalUnits} {nextVolumeTier.minQty - cartTotalUnits === 1 ? 'vela más' : 'velas más'} para subir a {nextVolumeTier.percent}%
                </span>
              )}
            </>
          ) : (
            <>
              Agrega {nextVolumeTier.minQty - cartTotalUnits} {nextVolumeTier.minQty - cartTotalUnits === 1 ? 'vela más' : 'velas más'} y activa {nextVolumeTier.percent}% de descuento por volumen
            </>
          )}
        </div>
      )}

      {suggestions.length > 0 && (
        <div
          className="cart-upsell-suggestions"
          style={{
            backgroundColor: 'var(--store-bg)',
            border: '1px solid var(--store-hairline)',
            borderRadius: '12px',
            padding: '12px'
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--store-text-muted)', marginBottom: '10px' }}>
            Completa tu pedido
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {suggestions.map(({ product, price }) => {
              const img = product.image || product.imageUrl || '/logo.jpg';
              return (
                <div key={product.id} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <img
                    src={img.startsWith('/') ? img : getResponsiveCloudinaryUrl(img, 120)}
                    alt={product.nombre}
                    style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--store-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {product.nombre}
                    </div>
                    <div className="tabular-nums" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--primary-color)' }}>
                      ${formatCOP(price)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickAdd?.(product)}
                    className="btn-secondary"
                    style={{
                      minHeight: '32px',
                      padding: '0 10px',
                      fontSize: '12px',
                      flexShrink: 0
                    }}
                  >
                    Agregar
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
