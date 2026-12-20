import AccessibleModal from './AccessibleModal';
import { getResponsiveCloudinaryUrl } from '../cloudinary';
import { CloseIcon, HeartIcon } from './StoreIcons';
import { formatCOP, hasProductVariants, isOutOfStock } from '../utils/storeHelpers';

export default function FavoritesDrawer({
  isOpen,
  onClose,
  user,
  onOpenLogin,
  favoriteProducts,
  vacationMode,
  onOpenProduct,
  onAddToCart,
  onToggleFavorite
}) {
  return (
    <AccessibleModal
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="favorites-drawer-title"
      variant="drawer"
    >
      <div className="modal-header">
        <h2 id="favorites-drawer-title">Mis Favoritos ({favoriteProducts.length})</h2>
        <button type="button" className="btn-close" aria-label="Cerrar favoritos" onClick={onClose}>
          <CloseIcon />
        </button>
      </div>
      <div className="cart-body" style={{ padding: '1.5rem', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {!user && (
          <div style={{ backgroundColor: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '10px', padding: '0.85rem 1rem', fontSize: '0.84rem', color: '#9f1239' }}>
            <p style={{ margin: '0 0 0.5rem 0' }}>Inicia sesión con Google para guardar tus favoritos en todos tus dispositivos.</p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLogin();
              }}
              style={{ background: '#be123c', color: 'white', border: 'none', borderRadius: '6px', padding: '0.45rem 0.85rem', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}
            >
              Iniciar Sesión
            </button>
          </div>
        )}

        {favoriteProducts.length === 0 ? (
          <div style={{ textAlign: 'center', margin: 'auto', color: 'var(--text-muted)' }}>
            <HeartIcon filled={false} size={36} />
            <p style={{ marginTop: '1rem' }}>Aún no tienes velas en favoritos.</p>
            <p style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>Toca el corazón en cualquier vela para guardarla aquí.</p>
            <button type="button" className="btn-secondary" style={{ marginTop: '1rem' }} onClick={onClose}>
              Explorar Catálogo
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {favoriteProducts.map((item) => {
              const out = isOutOfStock(item);
              return (
                <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                  <button
                    type="button"
                    aria-label={`Ver detalles de ${item.nombre}`}
                    onClick={() => {
                      onClose();
                      onOpenProduct(item);
                    }}
                    style={{ border: 'none', padding: 0, background: 'none', cursor: 'pointer', flexShrink: 0, borderRadius: '12px' }}
                  >
                    <img
                      src={getResponsiveCloudinaryUrl(item.image || item.imageUrl, 160) || `https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=100&sig=${item.id}`}
                      alt={item.nombre}
                      width={64}
                      height={64}
                      loading="lazy"
                      decoding="async"
                      style={{ width: '64px', height: '64px', borderRadius: '12px', objectFit: 'cover', display: 'block' }}
                    />
                  </button>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenProduct(item);
                      }}
                      style={{
                        border: 'none',
                        background: 'none',
                        padding: 0,
                        margin: '0 0 0.25rem 0',
                        fontSize: '0.95rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        color: 'var(--text-main)',
                        textAlign: 'left',
                        width: '100%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        fontFamily: 'inherit'
                      }}
                    >
                      {item.nombre}
                    </button>
                    <p style={{ margin: '0 0 0.4rem 0', fontSize: '0.9rem', color: 'var(--primary-color)', fontWeight: 600 }}>
                      ${formatCOP(item.precio)}
                    </p>
                    <button
                      type="button"
                      disabled={out || vacationMode}
                      onClick={() => {
                        if (hasProductVariants(item)) {
                          onClose();
                          onOpenProduct(item);
                        } else {
                          onAddToCart(item);
                        }
                      }}
                      className="btn-primary"
                      style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem', opacity: (out || vacationMode) ? 0.5 : 1, cursor: (out || vacationMode) ? 'not-allowed' : 'pointer' }}
                    >
                      {out ? 'Agotado' : (hasProductVariants(item) ? 'Elegir opciones' : 'Añadir al carrito')}
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label={`Quitar ${item.nombre} de favoritos`}
                    onClick={() => onToggleFavorite(item)}
                    style={{ border: 'none', background: '#fff1f2', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
                  >
                    <HeartIcon filled={true} size={18} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AccessibleModal>
  );
}
