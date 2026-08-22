import { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from './firebase';
import Swal from 'sweetalert2';
import './index.css';

const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
);

const PlusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
);

export default function BannersAdmin() {
  const [banners, setBanners] = useState([]);
  const [newUrl, setNewUrl] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "banners"), (snapshot) => {
      const bannersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      bannersData.sort((a, b) => (a.order || 0) - (b.order || 0));
      setBanners(bannersData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching banners:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAddBanner = async (e) => {
    e.preventDefault();
    if (!newUrl.trim() && !imageFile) return;

    setIsUploading(true);
    try {
      let finalUrl = newUrl.trim();

      if (imageFile) {
        const storageRef = ref(storage, `banners/banner_${Date.now()}_${imageFile.name}`);
        const snapshot = await uploadBytes(storageRef, imageFile);
        finalUrl = await getDownloadURL(snapshot.ref);
      }

      await addDoc(collection(db, "banners"), {
        url: finalUrl,
        order: banners.length,
        createdAt: new Date().toISOString()
      });
      
      setNewUrl('');
      setImageFile(null);
      // Reset file input explicitly if needed
      const fileInput = document.getElementById('banner-file-input');
      if (fileInput) fileInput.value = '';

      Swal.fire({
        icon: 'success',
        title: 'Banner añadido',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000
      });
    } catch (error) {
      console.error("Error adding banner:", error);
      Swal.fire('Error', 'No se pudo añadir el banner', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteBanner = async (id) => {
    try {
      const result = await Swal.fire({
        title: '¿Estás seguro?',
        text: "Este banner se eliminará de la tienda pública.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
      });

      if (result.isConfirmed) {
        await deleteDoc(doc(db, "banners", id));
        Swal.fire({
          icon: 'success',
          title: 'Eliminado',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000
        });
      }
    } catch (error) {
      console.error("Error deleting banner:", error);
      Swal.fire('Error', 'No se pudo eliminar el banner', 'error');
    }
  };

  return (
    <>
      <div className="main-header">
        <h1>Banners de la Tienda</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
        <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', alignSelf: 'start' }}>
          <h3 style={{ marginBottom: '1rem', color: '#374151' }}>Añadir Nuevo Banner</h3>
          <form onSubmit={handleAddBanner} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 'bold', color: '#4b5563', marginBottom: '0.5rem' }}>Subir Imagen desde el equipo</label>
              <input
                id="banner-file-input"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  setImageFile(e.target.files[0]);
                  if (e.target.files[0]) setNewUrl('');
                }}
                style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px dashed #d1d5db', fontSize: '0.9rem', backgroundColor: '#f9fafb' }}
              />
            </div>
            
            <div style={{ textAlign: 'center', color: '#9ca3af', fontSize: '0.85rem', margin: '-0.25rem 0' }}>— O usa un enlace externo —</div>
            
            <div>
              <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 'bold', color: '#4b5563', marginBottom: '0.5rem' }}>URL de la Imagen</label>
              <input
                type="url"
                value={newUrl}
                onChange={(e) => {
                  setNewUrl(e.target.value);
                  if (e.target.value) {
                    setImageFile(null);
                    const fileInput = document.getElementById('banner-file-input');
                    if (fileInput) fileInput.value = '';
                  }
                }}
                placeholder="https://ejemplo.com/imagen.jpg"
                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.95rem' }}
                disabled={!!imageFile}
              />
              <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: '0.5rem' }}>Recomendación: Usa imágenes horizontales (ej. 1920x600px) para un mejor aspecto en el carrusel.</p>
            </div>
            <button
              type="submit"
              disabled={(!newUrl.trim() && !imageFile) || isUploading}
              className="btn-primary"
              style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', width: '100%', opacity: (!newUrl.trim() && !imageFile) || isUploading ? 0.6 : 1 }}
            >
              <PlusIcon />
              {isUploading ? 'Subiendo...' : 'Añadir al Carrusel'}
            </button>
          </form>
        </div>

        <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
          <h3 style={{ marginBottom: '1rem', color: '#374151' }}>Banners Activos ({banners.length})</h3>
          
          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>Cargando banners...</div>
          ) : banners.length === 0 ? (
            <div style={{ padding: '3rem 1rem', textAlign: 'center', border: '2px dashed #e5e7eb', borderRadius: '12px', color: '#9ca3af' }}>
              <p style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>No hay banners configurados</p>
              <p style={{ fontSize: '0.9rem' }}>Añade una URL para mostrar imágenes en la tienda.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {banners.map((banner, index) => (
                <div key={banner.id} style={{ display: 'flex', gap: '1rem', alignItems: 'center', padding: '1rem', backgroundColor: '#f9fafb', borderRadius: '8px', border: '1px solid #f3f4f6' }}>
                  <div style={{ width: '100px', height: '50px', backgroundColor: '#e5e7eb', borderRadius: '6px', overflow: 'hidden', flexShrink: 0 }}>
                    <img src={banner.url} alt={`Banner ${index + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div style={{ flex: 1, overflow: 'hidden' }}>
                    <p style={{ margin: '0 0 0.25rem 0', fontWeight: 'bold', fontSize: '0.9rem', color: '#374151' }}>Banner #{index + 1}</p>
                    <a href={banner.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.75rem', color: '#f97316', textDecoration: 'none', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {banner.url}
                    </a>
                  </div>
                  <button
                    onClick={() => handleDeleteBanner(banner.id)}
                    className="btn-icon delete"
                    title="Eliminar banner"
                  >
                    <TrashIcon />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
