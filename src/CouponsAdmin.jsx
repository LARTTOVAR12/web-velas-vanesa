import { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { formatCOP, toIsoDateString } from './utils/storeHelpers';
import Swal from 'sweetalert2';

const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
);

const PlusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
);

const EditIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
);

const getTodayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const EMPTY_COUPON = {
  code: '',
  type: 'percentage',
  value: '',
  minPurchase: '',
  maxUses: '',
  expiresAt: '',
  active: true
};

export default function CouponsAdmin() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingCouponId, setEditingCouponId] = useState(null);
  const [newCoupon, setNewCoupon] = useState(EMPTY_COUPON);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "coupons"), (snapshot) => {
      const couponsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setCoupons(couponsData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching coupons:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAddCoupon = async (e) => {
    e.preventDefault();
    const codeUpper = newCoupon.code.trim().toUpperCase();
    const parsedValue = parseFloat(newCoupon.value);
    if (!codeUpper || Number.isNaN(parsedValue) || parsedValue <= 0) {
      Swal.fire('Atención', 'Ingresa un código y un valor de descuento mayor a 0.', 'warning');
      return;
    }

    if (newCoupon.type === 'percentage' && parsedValue > 100) {
      Swal.fire('Atención', 'El descuento en porcentaje no puede superar el 100%.', 'warning');
      return;
    }

    const parsedMinPurchase = String(newCoupon.minPurchase ?? '').trim() === ''
      ? null
      : Number(newCoupon.minPurchase);
    if (parsedMinPurchase !== null && (Number.isNaN(parsedMinPurchase) || parsedMinPurchase < 0)) {
      Swal.fire('Atención', 'El monto mínimo debe ser un número mayor o igual a 0.', 'warning');
      return;
    }

    const parsedMaxUses = String(newCoupon.maxUses ?? '').trim() === ''
      ? null
      : parseInt(newCoupon.maxUses, 10);
    if (parsedMaxUses !== null && (Number.isNaN(parsedMaxUses) || parsedMaxUses < 1)) {
      Swal.fire('Atención', 'El límite de usos debe ser al menos 1.', 'warning');
      return;
    }

    // Check if code already exists (excluding currently edited coupon)
    if (coupons.some(c => c.code === codeUpper && c.id !== editingCouponId)) {
      Swal.fire('Atención', 'Ya existe un cupón con ese código.', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        code: codeUpper,
        type: newCoupon.type,
        value: parsedValue,
        minPurchase: parsedMinPurchase,
        maxUses: parsedMaxUses,
        expiresAt: newCoupon.expiresAt ? newCoupon.expiresAt.trim() : null,
        active: newCoupon.active,
      };

      if (editingCouponId) {
        await updateDoc(doc(db, "coupons", editingCouponId), payload);
      } else {
        await addDoc(collection(db, "coupons"), {
          ...payload,
          usedCount: 0,
          createdAt: new Date().toISOString()
        });
      }
      
      setNewCoupon(EMPTY_COUPON);
      setEditingCouponId(null);
      Swal.fire({
        icon: 'success',
        title: editingCouponId ? 'Cupón actualizado' : 'Cupón creado',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000
      });
    } catch (error) {
      console.error("Error saving coupon:", error);
      Swal.fire('Error', 'No se pudo guardar el cupón', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditCoupon = (coupon) => {
    setEditingCouponId(coupon.id);
    setNewCoupon({
      code: coupon.code || '',
      type: coupon.type || 'percentage',
      value: coupon.value ?? '',
      minPurchase: coupon.minPurchase ?? '',
      maxUses: coupon.maxUses ?? '',
      expiresAt: coupon.expiresAt || '',
      active: Boolean(coupon.active),
    });
  };

  const handleCancelEdit = () => {
    setEditingCouponId(null);
    setNewCoupon(EMPTY_COUPON);
  };

  const toggleCouponStatus = async (id, currentStatus) => {
    try {
      await updateDoc(doc(db, "coupons", id), { active: !currentStatus });
    } catch (error) {
      console.error("Error updating coupon:", error);
      Swal.fire('Error', 'No se pudo actualizar el cupón', 'error');
    }
  };

  const handleDeleteCoupon = async (id) => {
    try {
      const result = await Swal.fire({
        title: '¿Estás seguro?',
        text: "Este cupón se eliminará permanentemente.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, eliminar'
      });

      if (result.isConfirmed) {
        await deleteDoc(doc(db, "coupons", id));
        if (editingCouponId === id) {
          setEditingCouponId(null);
          setNewCoupon(EMPTY_COUPON);
        }
        Swal.fire({ icon: 'success', title: 'Eliminado', toast: true, position: 'top-end', showConfirmButton: false, timer: 3000 });
      }
    } catch (error) {
      console.error("Error deleting coupon:", error);
      Swal.fire('Error', 'No se pudo eliminar el cupón.', 'error');
    }
  };

  return (
    <>
      <div className="main-header">
        <h1>Cupones de Descuento</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        
        {/* CREATE / EDIT COUPON FORM */}
        <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
          <h3 style={{ marginBottom: '1.5rem', color: '#374151' }}>{editingCouponId ? 'Editar Cupón' : 'Crear Nuevo Cupón'}</h3>
          <form onSubmit={handleAddCoupon} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            
            <div className="form-group">
              <label>Código del Cupón</label>
              <input
                type="text"
                required
                value={newCoupon.code}
                onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                placeholder="Ej: MAMA20"
                style={{ textTransform: 'uppercase' }}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Tipo de Descuento</label>
                <select 
                  value={newCoupon.type}
                  onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '10px', border: '1px solid var(--border-color)', backgroundColor: '#faf8f6' }}
                >
                  <option value="percentage">Porcentaje (%)</option>
                  <option value="fixed">Valor Fijo ($)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Valor</label>
                <input
                  type="number"
                  required
                  min="1"
                  max={newCoupon.type === 'percentage' ? '100' : undefined}
                  step="0.01"
                  value={newCoupon.value}
                  onChange={(e) => setNewCoupon({ ...newCoupon, value: e.target.value })}
                  placeholder={newCoupon.type === 'percentage' ? "Ej: 15" : "Ej: 10000"}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Compra Mínima ($ opcional)</label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={newCoupon.minPurchase}
                  onChange={(e) => setNewCoupon({ ...newCoupon, minPurchase: e.target.value })}
                  placeholder="Ej: 50000"
                />
              </div>

              <div className="form-group">
                <label>Límite de Usos (opcional)</label>
                <input
                  type="number"
                  min="1"
                  value={newCoupon.maxUses}
                  onChange={(e) => setNewCoupon({ ...newCoupon, maxUses: e.target.value })}
                  placeholder="Ej: 50"
                />
              </div>
            </div>

            <div className="form-group">
              <label>Fecha de Vencimiento (opcional)</label>
              <input
                type="date"
                value={newCoupon.expiresAt}
                onChange={(e) => setNewCoupon({ ...newCoupon, expiresAt: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
              <input 
                type="checkbox" 
                id="activeStatus"
                checked={newCoupon.active}
                onChange={(e) => setNewCoupon({ ...newCoupon, active: e.target.checked })}
                style={{ width: '1.2rem', height: '1.2rem', accentColor: 'var(--primary-color)' }}
              />
              <label htmlFor="activeStatus" style={{ cursor: 'pointer', margin: 0, fontWeight: 'bold' }}>Cupón activo</label>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
              {editingCouponId && (
                <button type="button" onClick={handleCancelEdit} className="btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={isSaving || !newCoupon.code.trim() || !newCoupon.value}
                className="btn-primary"
                style={{ flex: 1, display: 'flex', justifyContent: 'center' }}
              >
                <PlusIcon />
                {editingCouponId ? 'Guardar Cambios' : 'Crear Cupón'}
              </button>
            </div>
          </form>
        </div>

        {/* COUPONS LIST */}
        <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
          <h3 style={{ marginBottom: '1.5rem', color: '#374151' }}>Tus Cupones ({coupons.length})</h3>
          
          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>Cargando cupones...</div>
          ) : coupons.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', border: '2px dashed #e5e7eb', borderRadius: '12px', color: '#9ca3af' }}>
              <p style={{ fontWeight: 'bold' }}>No tienes cupones de descuento.</p>
              <p style={{ fontSize: '0.9rem' }}>Crea tu primer cupón para aumentar tus ventas.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Descuento</th>
                    <th>Condiciones</th>
                    <th>Usos</th>
                    <th>Estado</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.map(coupon => {
                    const today = getTodayISO();
                    const expiresIso = toIsoDateString(coupon.expiresAt);
                    const isExpired = Boolean(expiresIso && expiresIso < today);
                    const usedCount = Number(coupon.usedCount || 0);
                    const isExhausted = Boolean(coupon.maxUses && usedCount >= coupon.maxUses);
                    return (
                    <tr key={coupon.id}>
                      <td>
                        <span style={{ backgroundColor: '#f3f4f6', padding: '0.4rem 0.8rem', borderRadius: '6px', fontWeight: 'bold', letterSpacing: '1px', color: '#1f2937' }}>
                          {coupon.code}
                        </span>
                      </td>
                      <td style={{ fontWeight: 'bold', color: 'var(--primary-color)' }}>
                        {coupon.type === 'percentage' ? `${Number(coupon.value) || 0}% OFF` : `$${formatCOP(coupon.value)} OFF`}
                      </td>
                      <td style={{ fontSize: '0.82rem', color: '#4b5563' }}>
                        {coupon.minPurchase ? (
                          <div>Mín: ${formatCOP(coupon.minPurchase)}</div>
                        ) : null}
                        {expiresIso ? (
                          <div style={{ color: isExpired ? '#dc2626' : '#4b5563', fontWeight: isExpired ? 'bold' : 'normal' }}>
                            {isExpired ? `Expiró ${expiresIso}` : `Hasta ${expiresIso}`}
                          </div>
                        ) : null}
                        {!coupon.minPurchase && !expiresIso && <span style={{ color: '#6b7280' }}>Sin restricciones</span>}
                      </td>
                      <td style={{ fontSize: '0.85rem', fontWeight: 600, color: isExhausted ? '#dc2626' : '#374151' }}>
                        {coupon.maxUses ? `${usedCount} / ${coupon.maxUses}` : `${usedCount} / ∞`}
                      </td>
                      <td>
                        <button 
                          onClick={() => toggleCouponStatus(coupon.id, coupon.active)}
                          style={{ 
                            border: 'none', 
                            background: coupon.active && !isExpired && !isExhausted ? '#ecfdf5' : '#fee2e2', 
                            color: coupon.active && !isExpired && !isExhausted ? '#059669' : '#dc2626',
                            padding: '0.3rem 0.8rem',
                            borderRadius: '999px',
                            fontSize: '0.8rem',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                            transition: 'opacity 0.2s'
                          }}
                          title="Clic para cambiar estado"
                        >
                          {!coupon.active ? 'Inactivo' : isExpired ? 'Expirado' : isExhausted ? 'Agotado' : 'Activo'}
                        </button>
                      </td>
                      <td className="actions-cell">
                        <button onClick={() => handleEditCoupon(coupon)} className="btn-icon edit" title="Editar cupón">
                          <EditIcon />
                        </button>
                        <button onClick={() => handleDeleteCoupon(coupon.id)} className="btn-icon delete" title="Eliminar cupón">
                          <TrashIcon />
                        </button>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </>
  );
}
