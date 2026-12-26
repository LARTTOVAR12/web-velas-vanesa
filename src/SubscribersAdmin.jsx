import { useState, useEffect, useMemo } from 'react';
import { collection, onSnapshot, deleteDoc, updateDoc, doc } from 'firebase/firestore';
import { db } from './firebase';
import Swal from 'sweetalert2';
import { toDateSafe } from './utils/storeHelpers';

const buildWhatsAppLink = (rawPhone, name = '') => {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length < 7) return null;
  const full = digits.length === 10 && digits.startsWith('3') ? `57${digits}` : digits;
  const msg = `¡Hola${name ? ` ${name}` : ''}! 🕯️ Gracias por hacer parte del Club Velitas Vanesa. Te compartimos nuestras novedades de temporada:`;
  return `https://wa.me/${full}?text=${encodeURIComponent(msg)}`;
};

const escapeCsvField = (value) => {
  const s = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

export default function SubscribersAdmin() {
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('todos'); // 'todos' | 'email' | 'whatsapp'

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'suscriptores'),
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (toDateSafe(b.fecha)?.getTime() || 0) - (toDateSafe(a.fecha)?.getTime() || 0));
        setSubscribers(list);
        setLoading(false);
      },
      (error) => {
        console.error('Error obteniendo suscriptores:', error);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subscribers.filter((sub) => {
      if (typeFilter !== 'todos' && sub.tipoContacto !== typeFilter) return false;
      if (!q) return true;
      return `${sub.nombre || ''} ${sub.contacto || ''}`.toLowerCase().includes(q);
    });
  }, [subscribers, search, typeFilter]);

  const stats = useMemo(() => {
    const emails = subscribers.filter((s) => s.tipoContacto === 'email' && s.activo !== false).length;
    const whatsapps = subscribers.filter((s) => s.tipoContacto === 'whatsapp' && s.activo !== false).length;
    return { total: subscribers.length, emails, whatsapps };
  }, [subscribers]);

  const handleToggleActive = async (sub) => {
    try {
      await updateDoc(doc(db, 'suscriptores', sub.id), { activo: !sub.activo });
    } catch (error) {
      console.error('Error actualizando suscriptor:', error);
      Swal.fire('Error', 'No se pudo actualizar el estado.', 'error');
    }
  };

  const handleDelete = async (sub) => {
    const res = await Swal.fire({
      title: '¿Eliminar suscriptor?',
      text: `Se eliminará "${sub.contacto}" de tu lista del Club.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar'
    });
    if (!res.isConfirmed) return;
    try {
      await deleteDoc(doc(db, 'suscriptores', sub.id));
    } catch (error) {
      console.error('Error eliminando suscriptor:', error);
      Swal.fire('Error', 'No se pudo eliminar el suscriptor.', 'error');
    }
  };

  const handleCopyEmails = async () => {
    const emails = subscribers
      .filter((s) => s.tipoContacto === 'email' && s.activo !== false && s.contacto)
      .map((s) => s.contacto.trim());
    if (emails.length === 0) {
      Swal.fire('Sin correos', 'Aún no tienes suscriptores activos con correo electrónico.', 'info');
      return;
    }
    try {
      await navigator.clipboard.writeText(emails.join(', '));
      Swal.fire({
        icon: 'success',
        title: `${emails.length} correo(s) copiados`,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 2200
      });
    } catch {
      Swal.fire('Correos activos', emails.join(', '), 'info');
    }
  };

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      Swal.fire('Sin datos', 'No hay suscriptores para exportar.', 'info');
      return;
    }
    const headers = ['Nombre', 'Contacto', 'Tipo', 'Estado', 'Fecha'];
    const rows = filtered.map((s) => [
      escapeCsvField(s.nombre || ''),
      escapeCsvField(s.contacto || ''),
      escapeCsvField(s.tipoContacto === 'whatsapp' ? 'WhatsApp' : 'Correo'),
      escapeCsvField(s.activo === false ? 'Inactivo' : 'Activo'),
      escapeCsvField(toDateSafe(s.fecha)?.toLocaleDateString('es-CO') || '')
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `club_suscriptores_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>Cargando suscriptores...</div>;
  }

  return (
    <div>
      <div className="main-header" style={{ flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h1>Club de suscriptores</h1>
          <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#737373' }}>
            Personas registradas para recibir novedades, lanzamientos y campañas especiales
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" onClick={handleCopyEmails} className="btn-secondary tabular-nums" style={{ minHeight: '36px', padding: '0 14px', fontSize: '13px' }}>
            Copiar correos ({stats.emails})
          </button>
          <button type="button" onClick={handleExportCsv} className="btn-primary" style={{ minHeight: '36px', padding: '0 14px', fontSize: '13px' }}>
            Exportar CSV
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginBottom: '20px' }}>
        <div className="dash-kpi-card" style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <span style={{ fontSize: '13px', color: '#737373', fontWeight: 400 }}>Total registrados</span>
          <strong className="tabular-nums" style={{ fontSize: '24px', fontWeight: 500, color: '#171717' }}>{stats.total}</strong>
        </div>
        <div className="dash-kpi-card" style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <span style={{ fontSize: '13px', color: '#737373', fontWeight: 400 }}>Activos por correo</span>
          <strong className="tabular-nums" style={{ fontSize: '24px', fontWeight: 500, color: '#171717' }}>{stats.emails}</strong>
        </div>
        <div className="dash-kpi-card" style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <span style={{ fontSize: '13px', color: '#737373', fontWeight: 400 }}>Activos por WhatsApp</span>
          <strong className="tabular-nums" style={{ fontSize: '24px', fontWeight: 500, color: '#9a6234' }}>{stats.whatsapps}</strong>
        </div>
      </div>

      {/* Filtros */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px', alignItems: 'center' }}>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre, correo o teléfono"
          style={{ flex: '1 1 240px', height: '38px', padding: '0 12px', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', fontSize: '14px' }}
        />
        <div className="admin-range-group">
          {[
            { id: 'todos', label: 'Todos' },
            { id: 'email', label: 'Correo' },
            { id: 'whatsapp', label: 'WhatsApp' }
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTypeFilter(opt.id)}
              className={`admin-range-btn ${typeFilter === opt.id ? 'active' : ''}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lista */}
      {filtered.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: '12px', padding: '2.5rem 1.5rem', textAlign: 'center', color: '#6b7280', border: '1px solid #f3f4f6' }}>
          {subscribers.length === 0
            ? 'Aún no hay suscriptores en el Club. Configura tu cupón de bienvenida en Ajustes → Club y Cupón.'
            : 'No hay resultados con esos filtros.'}
        </div>
      ) : (
        <div className="table-card" style={{ overflowX: 'auto' }}>
          <table className="admin-table" style={{ width: '100%', minWidth: '580px' }}>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Contacto</th>
                <th>Canal</th>
                <th>Fecha</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((sub) => {
                const waLink = sub.tipoContacto === 'whatsapp' ? buildWhatsAppLink(sub.contacto, sub.nombre) : null;
                return (
                  <tr key={sub.id} style={{ opacity: sub.activo === false ? 0.6 : 1 }}>
                    <td style={{ fontWeight: 600 }}>{sub.nombre || 'Sin nombre'}</td>
                    <td>{sub.contacto}</td>
                    <td>
                      <span style={{
                        fontSize: '12px',
                        fontWeight: 500,
                        padding: '2px 8px',
                        borderRadius: '6px',
                        backgroundColor: '#f4f4f5',
                        color: '#525252'
                      }}>
                        {sub.tipoContacto === 'whatsapp' ? 'WhatsApp' : 'Correo'}
                      </span>
                    </td>
                    <td className="tabular-nums" style={{ fontSize: '13px', color: '#737373' }}>
                      {toDateSafe(sub.fecha)?.toLocaleDateString('es-CO') || '-'}
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(sub)}
                        style={{
                          fontSize: '12px',
                          fontWeight: 500,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          border: 'none',
                          cursor: 'pointer',
                          backgroundColor: sub.activo === false ? '#f4f4f5' : '#edf7f0',
                          color: sub.activo === false ? '#737373' : '#166534'
                        }}
                      >
                        {sub.activo === false ? 'Inactivo' : 'Activo'}
                      </button>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}>
                        {waLink && (
                          <a
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ fontSize: '0.76rem', fontWeight: 600, padding: '0.3rem 0.6rem', borderRadius: '6px', backgroundColor: '#dcfce7', color: '#166534', textDecoration: 'none' }}
                          >
                            WhatsApp
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(sub)}
                          className="btn-secondary"
                          style={{ fontSize: '0.76rem', padding: '0.3rem 0.6rem', color: '#b91c1c' }}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
