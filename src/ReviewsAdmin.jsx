import { useState, useEffect, useMemo } from 'react';
import { collection, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db } from './firebase';
import Swal from 'sweetalert2';

const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
);

const StarIcon = ({ filled = true }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill={filled ? "#9a6234" : "none"} stroke={filled ? "#9a6234" : "#d4d4d8"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
);

export default function ReviewsAdmin({ productos = [] }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all');

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "resenas"), (snapshot) => {
      const data = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
      }));
      data.sort((a, b) => {
        const timeA = a.fecha ? (a.fecha.seconds ? a.fecha.seconds * 1000 : new Date(a.fecha).getTime() || 0) : 0;
        const timeB = b.fecha ? (b.fecha.seconds ? b.fecha.seconds * 1000 : new Date(b.fecha).getTime() || 0) : 0;
        return timeB - timeA;
      });
      setReviews(data);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching reviews:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const productNamesById = useMemo(() => {
    const map = {};
    productos.forEach(p => {
      map[String(p.id)] = p.nombre || 'Producto';
    });
    return map;
  }, [productos]);

  const filteredReviews = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return reviews.filter(r => {
      if (ratingFilter !== 'all' && Number(r.rating) !== Number(ratingFilter)) {
        return false;
      }
      if (!query) return true;
      const productName = (productNamesById[String(r.productId)] || '').toLowerCase();
      return (
        (r.userName || '').toLowerCase().includes(query) ||
        (r.text || '').toLowerCase().includes(query) ||
        productName.includes(query)
      );
    });
  }, [reviews, searchTerm, ratingFilter, productNamesById]);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const handleDeleteReview = async (reviewId) => {
    const result = await Swal.fire({
      title: '¿Eliminar reseña?',
      text: 'Esta reseña se eliminará permanentemente de la tienda pública.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
      try {
        await deleteDoc(doc(db, "resenas", reviewId));
        Swal.fire({
          icon: 'success',
          title: 'Reseña eliminada',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 2500
        });
      } catch (error) {
        console.error("Error deleting review:", error);
        Swal.fire('Error', 'No se pudo eliminar la reseña.', 'error');
      }
    }
  };

  return (
    <>
      <div className="main-header">
        <div>
          <h1>Moderación de reseñas</h1>
          <p className="tabular-nums" style={{ margin: '4px 0 0 0', color: '#737373', fontSize: '14px' }}>
            {reviews.length} {reviews.length === 1 ? 'reseña' : 'reseñas'} en total · Promedio general: <strong style={{ fontWeight: 500, color: '#171717' }}>{averageRating} de 5</strong>
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Buscar por cliente, comentario o vela..."
          style={{ flex: '1 1 220px', minWidth: 0, padding: '0.65rem 1rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.9rem' }}
        />
        <select
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value)}
          style={{ padding: '0.65rem 1rem', borderRadius: '8px', border: '1px solid #d1d5db', backgroundColor: 'white', fontSize: '0.9rem' }}
        >
          <option value="all">Todas las calificaciones</option>
          <option value="5">5 estrellas</option>
          <option value="4">4 estrellas</option>
          <option value="3">3 estrellas</option>
          <option value="2">2 estrellas</option>
          <option value="1">1 estrella</option>
        </select>
      </div>

      <div className="table-card">
        {loading ? (
          <div className="loading-state">Cargando reseñas...</div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Producto</th>
                <th>Calificación</th>
                <th>Comentario</th>
                <th>Fecha</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredReviews.map(review => (
                <tr key={review.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      {review.userPhoto ? (
                        <img src={review.userPhoto} alt={review.userName} style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} />
                      ) : (
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: '#6b7280', fontSize: '0.85rem' }}>
                          {(review.userName || 'U').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <span className="prod-name">{review.userName || 'Usuario'}</span>
                    </div>
                  </td>
                  <td>
                    <span style={{ backgroundColor: '#f3f4f6', padding: '0.25rem 0.6rem', borderRadius: '6px', fontSize: '0.82rem', fontWeight: 600 }}>
                      {productNamesById[String(review.productId)] || `ID: ${String(review.productId).slice(0, 8)}`}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'inline-flex', gap: '2px', alignItems: 'center' }}>
                      {[1, 2, 3, 4, 5].map(star => (
                        <StarIcon key={star} filled={star <= Number(review.rating)} />
                      ))}
                    </div>
                  </td>
                  <td style={{ maxWidth: '320px' }}>
                    <div style={{ fontSize: '0.9rem', color: '#374151', whiteSpace: 'pre-wrap' }}>{review.text}</div>
                  </td>
                  <td style={{ fontSize: '0.85rem', color: '#6b7280', whiteSpace: 'nowrap' }}>
                    {review.fecha ? new Date(review.fecha.seconds ? review.fecha.seconds * 1000 : review.fecha).toLocaleDateString() : '-'}
                  </td>
                  <td className="text-right actions-cell">
                    <button onClick={() => handleDeleteReview(review.id)} className="btn-icon delete" title="Eliminar reseña">
                      <TrashIcon />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredReviews.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center empty-state">
                    No hay reseñas que coincidan con el filtro.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
