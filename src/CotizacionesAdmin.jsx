import { useState, useEffect, useMemo } from 'react';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, query, orderBy, addDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import Swal from 'sweetalert2';
import CustomStatusDropdown from './CustomStatusDropdown';

const EyeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
);

const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
);

const MessageIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
);

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export default function CotizacionesAdmin() {
  const [cotizaciones, setCotizaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCotizacion, setSelectedCotizacion] = useState(null);
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [priceInput, setPriceInput] = useState('');
  const [quoteToComplete, setQuoteToComplete] = useState(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');

  const filteredCotizaciones = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return cotizaciones.filter(c => {
      const est = c.estado || 'Pendiente';
      if (statusFilter !== 'Todos' && est !== statusFilter) return false;
      if (!q) return true;
      return (
        (c.nombre || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.telefono || '').toLowerCase().includes(q) ||
        (c.tipoEvento || '').toLowerCase().includes(q)
      );
    });
  }, [cotizaciones, searchTerm, statusFilter]);

  useEffect(() => {
    const q = query(collection(db, "cotizaciones"), orderBy("fechaSolicitud", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setCotizaciones(data);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching cotizaciones:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleStatusChange = async (cotizacion, newStatus) => {
    if (newStatus === 'Completado') {
      if (cotizacion.estado === 'Completado') {
        Swal.fire('Ya completada', 'Esta cotización ya fue convertida en pedido.', 'info');
        return;
      }
      setQuoteToComplete(cotizacion);
      setPriceInput('');
      setShowPriceModal(true);
      return;
    }

    try {
      await updateDoc(doc(db, "cotizaciones", cotizacion.id), { estado: newStatus });
      if (selectedCotizacion && selectedCotizacion.id === cotizacion.id) {
        setSelectedCotizacion({ ...selectedCotizacion, estado: newStatus });
      }
      Swal.fire({
        icon: 'success',
        title: 'Estado actualizado',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000
      });
    } catch (error) {
      console.error("Error updating status:", error);
      Swal.fire('Error', 'No se pudo actualizar el estado', 'error');
    }
  };

  const handleCompleteQuote = async (e) => {
    e.preventDefault();
    if (isCompleting || !quoteToComplete) return;
    const totalAmount = parseFloat(priceInput);
    if (!priceInput || Number.isNaN(totalAmount) || totalAmount <= 0) {
      Swal.fire('Error', 'Ingrese un monto válido mayor a 0', 'error');
      return;
    }

    setIsCompleting(true);
    try {
      const cantidad = Math.max(1, parseInt(quoteToComplete.cantidad, 10) || 1);
      const precioUnitario = Number((totalAmount / cantidad).toFixed(2));

      const newOrder = {
        clienteNombre: quoteToComplete.nombre || 'Sin nombre',
        clienteEmail: quoteToComplete.email || 'sin-email@velitas.com',
        clienteTelefono: quoteToComplete.telefono || '',
        clienteDireccion: 'Por definir (Cotización)',
        ubicacion: 'bogota',
        fecha: new Date().toISOString(),
        estado: 'Procesando',
        subtotal: totalAmount,
        costoEnvio: 0,
        descuento: 0,
        total: totalAmount,
        items: [
          {
            nombre: `Cotización Evento: ${quoteToComplete.tipoEvento}`,
            cantidad,
            quantity: cantidad,
            precio: precioUnitario
          }
        ],
        timestamp: Date.now(),
        origen: 'cotizacion',
        cotizacionId: quoteToComplete.id
      };

      const batch = writeBatch(db);
      const newOrderRef = doc(collection(db, "pedidos"));
      batch.set(newOrderRef, newOrder);
      batch.update(doc(db, "cotizaciones", quoteToComplete.id), { estado: 'Completado' });
      await batch.commit();

      // Enviar correo de confirmación de forma aislada para no revertir el éxito del pedido
      if (newOrder.clienteEmail && newOrder.clienteEmail !== 'sin-email@velitas.com') {
        try {
          await addDoc(collection(db, 'mail'), {
            to: newOrder.clienteEmail,
            from: 'velitasvans@gmail.com',
            message: {
              subject: 'Tu cotización ha sido aprobada 🎉 - Velitas Vanesa',
              html: `
                <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
                  <h2 style="color: #8b5cf6;">¡Hola ${escapeHtml(newOrder.clienteNombre)}!</h2>
                  <p>Nos complace informarte que tu cotización para el evento <strong>${escapeHtml(quoteToComplete.tipoEvento)}</strong> ha sido aprobada y ahora es un pedido oficial en nuestro sistema.</p>
                  <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
                    <p style="margin: 5px 0;"><strong>Valor Total a pagar:</strong> $${newOrder.total.toLocaleString('es-CO')}</p>
                    <p style="margin: 5px 0;"><strong>Cantidad de unidades:</strong> ${cantidad}</p>
                  </div>
                  <p>Nos pondremos en contacto contigo pronto o puedes escribirnos respondiendo a este correo si tienes alguna duda sobre el pago o envío.</p>
                  <p style="margin-top: 30px; font-size: 0.9em; color: #666;">Gracias por elegir Velitas Vanesa ❤️</p>
                </div>
              `
            }
          });
        } catch (mailErr) {
          console.error("Pedido creado, pero falló el correo de notificación:", mailErr);
        }
      }

      if (selectedCotizacion && selectedCotizacion.id === quoteToComplete.id) {
        setSelectedCotizacion({ ...selectedCotizacion, estado: 'Completado' });
      }

      setShowPriceModal(false);
      setQuoteToComplete(null);
      Swal.fire('Éxito', 'Cotización completada y pedido generado', 'success');
    } catch (error) {
      console.error("Error creating order:", error);
      Swal.fire('Error', 'Hubo un problema al procesar la cotización', 'error');
    } finally {
      setIsCompleting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const result = await Swal.fire({
        title: '¿Estás seguro?',
        text: "Esta cotización se eliminará permanentemente.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, eliminar'
      });

      if (result.isConfirmed) {
        await deleteDoc(doc(db, "cotizaciones", id));
        if (selectedCotizacion && selectedCotizacion.id === id) {
          setSelectedCotizacion(null);
        }
        Swal.fire({ icon: 'success', title: 'Eliminado', toast: true, position: 'top-end', showConfirmButton: false, timer: 3000 });
      }
    } catch (error) {
      console.error("Error deleting cotizacion:", error);
      Swal.fire('Error', 'No se pudo eliminar la cotización.', 'error');
    }
  };

  const openWhatsApp = (phone) => {
    if (!phone) return;
    const cleanPhone = String(phone).replace(/\D/g, '');
    if (!cleanPhone) return;
    const formattedPhone = cleanPhone.startsWith('57') && cleanPhone.length > 10 ? cleanPhone : `57${cleanPhone}`;
    window.open(`https://wa.me/${formattedPhone}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <div className="main-header">
        <h1>Cotizaciones para Eventos</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selectedCotizacion ? '2fr 1.5fr' : '1fr', gap: '2rem', alignItems: 'start' }}>
        
        {/* TABLA DE COTIZACIONES */}
        <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <h3 style={{ margin: 0, color: '#374151' }}>Solicitudes ({filteredCotizaciones.length})</h3>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar cliente o evento..."
                style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem' }}
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', backgroundColor: 'white', fontSize: '0.85rem' }}
              >
                <option value="Todos">Todos</option>
                <option value="Pendiente">Pendiente</option>
                <option value="Contactado">Contactado</option>
                <option value="Completado">Completado</option>
              </select>
            </div>
          </div>
          
          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>Cargando cotizaciones...</div>
          ) : filteredCotizaciones.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', border: '2px dashed #e5e7eb', borderRadius: '12px', color: '#9ca3af' }}>
              <p style={{ fontWeight: 'bold' }}>No hay solicitudes que coincidan.</p>
              <p style={{ fontSize: '0.9rem' }}>Las solicitudes que los clientes envíen aparecerán aquí.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Evento</th>
                    <th>Fecha Evento</th>
                    <th>Estado</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCotizaciones.map(cotizacion => (
                      <tr key={cotizacion.id} style={{ backgroundColor: selectedCotizacion?.id === cotizacion.id ? '#f3f4f6' : 'transparent' }}>
                        <td>
                          <div style={{ fontWeight: 'bold', color: '#1f2937' }}>{cotizacion.nombre}</div>
                          <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>{cotizacion.telefono}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 'bold', color: 'var(--primary-color)' }}>{cotizacion.tipoEvento}</div>
                          <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>{cotizacion.cantidad} uds</div>
                        </td>
                        <td>{cotizacion.fechaEvento}</td>
                        <td>
                          <CustomStatusDropdown 
                            value={cotizacion.estado || 'Pendiente'}
                            options={['Pendiente', 'Contactado', 'Completado']}
                            onChange={(val) => handleStatusChange(cotizacion, val)}
                          />
                        </td>
                        <td className="actions-cell">
                          <button onClick={() => setSelectedCotizacion(cotizacion)} className="btn-icon view" title="Ver detalles">
                            <EyeIcon />
                          </button>
                          <button onClick={() => openWhatsApp(cotizacion.telefono)} className="btn-icon" style={{ color: '#25D366' }} title="Contactar por WhatsApp">
                            <MessageIcon />
                          </button>
                          <button onClick={() => handleDelete(cotizacion.id)} className="btn-icon delete" title="Eliminar">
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

        {/* DETALLE DE COTIZACION */}
        {selectedCotizacion && (
          <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', position: 'sticky', top: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid #e5e7eb' }}>
              <h3 style={{ margin: 0, color: '#374151' }}>Detalle de Solicitud</h3>
              <button onClick={() => setSelectedCotizacion(null)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#9ca3af' }}>&times;</button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: '#6b7280', textTransform: 'uppercase', fontWeight: 'bold' }}>Cliente</label>
                <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{selectedCotizacion.nombre}</div>
                <div>{selectedCotizacion.email}</div>
                <div>{selectedCotizacion.telefono}</div>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div style={{ backgroundColor: '#f9fafb', padding: '1rem', borderRadius: '8px' }}>
                  <label style={{ fontSize: '0.8rem', color: '#6b7280', textTransform: 'uppercase', fontWeight: 'bold' }}>Tipo de Evento</label>
                  <div style={{ fontWeight: 'bold', color: 'var(--primary-color)' }}>{selectedCotizacion.tipoEvento}</div>
                </div>
                
                <div style={{ backgroundColor: '#f9fafb', padding: '1rem', borderRadius: '8px' }}>
                  <label style={{ fontSize: '0.8rem', color: '#6b7280', textTransform: 'uppercase', fontWeight: 'bold' }}>Fecha del Evento</label>
                  <div style={{ fontWeight: 'bold' }}>{selectedCotizacion.fechaEvento}</div>
                </div>
              </div>
              
              <div style={{ backgroundColor: '#f9fafb', padding: '1rem', borderRadius: '8px' }}>
                <label style={{ fontSize: '0.8rem', color: '#6b7280', textTransform: 'uppercase', fontWeight: 'bold' }}>Cantidad Requerida</label>
                <div style={{ fontWeight: 'bold', fontSize: '1.2rem' }}>{selectedCotizacion.cantidad} unidades</div>
              </div>
              
              <div>
                <label style={{ fontSize: '0.8rem', color: '#6b7280', textTransform: 'uppercase', fontWeight: 'bold' }}>Detalles Adicionales</label>
                <div style={{ backgroundColor: '#f3f4f6', padding: '1rem', borderRadius: '8px', minHeight: '80px', marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>
                  {selectedCotizacion.detalles || 'Sin detalles adicionales.'}
                </div>
              </div>
              
              <div style={{ marginTop: '1rem', fontSize: '0.8rem', color: '#9ca3af', textAlign: 'center' }}>
                Recibida el: {selectedCotizacion.fechaSolicitud?.toDate
                  ? selectedCotizacion.fechaSolicitud.toDate().toLocaleString('es-CO')
                  : (selectedCotizacion.fechaSolicitud ? new Date(selectedCotizacion.fechaSolicitud).toLocaleString('es-CO') : 'N/A')}
              </div>

              <button 
                onClick={() => openWhatsApp(selectedCotizacion.telefono)}
                className="btn-primary" 
                style={{ width: '100%', display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1rem', backgroundColor: '#25D366' }}
              >
                <MessageIcon /> Responder por WhatsApp
              </button>
            </div>
          </div>
        )}
      </div>

      {showPriceModal && quoteToComplete && (
        <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="modal-content" style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '12px', width: '90%', maxWidth: '400px' }}>
            <h2 style={{ marginTop: 0, marginBottom: '1rem' }}>Completar Cotización</h2>
            <p style={{ marginBottom: '1.5rem', color: '#4b5563', fontSize: '0.9rem' }}>
              Ingrese el monto total acordado con el cliente para esta cotización. Se creará automáticamente un pedido con este valor.
            </p>
            <form onSubmit={handleCompleteQuote}>
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Valor a cobrar ($)</label>
                <input 
                  type="number" 
                  value={priceInput}
                  onChange={(e) => setPriceInput(e.target.value)}
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
                  placeholder="Ej. 150000"
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setShowPriceModal(false)} className="btn-secondary" style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #d1d5db', backgroundColor: 'white', cursor: 'pointer' }}>
                  Cancelar
                </button>
                <button type="submit" disabled={isCompleting} className="btn-primary" style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: 'none', backgroundColor: '#f97316', color: 'white', fontWeight: 'bold', cursor: isCompleting ? 'wait' : 'pointer', opacity: isCompleting ? 0.65 : 1 }}>
                  {isCompleting ? 'Guardando...' : 'Guardar y Crear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
