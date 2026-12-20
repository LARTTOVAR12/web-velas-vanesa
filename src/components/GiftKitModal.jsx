import { useState, useMemo, useEffect } from 'react';
import AccessibleModal from './AccessibleModal';
import { CloseIcon } from './StoreIcons';
import { getResponsiveCloudinaryUrl } from '../cloudinary';
import {
  formatCOP,
  isOutOfStock,
  isTrackedStock,
  getProductVariantPrice,
  getVolumeDiscountInfo
} from '../utils/storeHelpers';

const KIT_PRESETS = [
  { size: 2, label: 'Kit Dúo', subtitle: '2 velas · Detalle especial' },
  { size: 3, label: 'Kit Trío', subtitle: '3 velas · Más elegido' },
  { size: 4, label: 'Kit Celebración', subtitle: '4 velas · Caja regalo' },
  { size: 6, label: 'Pack Regalo', subtitle: '6 velas · Ideal eventos' }
];

const PACKAGING_OPTIONS = [
  { id: 'Empaque regalo con lazo', label: '🎁 Empaque regalo con lazo' },
  { id: 'Empaque estándar + tarjeta', label: '💌 Tarjeta dedicatoria' }
];

export default function GiftKitModal({
  isOpen,
  onClose,
  initialSize = 3,
  products = [],
  cart = [],
  storeConfig = {},
  onConfirmKit
}) {
  const [kitSize, setKitSize] = useState(initialSize);
  const [selectedSlots, setSelectedSlots] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [variantChoices, setVariantChoices] = useState({});
  const [packaging, setPackaging] = useState(PACKAGING_OPTIONS[0].id);
  const [dedication, setDedication] = useState('');

  useEffect(() => {
    if (isOpen) {
      const nextSize = initialSize || 3;
      setKitSize(nextSize);
      setSelectedSlots((prev) => prev.slice(0, nextSize));
    }
  }, [isOpen, initialSize]);

  const availableProducts = useMemo(
    () => products.filter((p) => !isOutOfStock(p)),
    [products]
  );

  const categories = useMemo(() => {
    const unique = new Set(availableProducts.map((p) => p.categoria || 'Sin Categoría'));
    return ['Todas', ...Array.from(unique)];
  }, [availableProducts]);

  const filteredProducts = useMemo(() => {
    const normalize = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const terms = normalize(search).split(' ').filter(Boolean);
    return availableProducts.filter((item) => {
      const cat = item.categoria || 'Sin Categoría';
      if (categoryFilter !== 'Todas' && cat !== categoryFilter) return false;
      if (terms.length === 0) return true;
      const aromasText = Array.isArray(item.aromas) ? item.aromas.join(' ') : '';
      const haystack = normalize(`${item.nombre || ''} ${item.descripcion || ''} ${cat} ${aromasText}`);
      return terms.every((term) => haystack.includes(term));
    });
  }, [availableProducts, search, categoryFilter]);

  const getChosenVariant = (product) => {
    const existing = variantChoices[product.id] || {};
    const defaultTamano = Array.isArray(product.tamanos) && product.tamanos.length > 0 ? product.tamanos[0] : '';
    const defaultAroma = Array.isArray(product.aromas) && product.aromas.length > 0 ? product.aromas[0] : '';
    return {
      tamano: existing.tamano ?? defaultTamano,
      aroma: existing.aroma ?? defaultAroma
    };
  };

  const getUsedStockForProduct = (productId) => {
    const inCart = cart
      .filter((item) => String(item.id) === String(productId))
      .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    const inKit = selectedSlots.filter((slot) => String(slot.product.id) === String(productId)).length;
    return inCart + inKit;
  };

  const handleSelectSize = (nextSize) => {
    setKitSize(nextSize);
    setSelectedSlots((prev) => (prev.length > nextSize ? prev.slice(0, nextSize) : prev));
  };

  const handleAddSlot = (product) => {
    if (selectedSlots.length >= kitSize) return;
    if (isTrackedStock(product) && getUsedStockForProduct(product.id) >= product.stock) return;

    const { tamano, aroma } = getChosenVariant(product);
    const price = getProductVariantPrice(product, tamano);
    setSelectedSlots((prev) => [
      ...prev,
      {
        slotId: `${product.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        product,
        tamano,
        aroma,
        price
      }
    ]);
  };

  const handleRemoveSlot = (slotId) => {
    setSelectedSlots((prev) => prev.filter((s) => s.slotId !== slotId));
  };

  const kitSubtotal = useMemo(
    () => selectedSlots.reduce((sum, slot) => sum + (Number(slot.price) || 0), 0),
    [selectedSlots]
  );

  const existingCartUnits = useMemo(
    () => cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    [cart]
  );

  const existingCartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + (Number(item.precio) || 0) * (Number(item.quantity) || 1), 0),
    [cart]
  );

  const projectedUnits = existingCartUnits + selectedSlots.length;
  const projectedSubtotal = existingCartSubtotal + kitSubtotal;
  const kitVolumeInfo = useMemo(
    () => getVolumeDiscountInfo(selectedSlots.length, kitSubtotal, storeConfig),
    [selectedSlots.length, kitSubtotal, storeConfig]
  );
  const projectedVolumeInfo = useMemo(
    () => getVolumeDiscountInfo(projectedUnits, projectedSubtotal, storeConfig),
    [projectedUnits, projectedSubtotal, storeConfig]
  );

  const freeShippingThreshold = Number(storeConfig.shippingFreeThreshold) || 0;
  const qualifiesFreeShipping = freeShippingThreshold > 0 && projectedSubtotal >= freeShippingThreshold;
  const missingForFreeShipping = freeShippingThreshold > 0
    ? Math.max(0, freeShippingThreshold - projectedSubtotal)
    : 0;

  const activePreset = KIT_PRESETS.find((p) => p.size === kitSize) || KIT_PRESETS[1];
  const remainingSlots = Math.max(0, kitSize - selectedSlots.length);
  const canConfirm = selectedSlots.length >= 2;
  const kitFinalEstimate = Math.max(0, kitSubtotal - kitVolumeInfo.discountAmount);

  const handleConfirm = () => {
    if (!canConfirm) return;
    onConfirmKit({
      items: selectedSlots.map((slot) => ({
        product: slot.product,
        aroma: slot.aroma,
        tamano: slot.tamano
      })),
      kitLabel: `${activePreset.label} (${selectedSlots.length} velas)`,
      packaging,
      dedication: dedication.trim()
    });
    setSelectedSlots([]);
    setDedication('');
    setSearch('');
    setCategoryFilter('Todas');
  };

  return (
    <AccessibleModal
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="gift-kit-modal-title"
      zIndex={1050}
      contentClassName="kit-modal-content"
    >
      {/* Header */}
      <div className="kit-modal-header">
        <div>
          <h2 id="gift-kit-modal-title" style={{ margin: 0, fontFamily: 'serif', fontSize: '1.45rem', color: '#1f2937' }}>
            🎁 Arma tu Kit de Regalo
          </h2>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: '#6b7280' }}>
            Combina tus velas favoritas, elige aromas y agrega tu dedicatoria.
          </p>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar armador de kit">
          <CloseIcon />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="kit-modal-body">
        {/* Paso 1: Tamaño del Kit */}
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#9a6234', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: '0.5rem' }}>
            1. Elige el tamaño de tu kit
          </div>
          <div className="kit-presets-row" role="radiogroup" aria-label="Tamaño del kit de regalo">
            {KIT_PRESETS.map((preset) => {
              const selected = kitSize === preset.size;
              return (
                <button
                  key={preset.size}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleSelectSize(preset.size)}
                  className={`kit-preset-btn ${selected ? 'active' : ''}`}
                >
                  <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{preset.label}</span>
                  <span style={{ fontSize: '0.74rem', opacity: selected ? 0.92 : 0.72 }}>{preset.subtitle}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Visualizador de espacios del kit */}
        <div className="kit-slots-strip" aria-live="polite">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#1f2937' }}>
              Tu selección: {selectedSlots.length} de {kitSize} velas
            </span>
            {selectedSlots.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedSlots([])}
                style={{ background: 'none', border: 'none', color: '#b91c1c', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer', padding: 0 }}
              >
                Vaciar kit
              </button>
            )}
          </div>
          <div className="kit-slots-grid">
            {Array.from({ length: kitSize }).map((_, idx) => {
              const slot = selectedSlots[idx];
              if (!slot) {
                return (
                  <div key={`empty-${idx}`} className="kit-slot empty">
                    <span style={{ fontSize: '0.75rem', color: '#9ca3af', fontWeight: 600 }}>Vela {idx + 1}</span>
                  </div>
                );
              }
              return (
                <div key={slot.slotId} className="kit-slot filled">
                  <img
                    src={getResponsiveCloudinaryUrl(slot.product.image || slot.product.imageUrl, 120) || '/logo.jpg'}
                    alt={slot.product.nombre}
                    width={36}
                    height={36}
                    style={{ width: '36px', height: '36px', borderRadius: '6px', objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#1f2937', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {slot.product.nombre}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#6b7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {[slot.tamano, slot.aroma].filter(Boolean).join(' · ') || `$${formatCOP(slot.price)}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(slot.slotId)}
                    aria-label={`Quitar ${slot.product.nombre} del kit`}
                    style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', width: '22px', height: '22px', borderRadius: '50%', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Paso 2: Catálogo para elegir velas */}
        <div style={{ marginTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#9a6234', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
              2. Elige las velas {remainingSlots > 0 ? `(faltan ${remainingSlots})` : '(¡kit completo!)'}
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar vela o aroma..."
              style={{ padding: '0.42rem 0.75rem', borderRadius: '999px', border: '1px solid #d1d5db', fontSize: '0.84rem', minWidth: '185px', flex: '0 1 240px' }}
            />
          </div>

          {categories.length > 2 && (
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  style={{
                    padding: '0.28rem 0.7rem',
                    borderRadius: '999px',
                    border: categoryFilter === cat ? '1px solid var(--primary-color)' : '1px solid #e5e7eb',
                    backgroundColor: categoryFilter === cat ? '#fffaf5' : '#ffffff',
                    color: categoryFilter === cat ? 'var(--primary-color)' : '#4b5563',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {filteredProducts.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#6b7280', fontSize: '0.88rem', padding: '1.5rem 0' }}>
              No encontramos velas disponibles con ese filtro.
            </p>
          ) : (
            <div className="kit-products-grid">
              {filteredProducts.map((product) => {
                const { tamano, aroma } = getChosenVariant(product);
                const livePrice = getProductVariantPrice(product, tamano);
                const usedCount = getUsedStockForProduct(product.id);
                const stockLeft = isTrackedStock(product) ? Math.max(0, product.stock - usedCount) : null;
                const noMoreStock = stockLeft !== null && stockLeft <= 0;
                const kitFull = selectedSlots.length >= kitSize;
                const countInKit = selectedSlots.filter((s) => String(s.product.id) === String(product.id)).length;

                return (
                  <article key={product.id} className="kit-product-card">
                    <img
                      src={getResponsiveCloudinaryUrl(product.image || product.imageUrl, 360) || '/logo.jpg'}
                      alt={product.nombre}
                      loading="lazy"
                      decoding="async"
                      className="kit-product-img"
                    />
                    <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.35rem' }}>
                      <h3 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 700, color: '#1f2937', lineHeight: 1.3 }}>
                        {product.nombre}
                      </h3>
                      {countInKit > 0 && (
                        <span style={{ fontSize: '0.7rem', fontWeight: 700, backgroundColor: '#dcfce7', color: '#166534', padding: '0.12rem 0.45rem', borderRadius: '999px', whiteSpace: 'nowrap' }}>
                          ×{countInKit}
                        </span>
                      )}
                    </header>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--primary-color)' }}>
                          ${formatCOP(livePrice)}
                        </span>
                        {stockLeft !== null && (
                          <span style={{ fontSize: '0.72rem', color: stockLeft <= 2 ? '#b45309' : '#6b7280' }}>
                            {stockLeft === 0 ? 'Sin stock extra' : `${stockLeft} disp.`}
                          </span>
                        )}
                      </div>

                      {Array.isArray(product.tamanos) && product.tamanos.length > 0 && (
                        <select
                          aria-label={`Tamaño para ${product.nombre}`}
                          value={tamano}
                          onChange={(e) => setVariantChoices((prev) => ({
                            ...prev,
                            [product.id]: { ...getChosenVariant(product), tamano: e.target.value }
                          }))}
                          style={{ width: '100%', padding: '0.3rem 0.45rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.76rem', backgroundColor: '#fff' }}
                        >
                          {product.tamanos.map((t) => (
                            <option key={t} value={t}>
                              {t} · ${formatCOP(getProductVariantPrice(product, t))}
                            </option>
                          ))}
                        </select>
                      )}

                      {Array.isArray(product.aromas) && product.aromas.length > 0 && (
                        <select
                          aria-label={`Aroma para ${product.nombre}`}
                          value={aroma}
                          onChange={(e) => setVariantChoices((prev) => ({
                            ...prev,
                            [product.id]: { ...getChosenVariant(product), aroma: e.target.value }
                          }))}
                          style={{ width: '100%', padding: '0.3rem 0.45rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.76rem', backgroundColor: '#fff' }}
                        >
                          {product.aromas.map((a) => (
                            <option key={a} value={a}>{a}</option>
                          ))}
                        </select>
                      )}
                    </div>

                    <footer style={{ marginTop: 'auto', paddingTop: '0.35rem' }}>
                      <button
                        type="button"
                        disabled={kitFull || noMoreStock}
                        onClick={() => handleAddSlot(product)}
                        className="kit-add-btn"
                      >
                        {noMoreStock ? 'Límite stock' : (kitFull ? 'Kit lleno' : '+ Agregar al kit')}
                      </button>
                    </footer>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Paso 3: Presentación y dedicatoria */}
        <div className="kit-packaging-box" style={{ marginTop: '1.15rem', backgroundColor: '#faf8f6', border: '1px solid #ece3da', borderRadius: '10px', padding: '0.9rem' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#9a6234', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: '0.55rem' }}>
            3. Presentación y dedicatoria (opcional)
          </div>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.7rem' }}>
            {PACKAGING_OPTIONS.map((opt) => {
              const active = packaging === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPackaging(opt.id)}
                  className={`kit-packaging-btn ${active ? 'active' : ''}`}
                  style={{
                    padding: '0.38rem 0.72rem',
                    borderRadius: '999px',
                    border: active ? '1.5px solid var(--primary-color)' : '1px solid #d1d5db',
                    backgroundColor: active ? '#fffaf5' : '#ffffff',
                    color: active ? '#7c4a21' : '#374151',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <textarea
            rows={2}
            maxLength={220}
            value={dedication}
            onChange={(e) => setDedication(e.target.value)}
            placeholder="Escribe tu mensaje de regalo (ej: ¡Feliz cumpleaños! Que ilumine tus días...)"
            style={{ width: '100%', padding: '0.55rem 0.7rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem', fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box' }}
          />
        </div>
      </div>

      {/* Sticky Footer */}
      <div className="kit-modal-footer">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className="kit-total-price" style={{ fontWeight: 800, fontSize: '1.1rem', color: '#1f2937' }}>
              ${formatCOP(kitFinalEstimate)}
            </span>
            {kitVolumeInfo.discountAmount > 0 && (
              <span style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 700 }}>
                ¡Ahorras ${formatCOP(kitVolumeInfo.discountAmount)} ({kitVolumeInfo.percent}% dto.)!
              </span>
            )}
            {kitVolumeInfo.discountAmount === 0 && projectedVolumeInfo.discountAmount > 0 && selectedSlots.length > 0 && (
              <span style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 600 }}>
                Con tu carrito aplicas {projectedVolumeInfo.percent}% dto. por volumen
              </span>
            )}
          </div>
          <div style={{ fontSize: '0.76rem', color: qualifiesFreeShipping ? '#059669' : '#6b7280', fontWeight: qualifiesFreeShipping ? 600 : 400 }}>
            {selectedSlots.length === 0
              ? 'Selecciona al menos 2 velas para armar tu kit'
              : qualifiesFreeShipping
                ? '🚚 ¡Incluye envío gratis en Bogotá y Sabana!'
                : (missingForFreeShipping > 0
                    ? `Te faltan $${formatCOP(missingForFreeShipping)} para envío gratis en Bogotá`
                    : (remainingSlots > 0 ? `Puedes agregar ${remainingSlots} vela(s) más o llevar estas ${selectedSlots.length}` : '✅ ¡Tu kit está listo!'))}
          </div>
        </div>

        <button
          type="button"
          disabled={!canConfirm}
          onClick={handleConfirm}
          className="kit-confirm-btn"
        >
          {canConfirm
            ? `Agregar Kit al Carrito (${selectedSlots.length})`
            : `Elige ${Math.max(1, 2 - selectedSlots.length)} vela(s) más`}
        </button>
      </div>
    </AccessibleModal>
  );
}
