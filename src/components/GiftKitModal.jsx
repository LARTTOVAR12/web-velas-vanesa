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
  { id: 'Empaque regalo con lazo', label: 'Empaque regalo con lazo' },
  { id: 'Empaque estándar + tarjeta', label: 'Tarjeta dedicatoria' }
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
      <div className="kit-modal-header" style={{ backgroundColor: 'var(--store-card)', borderBottom: '1px solid var(--store-hairline)' }}>
        <div>
          <span className="section-kicker" style={{ marginBottom: '4px' }}>
            <span className="wax-dot" aria-hidden="true" />
            Regalos personalizados
          </span>
          <h2 id="gift-kit-modal-title" style={{ margin: 0, fontFamily: 'Playfair Display, Georgia, serif', fontSize: '24px', fontWeight: 400, color: 'var(--store-text)' }}>
            Arma tu kit de regalo
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'var(--store-text-secondary)' }}>
            Combina tus velas favoritas, elige aromas y agrega tu dedicatoria
          </p>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar armador de kit">
          <CloseIcon size={18} />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="kit-modal-body" style={{ backgroundColor: 'var(--store-bg)' }}>
        {/* Paso 1: Tamaño del Kit */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--store-text-secondary)', marginBottom: '8px' }}>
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
                  <span style={{ fontWeight: 500, fontSize: '14px' }}>{preset.label}</span>
                  <span style={{ fontSize: '12px', opacity: selected ? 0.9 : 0.72 }}>{preset.subtitle}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Visualizador de espacios del kit */}
        <div className="kit-slots-strip" aria-live="polite" style={{ backgroundColor: 'var(--store-card)', border: '1px solid var(--store-hairline)', borderRadius: '12px', padding: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '8px', flexWrap: 'wrap' }}>
            <span className="tabular-nums" style={{ fontSize: '13px', fontWeight: 500, color: 'var(--store-text)' }}>
              Tu selección: {selectedSlots.length} de {kitSize} velas
            </span>
            {selectedSlots.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedSlots([])}
                style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: '12px', fontWeight: 500, cursor: 'pointer', padding: 0 }}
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
                    <span className="tabular-nums" style={{ fontSize: '12px', color: 'var(--store-text-muted)', fontWeight: 500 }}>Vela {idx + 1}</span>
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
                    <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--store-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {slot.product.nombre}
                    </div>
                    <div className="tabular-nums" style={{ fontSize: '11px', color: 'var(--store-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {[slot.tamano, slot.aroma].filter(Boolean).join(' · ') || `$${formatCOP(slot.price)}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(slot.slotId)}
                    aria-label={`Quitar ${slot.product.nombre} del kit`}
                    style={{ background: 'var(--store-raised)', color: 'var(--store-text-secondary)', border: 'none', width: '24px', height: '24px', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
                  >
                    <CloseIcon size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Paso 2: Catálogo para elegir velas */}
        <div style={{ marginTop: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
            <span className="tabular-nums" style={{ fontSize: '13px', fontWeight: 500, color: 'var(--store-text-secondary)' }}>
              2. Elige las velas {remainingSlots > 0 ? `(faltan ${remainingSlots})` : '(kit completo)'}
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar vela o aroma"
              style={{ height: '36px', padding: '0 12px', borderRadius: '8px', border: '1px solid var(--store-hairline)', backgroundColor: 'var(--store-card)', color: 'var(--store-text)', fontSize: '13px', minWidth: '185px', flex: '0 1 240px' }}
            />
          </div>

          {categories.length > 2 && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`filter-chip ${categoryFilter === cat ? 'active' : ''}`}
                  style={{ height: '30px', padding: '0 10px', fontSize: '12px' }}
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
        <div className="kit-packaging-box" style={{ marginTop: '16px', backgroundColor: 'var(--store-card)', border: '1px solid var(--store-hairline)', borderRadius: '12px', padding: '14px' }}>
          <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--store-text-secondary)', marginBottom: '10px' }}>
            3. Presentación y dedicatoria (opcional)
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
            {PACKAGING_OPTIONS.map((opt) => {
              const active = packaging === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPackaging(opt.id)}
                  className={`kit-packaging-btn ${active ? 'active' : ''}`}
                  style={{
                    height: '34px',
                    padding: '0 12px',
                    borderRadius: '8px',
                    border: active ? '1px solid var(--primary-color)' : '1px solid var(--store-hairline)',
                    backgroundColor: active ? 'var(--store-raised)' : 'var(--store-bg)',
                    color: 'var(--store-text)',
                    fontSize: '13px',
                    fontWeight: active ? 500 : 400,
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
            placeholder="Escribe tu mensaje de regalo"
            style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--store-hairline)', backgroundColor: 'var(--store-bg)', color: 'var(--store-text)', fontSize: '13px', fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box' }}
          />
        </div>
      </div>

      {/* Sticky Footer */}
      <div className="kit-modal-footer" style={{ backgroundColor: 'var(--store-card)', borderTop: '1px solid var(--store-hairline)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
            <span className="kit-total-price tabular-nums" style={{ fontWeight: 500, fontSize: '18px', color: 'var(--store-text)' }}>
              ${formatCOP(kitFinalEstimate)}
            </span>
            {kitVolumeInfo.discountAmount > 0 && (
              <span className="tabular-nums" style={{ fontSize: '13px', color: '#16a34a', fontWeight: 500 }}>
                Ahorras ${formatCOP(kitVolumeInfo.discountAmount)} ({kitVolumeInfo.percent}%)
              </span>
            )}
            {kitVolumeInfo.discountAmount === 0 && projectedVolumeInfo.discountAmount > 0 && selectedSlots.length > 0 && (
              <span className="tabular-nums" style={{ fontSize: '12px', color: '#16a34a', fontWeight: 500 }}>
                Con tu carrito aplicas {projectedVolumeInfo.percent}% por volumen
              </span>
            )}
          </div>
          <div className="tabular-nums" style={{ fontSize: '12px', color: qualifiesFreeShipping ? '#16a34a' : 'var(--store-text-muted)', fontWeight: qualifiesFreeShipping ? 500 : 400 }}>
            {selectedSlots.length === 0
              ? 'Selecciona al menos 2 velas para armar tu kit'
              : qualifiesFreeShipping
                ? 'Incluye envío gratis en Bogotá y Sabana'
                : (missingForFreeShipping > 0
                    ? `Te faltan $${formatCOP(missingForFreeShipping)} para envío gratis en Bogotá`
                    : (remainingSlots > 0 ? `Puedes agregar ${remainingSlots} vela(s) más o llevar estas ${selectedSlots.length}` : 'Kit listo para agregar'))}
          </div>
        </div>

        <button
          type="button"
          disabled={!canConfirm}
          onClick={handleConfirm}
          className="btn-primary"
          style={{ minHeight: '40px', padding: '0 20px' }}
        >
          {canConfirm
            ? `Agregar kit al carrito (${selectedSlots.length})`
            : `Elige ${Math.max(1, 2 - selectedSlots.length)} vela(s) más`}
        </button>
      </div>
    </AccessibleModal>
  );
}
