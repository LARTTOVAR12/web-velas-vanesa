import { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import Swal from 'sweetalert2';

const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
);

const PlusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
);

export default function CouponsAdmin() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    type: 'percentage', // 'percentage' or 'fixed'
    value: '',
    active: true
  });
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
    if (!codeUpper || !newCoupon.value) return;

    // Check if code already exists
    if (coupons.some(c => c.code === codeUpper)) {
      Swal.fire('Atención', 'Ya existe un cupón con ese código.', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      await addDoc(collection(db, "coupons"), {
        code: codeUpper,
        type: newCoupon.type,
        value: parseFloat(newCoupon.value),
        active: newCoupon.active,
        createdAt: new Date().toISOString()
      });
      
      setNewCoupon({ code: '', type: 'percentage', value: '', active: true });
      Swal.fire({
        icon: 'success',
        title: 'Cupón creado',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000
      });
    } catch (error) {
      console.error("Error creating coupon:", error);
      Swal.fire('Error', 'No se pudo crear el cupón', 'error');
    } finally {
      setIsSaving(false);
    }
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
        Swal.fire({ icon: 'success', title: 'Eliminado', toast: true, position: 'top-end', showConfirmButton: false, timer: 3000 });
      }
    } catch (error) {
      console.error("Error deleting coupon:", error);
    }
  };

  return (
    <>
      <div className="main-header">
        <h1>Cupones de Descuento</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem', alignItems: 'start' }}>
        
        {/* CREATE COUPON FORM */}
        <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
          <h3 style={{ marginBottom: '1.5rem', color: '#374151' }}>Crear Nuevo Cupón</h3>
          <form onSubmit={handleAddCoupon} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            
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
                  step="0.01"
                  value={newCoupon.value}
                  onChange={(e) => setNewCoupon({ ...newCoupon, value: e.target.value })}
                  placeholder={newCoupon.type === 'percentage' ? "Ej: 15" : "Ej: 10000"}
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
              <input 
                type="checkbox" 
                id="activeStatus"
                checked={newCoupon.active}
                onChange={(e) => setNewCoupon({ ...newCoupon, active: e.target.checked })}
                style={{ width: '1.2rem', height: '1.2rem', accentColor: 'var(--primary-color)' }}
              />
              <label htmlFor="activeStatus" style={{ cursor: 'pointer', margin: 0, fontWeight: 'bold' }}>El cupón estará activo inmediatamente</label>
            </div>

            <button
              type="submit"
              disabled={isSaving || !newCoupon.code.trim() || !newCoupon.value}
              className="btn-primary"
              style={{ marginTop: '1rem', display: 'flex', justifyContent: 'center' }}
            >
              <PlusIcon />
              Crear Cupón
            </button>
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
                    <th>Estado</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.map(coupon => (
                    <tr key={coupon.id}>
                      <td>
                        <span style={{ backgroundColor: '#f3f4f6', padding: '0.4rem 0.8rem', borderRadius: '6px', fontWeight: 'bold', letterSpacing: '1px', color: '#1f2937' }}>
                          {coupon.code}
                        </span>
                      </td>
                      <td style={{ fontWeight: 'bold', color: 'var(--primary-color)' }}>
                        {coupon.type === 'percentage' ? `${coupon.value}% OFF` : `$${parseFloat(coupon.value).toLocaleString('es-CO')} OFF`}
                      </td>
                      <td>
                        <button 
                          onClick={() => toggleCouponStatus(coupon.id, coupon.active)}
                          style={{ 
                            border: 'none', 
                            background: coupon.active ? '#ecfdf5' : '#fee2e2', 
                            color: coupon.active ? '#059669' : '#dc2626',
                            padding: '0.3rem 0.8rem',
                            borderRadius: '999px',
                            fontSize: '0.8rem',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                            transition: 'opacity 0.2s'
                          }}
                          title="Clic para cambiar estado"
                        >
                          {coupon.active ? 'Activo' : 'Inactivo'}
                        </button>
                      </td>
                      <td className="actions-cell">
                        <button onClick={() => handleDeleteCoupon(coupon.id)} className="btn-icon delete">
                          <TrashIcon />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </>
  );
}
