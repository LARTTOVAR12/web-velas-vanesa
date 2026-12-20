import { useState, useEffect, useMemo } from 'react';
import { collection, addDoc, updateDoc, deleteDoc, doc, setDoc, onSnapshot, runTransaction, deleteField, writeBatch } from 'firebase/firestore';
import { ref, deleteObject } from 'firebase/storage';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { db, auth, googleProvider } from './firebase';
import { storage } from './firebaseStorage';
import { uploadImageToCloudinary, isLegacyFirebaseStorageTarget, getResponsiveCloudinaryUrl } from './cloudinary';
import { downloadSocialProductCard } from './utils/socialCardGenerator';
import { downloadCatalogPdf } from './utils/pdfGenerators';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, Cell, PieChart, Pie, Legend } from 'recharts';
import Swal from 'sweetalert2';
import BannersAdmin from './BannersAdmin';
import SettingsAdmin from './SettingsAdmin';
import CotizacionesAdmin from './CotizacionesAdmin';
import CouponsAdmin from './CouponsAdmin';
import ReviewsAdmin from './ReviewsAdmin';
import SubscribersAdmin from './SubscribersAdmin';
import './index.css';
import CustomStatusDropdown from './CustomStatusDropdown';
import {
  isEmailJsConfigured,
  isValidRecipientEmail,
  sendOrderStatusEmail,
  sendRestockAlertEmail
} from './utils/emailService';

// SVG Icons
const ChartIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"></path><path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3"></path></svg>
);

const PlusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
);

const EditIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
);

const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
);

const CloseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
);

const UploadIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
);

const EyeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
);

const PackageIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="16.5" y1="9.4" x2="7.5" y2="4.21"></line><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
);

const ShoppingBagIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
);

const UsersIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
);

const TagIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>
);

const ImageIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
);

const SettingsIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
);

const ClipboardListIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect><path d="M12 11h4"></path><path d="M12 16h4"></path><path d="M8 11h.01"></path><path d="M8 16h.01"></path></svg>
);

const StarNavIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
);

const MailNavIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg>
);

const downloadCsv = (filename, headers, rows) => {
  const escapeCell = (val) => {
    let str = String(val ?? '');
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    str = str.replace(/"/g, '""');
    return /[",\n\r]/.test(str) ? `"${str}"` : str;
  };
  const csvContent = '\uFEFF' + [headers.map(escapeCell).join(','), ...rows.map(r => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const toDateSafe = (val) => {
  if (!val) return null;
  if (typeof val.toDate === 'function') return val.toDate();
  if (typeof val.seconds === 'number') return new Date(val.seconds * 1000);
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
    const [y, m, d] = val.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
};

const getLocalDateFileStamp = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const isLocalBogotaOrder = (order) => {
  if (!order) return false;
  if (order.ubicacion === 'bogota') return true;
  if (order.ubicacion === 'nacional') return false;
  return /bogot[aá]/i.test(order.clienteDireccion || '');
};

const stripVariantSuffix = (name) =>
  String(name || '').replace(/\s*\((Aroma|Tamaño):[^)]*\)\s*$/i, '').trim();

const isVerifiedAdminUser = (u) =>
  Boolean(u && u.emailVerified && u.email === 'velitasvans@gmail.com');

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const isSafeHttpUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

function Admin() {
  const [productos, setProductos] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [stockAlerts, setStockAlerts] = useState([]);
  const [pendingQuotesCount, setPendingQuotesCount] = useState(0);
  const [subscribersCount, setSubscribersCount] = useState(0);
  const [storeConfig, setStoreConfig] = useState({
    whatsappNumber: '+573228575725',
    contactEmail: 'velitasvans@gmail.com'
  });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [settingsInitialCard, setSettingsInitialCard] = useState('general');
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  // Admin filters & search
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('Todas');
  const [productStockFilter, setProductStockFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('Todos');
  const [clientSearch, setClientSearch] = useState('');
  const [dashboardRange, setDashboardRange] = useState('all'); // 'all' | 'today' | '7d' | '30d' | 'month'
  
  const isAdminUser = isVerifiedAdminUser(user);
  const whatsappClean = (() => {
    const digits = String(storeConfig.whatsappNumber || '+573228575725').replace(/\D/g, '');
    return digits.length === 10 && digits.startsWith('3') ? `57${digits}` : (digits || '573228575725');
  })();
  const [savingShippingInfo, setSavingShippingInfo] = useState(false);
  const [sendingOrderEmail, setSendingOrderEmail] = useState(false);
  const [sendingAlertEmailId, setSendingAlertEmailId] = useState(null);
  const [quickEditMode, setQuickEditMode] = useState(false);
  const [quickEdits, setQuickEdits] = useState({});
  const [savingQuickEdits, setSavingQuickEdits] = useState(false);
  const [internalOrderNotes, setInternalOrderNotes] = useState({});
  const [internalNoteDraft, setInternalNoteDraft] = useState('');
  const [savingInternalNote, setSavingInternalNote] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  
  // Order Modal state
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  
  // Form state
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    precio: '',
    precioAnterior: '', // precio tachado opcional
    promocion: '', // e.g. "-20%"
    categoria: '', // e.g. "Dulces"
    image: '', // URL actual
    storagePath: '',
    imagenes: [], // fotos adicionales de galería
    storagePaths: [],
    aromasText: '', // aromas separados por coma
    tamanosText: '', // tamaños separados por coma
    preciosPorTamano: {}, // mapa opcional { [tamano]: precio }
    tipoEntrega: 'inmediata', // 'inmediata' o 'bajo_pedido'
    diasFabricacion: 10, // días por defecto
    stock: '', // vacío = sin límite; 0 = agotado; >0 = stock controlado
    publicado: true, // false = borrador oculto en la tienda pública
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [galleryPreviewUrls, setGalleryPreviewUrls] = useState([]);

  useEffect(() => {
    if (!imageFile) {
      setImagePreviewUrl('');
      return;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setImagePreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

  useEffect(() => {
    if (!galleryFiles.length) {
      setGalleryPreviewUrls([]);
      return;
    }
    const urls = galleryFiles.map(file => URL.createObjectURL(file));
    setGalleryPreviewUrls(urls);
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, [galleryFiles]);

  useEffect(() => {
    let unsubProductos = () => {};
    let unsubPedidos = () => {};
    let unsubConfig = () => {};
    let unsubQuotes = () => {};
    let unsubStockAlerts = () => {};
    let unsubSubscribers = () => {};
    let unsubInternalNotes = () => {};

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      unsubProductos();
      unsubPedidos();
      unsubConfig();
      unsubQuotes();
      unsubStockAlerts();
      unsubSubscribers();
      unsubInternalNotes();
      unsubProductos = () => {};
      unsubPedidos = () => {};
      unsubConfig = () => {};
      unsubQuotes = () => {};
      unsubStockAlerts = () => {};
      unsubSubscribers = () => {};
      unsubInternalNotes = () => {};

      setUser(currentUser);
      if (isVerifiedAdminUser(currentUser)) {
        setLoading(true);
        unsubProductos = onSnapshot(collection(db, "productos"), (snapshot) => {
          const productosData = snapshot.docs.map(docSnap => ({
            id: docSnap.id,
            ...docSnap.data()
          }));
          setProductos(productosData);
          setLoading(false);
        }, (error) => {
          console.error("Error obteniendo productos:", error);
          setLoading(false);
        });

        unsubPedidos = onSnapshot(collection(db, "pedidos"), (snapshot) => {
          const pedidosData = snapshot.docs.map(docSnap => ({
            id: docSnap.id,
            ...docSnap.data()
          }));

          pedidosData.sort((a, b) => {
            const timeA = toDateSafe(a.fecha)?.getTime() || Number(a.timestamp) || 0;
            const timeB = toDateSafe(b.fecha)?.getTime() || Number(b.timestamp) || 0;
            return timeB - timeA;
          });

          setPedidos(pedidosData);
          setSelectedOrder(prev => {
            if (!prev) return prev;
            const latest = pedidosData.find(p => p.id === prev.id);
            if (!latest) return prev;
            return {
              ...latest,
              transportadora: prev.transportadora !== undefined ? prev.transportadora : latest.transportadora,
              guiaEnvio: prev.guiaEnvio !== undefined ? prev.guiaEnvio : latest.guiaEnvio,
              linkRastreo: prev.linkRastreo !== undefined ? prev.linkRastreo : latest.linkRastreo,
            };
          });
        }, (error) => {
           console.error("Error obteniendo pedidos:", error);
        });

        unsubConfig = onSnapshot(doc(db, "storeConfig", "general"), (docSnap) => {
          if (docSnap.exists()) {
            setStoreConfig(prev => ({ ...prev, ...docSnap.data() }));
          }
        });

        unsubQuotes = onSnapshot(collection(db, "cotizaciones"), (snapshot) => {
          const pending = snapshot.docs.filter(d => (d.data().estado || 'Pendiente') === 'Pendiente').length;
          setPendingQuotesCount(pending);
        }, (error) => {
          console.error("Error obteniendo cotizaciones:", error);
        });

        unsubStockAlerts = onSnapshot(collection(db, "alertas_stock"), (snapshot) => {
          const alerts = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
          alerts.sort((a, b) => (toDateSafe(b.fecha)?.getTime() || 0) - (toDateSafe(a.fecha)?.getTime() || 0));
          setStockAlerts(alerts);
        }, (error) => {
          console.error("Error obteniendo alertas de stock:", error);
        });

        unsubSubscribers = onSnapshot(collection(db, "suscriptores"), (snapshot) => {
          const activeCount = snapshot.docs.filter(d => d.data().activo !== false).length;
          setSubscribersCount(activeCount);
        }, (error) => {
          console.error("Error obteniendo suscriptores:", error);
        });

        unsubInternalNotes = onSnapshot(collection(db, "notasInternasPedidos"), (snapshot) => {
          const map = {};
          snapshot.docs.forEach((d) => {
            map[d.id] = d.data();
          });
          setInternalOrderNotes(map);
        }, (error) => {
          console.error("Error obteniendo notas internas:", error);
        });
      } else {
        setLoading(false);
      }
    });
    return () => {
      unsubscribe();
      unsubProductos();
      unsubPedidos();
      unsubConfig();
      unsubQuotes();
      unsubStockAlerts();
      unsubSubscribers();
      unsubInternalNotes();
    };
  }, []);

  const handleAdminLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Error iniciando sesión:", error);
      Swal.fire('Error', 'No se pudo iniciar sesión con Google.', 'error');
    }
  };

  const handleAdminLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error cerrando sesión:", error);
    }
  };

  const handleSaveShippingInfo = async () => {
    if (!isAdminUser || !selectedOrder) return;
    const trimmedLink = (selectedOrder.linkRastreo || '').trim();
    if (trimmedLink && !/^https:\/\/[^\s"<>]+$/.test(trimmedLink)) {
      Swal.fire('Enlace inválido', 'El link de rastreo debe comenzar por https:// y no contener espacios.', 'warning');
      return;
    }
    setSavingShippingInfo(true);
    try {
      const updateData = {
        transportadora: (selectedOrder.transportadora || '').trim().slice(0, 100),
        guiaEnvio: (selectedOrder.guiaEnvio ?? selectedOrder.guia ?? '').trim().slice(0, 100),
        guia: deleteField(),
        linkRastreo: trimmedLink.slice(0, 2048),
      };
      await updateDoc(doc(db, "pedidos", selectedOrder.id), updateData);
      setSelectedOrder(prev => prev ? { ...prev, transportadora: updateData.transportadora, guiaEnvio: updateData.guiaEnvio, guia: '', linkRastreo: updateData.linkRastreo } : prev);
      Swal.fire({ icon: 'success', title: 'Datos de envío guardados', toast: true, position: 'top-end', showConfirmButton: false, timer: 2200 });
    } catch (error) {
      console.error("Error guardando envío:", error);
      Swal.fire('Error', 'No se pudieron guardar los datos de envío.', 'error');
    } finally {
      setSavingShippingInfo(false);
    }
  };

  const handleStatusChange = async (pedidoId, newStatus) => {
    if (!isAdminUser) return;
    const currentOrder = (selectedOrder && selectedOrder.id === pedidoId)
      ? selectedOrder
      : pedidos.find(p => p.id === pedidoId);

    if (newStatus === 'Entregado' && currentOrder?.estado !== 'Entregado') {
      const confirmResult = await Swal.fire({
        title: '¿Marcar como Entregado desde la Web?',
        html: 'Si cambias a <strong>Entregado</strong> desde este panel, <strong>no se descontará el inventario ni se registrará la venta en el CRM</strong>.<br/><br/>Recomendamos marcar "Entregado" desde el tablero Kanban del CRM.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#f97316',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Sí, marcar aquí de todos modos',
        cancelButtonText: 'Cancelar (lo haré en el CRM)'
      });
      if (!confirmResult.isConfirmed) return;
    }

    const trimmedLink = currentOrder?.linkRastreo ? String(currentOrder.linkRastreo).trim() : '';
    if (trimmedLink && !/^https:\/\/[^\s"<>]+$/.test(trimmedLink)) {
      Swal.fire('Enlace inválido', 'El link de rastreo debe comenzar por https:// y no contener espacios.', 'warning');
      return;
    }

    try {
      const docRef = doc(db, "pedidos", pedidoId);
      let prevEstado = currentOrder?.estado || 'Pendiente';
      let latestOrderData = currentOrder || {};

      await runTransaction(db, async (tx) => {
        const orderSnap = await tx.get(docRef);
        if (!orderSnap.exists()) {
          throw new Error('El pedido ya no existe.');
        }
        const liveOrder = orderSnap.data();
        prevEstado = liveOrder.estado || 'Pendiente';
        latestOrderData = { id: pedidoId, ...liveOrder };

        const updateData = { estado: newStatus };
        if (selectedOrder && selectedOrder.id === pedidoId) {
          if (selectedOrder.transportadora !== undefined) updateData.transportadora = String(selectedOrder.transportadora).trim().slice(0, 100);
          if (selectedOrder.guiaEnvio !== undefined) {
            updateData.guiaEnvio = String(selectedOrder.guiaEnvio).trim().slice(0, 100);
            updateData.guia = deleteField();
          } else if (selectedOrder.guia !== undefined) {
            updateData.guiaEnvio = String(selectedOrder.guia).trim().slice(0, 100);
            updateData.guia = deleteField();
          }
          if (selectedOrder.linkRastreo !== undefined) updateData.linkRastreo = trimmedLink.slice(0, 2048);
        }

        const shouldRestock =
          newStatus === 'Cancelado' &&
          !liveOrder.stockRestored &&
          prevEstado !== 'Cancelado' &&
          prevEstado !== 'Entregado' &&
          liveOrder.origen !== 'crm' &&
          liveOrder.origen !== 'cotizacion' &&
          Array.isArray(liveOrder.items);

        const stockRestores = [];
        if (shouldRestock) {
          const qtyByProd = new Map();
          for (const item of liveOrder.items) {
            if (!item || typeof item !== 'object' || !item.id) continue;
            const qty = Math.floor(Number(item.quantity || item.cantidad || 0));
            if (qty <= 0) continue;
            const pid = String(item.id);
            qtyByProd.set(pid, (qtyByProd.get(pid) || 0) + qty);
          }

          for (const [pid, totalQty] of qtyByProd.entries()) {
            const prodRef = doc(db, "productos", pid);
            const prodSnap = await tx.get(prodRef);
            if (!prodSnap.exists()) continue;
            const prodData = prodSnap.data();
            if (prodData.tipoEntrega !== 'bajo_pedido' && typeof prodData.stock === 'number') {
              const nextStock = Math.min(100000, Math.max(0, Math.floor(prodData.stock + totalQty)));
              stockRestores.push({ ref: prodRef, stock: nextStock });
            }
          }
          updateData.stockRestored = true;
        }

        for (const r of stockRestores) {
          tx.update(r.ref, { stock: r.stock });
        }
        tx.update(docRef, updateData);
        latestOrderData = {
          ...latestOrderData,
          ...updateData,
          transportadora: updateData.transportadora ?? liveOrder.transportadora,
          guiaEnvio: updateData.guiaEnvio ?? liveOrder.guiaEnvio ?? liveOrder.guia,
          linkRastreo: updateData.linkRastreo ?? liveOrder.linkRastreo,
        };
      });

      if (selectedOrder && selectedOrder.id === pedidoId) {
        setSelectedOrder(prev => prev ? { ...prev, ...latestOrderData, guia: '' } : prev);
      }

      // Enviar correo de notificación de envío solo en transición a 'Enviado' (evita duplicados)
      let emailToastSuffix = '';
      if (newStatus === 'Enviado' && prevEstado !== 'Enviado' && isValidRecipientEmail(latestOrderData.clienteEmail)) {
        const isLocal = isLocalBogotaOrder(latestOrderData);
        if (isEmailJsConfigured(storeConfig)) {
          const emailRes = await sendOrderStatusEmail({
            config: storeConfig,
            orderId: pedidoId,
            orderData: latestOrderData,
            whatsappClean,
            isLocalBogota: isLocal
          });
          if (emailRes.ok) {
            emailToastSuffix = ' · Correo enviado';
          } else if (!emailRes.skipped) {
            console.warn("No se pudo enviar correo de envío (EmailJS):", emailRes.error);
            emailToastSuffix = ' (correo falló)';
          }
        } else {
          try {
            let mensajeEntrega = '';
            if (isLocal) {
              mensajeEntrega = '<p style="font-size: 15px;">Nosotros mismos nos encargaremos de entregártelo para asegurarnos de que llegue impecable.</p>';
            } else {
              const transTxt = latestOrderData.transportadora ? ` por <strong>${escapeHtml(latestOrderData.transportadora)}</strong>` : '';
              const guiaVal = latestOrderData.guiaEnvio || latestOrderData.guia;
              const guiaTxt = guiaVal ? `<br/>Guía de rastreo: <strong>${escapeHtml(guiaVal)}</strong>` : '';
              mensajeEntrega = `<p style="font-size: 15px;">Tu paquete ya está en manos de la transportadora${transTxt} y va asegurado hasta tu puerta.${guiaTxt}</p>`;
            }

            const hasValidTrackingLink = isSafeHttpUrl(latestOrderData.linkRastreo);
            const textoBoton = isLocal ? 'Contactar por WhatsApp' : (hasValidTrackingLink ? 'Rastrear envío' : 'Consultar por WhatsApp');
            const linkBoton = isLocal || !hasValidTrackingLink
              ? `https://wa.me/${whatsappClean}?text=${encodeURIComponent(`Hola, quisiera saber novedades del envío de mi pedido ${pedidoId}`)}`
              : latestOrderData.linkRastreo;

            await addDoc(collection(db, "mail"), {
              to: latestOrderData.clienteEmail,
              from: 'velitasvans@gmail.com',
              message: {
                subject: `Tu pedido #${pedidoId.slice(0, 6)} está en camino 🚚`,
                html: `
                  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333; background-color: #fcfcfc; padding: 20px; border-radius: 8px; border: 1px solid #eaeaea;">
                    <h2 style="color: #f97316; margin-bottom: 5px;">¡Buenas noticias, ${escapeHtml(latestOrderData.clienteNombre || 'Cliente')}! 🚚💨</h2>
                    <p style="font-size: 15px;">Tu pedido (código <code>${escapeHtml(pedidoId)}</code>) ha sido despachado y está en camino a la dirección:</p>
                    <div style="background-color: #fff; padding: 15px; border-radius: 6px; border-left: 4px solid #f97316; margin: 20px 0;">
                      <p style="margin: 5px 0;">📍 <strong>${escapeHtml(latestOrderData.clienteDireccion || 'Dirección registrada')}</strong></p>
                    </div>
                    ${mensajeEntrega}
                    <div style="text-align: center; margin: 30px 0;">
                      <a href="${escapeHtml(linkBoton)}" style="background-color: #f97316; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">${textoBoton}</a>
                    </div>
                    <p style="font-size: 14px; color: #666; text-align: center;">¡Pronto podrás disfrutar de tus velas! 🕯️✨</p>
                  </div>
                `
              }
            });
          } catch (mailError) {
            console.error("Error al programar el correo:", mailError);
          }
        }
      }

      Swal.fire({
        icon: 'success',
        title: `Estado actualizado${emailToastSuffix}`,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 2800
      });
    } catch (error) {
      console.error("Error al actualizar pedido:", error);
      Swal.fire('Error', 'No se pudo actualizar el estado del pedido.', 'error');
    }
  };

  const handleSendManualOrderEmail = async (order) => {
    if (!order || !isValidRecipientEmail(order.clienteEmail)) {
      Swal.fire('Sin correo', 'Este pedido no tiene un correo electrónico válido del cliente.', 'info');
      return;
    }

    if (!isEmailJsConfigured(storeConfig)) {
      const res = await Swal.fire({
        title: 'Configura EmailJS primero',
        text: 'Para enviar correos automáticos desde la tienda en plan Spark, activa EmailJS en Ajustes → Correos Automáticos.',
        icon: 'info',
        showCancelButton: true,
        confirmButtonText: 'Ir a Ajustes',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#9a6234'
      });
      if (res.isConfirmed) {
        setSelectedOrder(null);
        setIsOrderModalOpen(false);
        setSettingsInitialCard('emails');
        setActiveTab('settings');
      }
      return;
    }

    setSendingOrderEmail(true);
    try {
      const result = await sendOrderStatusEmail({
        config: storeConfig,
        orderId: order.id,
        orderData: order,
        whatsappClean,
        isLocalBogota: isLocalBogotaOrder(order)
      });

      if (result.ok) {
        Swal.fire({
          icon: 'success',
          title: `Correo enviado a ${order.clienteEmail}`,
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 2800
        });
      } else {
        Swal.fire('No se pudo enviar', result.error || 'Verifica tu configuración de EmailJS en Ajustes.', 'error');
      }
    } finally {
      setSendingOrderEmail(false);
    }
  };

  const handleSendRestockEmail = async (alerta) => {
    if (!isValidRecipientEmail(alerta?.contacto)) return;

    if (!isEmailJsConfigured(storeConfig)) {
      const res = await Swal.fire({
        title: 'EmailJS no configurado',
        text: 'Activa EmailJS en Ajustes → Correos Automáticos para avisar con un clic, o abre tu app de correo.',
        icon: 'info',
        showCancelButton: true,
        confirmButtonText: 'Ir a Ajustes',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#9a6234'
      });
      if (res.isConfirmed) {
        setSettingsInitialCard('emails');
        setActiveTab('settings');
      }
      return;
    }

    setSendingAlertEmailId(alerta.id);
    try {
      const result = await sendRestockAlertEmail({ config: storeConfig, alerta });
      if (result.ok) {
        if (!alerta.atendido) {
          await updateDoc(doc(db, 'alertas_stock', alerta.id), { atendido: true });
        }
        Swal.fire({
          icon: 'success',
          title: `Aviso enviado a ${alerta.contacto}`,
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 2800
        });
      } else {
        Swal.fire('No se pudo enviar', result.error || 'Verifica tu configuración de EmailJS.', 'error');
      }
    } catch (error) {
      console.error('Error enviando aviso de stock:', error);
      Swal.fire('Error', 'No se pudo completar el aviso.', 'error');
    } finally {
      setSendingAlertEmailId(null);
    }
  };

  const getQuickEditRow = (prod) => {
    const draft = quickEdits[prod.id];
    if (draft) return draft;
    return {
      precio: prod.precio ?? '',
      stock: typeof prod.stock === 'number' ? String(prod.stock) : '',
      promocion: prod.promocion ?? prod.discount ?? '',
      publicado: prod.publicado !== false
    };
  };

  const handleQuickEditField = (prod, field, value) => {
    setQuickEdits((prev) => {
      const current = prev[prod.id] || {
        precio: prod.precio ?? '',
        stock: typeof prod.stock === 'number' ? String(prod.stock) : '',
        promocion: prod.promocion ?? prod.discount ?? '',
        publicado: prod.publicado !== false
      };
      return {
        ...prev,
        [prod.id]: {
          ...current,
          [field]: value
        }
      };
    });
  };

  const quickEditModifiedIds = useMemo(() => {
    return Object.keys(quickEdits).filter((id) => {
      const prod = productos.find((p) => p.id === id);
      if (!prod) return false;
      const draft = quickEdits[id];
      const origPrice = String(prod.precio ?? '');
      const origStock = typeof prod.stock === 'number' ? String(prod.stock) : '';
      const origPromo = String(prod.promocion ?? prod.discount ?? '');
      const origPub = prod.publicado !== false;
      return (
        String(draft.precio) !== origPrice ||
        String(draft.stock) !== origStock ||
        String(draft.promocion) !== origPromo ||
        Boolean(draft.publicado) !== origPub
      );
    });
  }, [quickEdits, productos]);

  const handleManualRestockCancelledOrder = async (order) => {
    if (!order?.id || order.stockRestored) return;
    try {
      let restoredCount = 0;
      await runTransaction(db, async (tx) => {
        const orderRef = doc(db, "pedidos", order.id);
        const orderSnap = await tx.get(orderRef);
        if (!orderSnap.exists()) return;
        const liveOrder = orderSnap.data();
        if (liveOrder.stockRestored) return;

        const qtyByProd = new Map();
        for (const item of (Array.isArray(liveOrder.items) ? liveOrder.items : [])) {
          if (!item || typeof item !== 'object' || !item.id) continue;
          const qty = Math.floor(Number(item.quantity || item.cantidad || 0));
          if (qty <= 0) continue;
          const pid = String(item.id);
          qtyByProd.set(pid, (qtyByProd.get(pid) || 0) + qty);
        }

        const updates = [];
        for (const [pid, totalQty] of qtyByProd.entries()) {
          const prodRef = doc(db, "productos", pid);
          const prodSnap = await tx.get(prodRef);
          if (!prodSnap.exists()) continue;
          const prodData = prodSnap.data();
          if (prodData.tipoEntrega !== 'bajo_pedido' && typeof prodData.stock === 'number') {
            const nextStock = Math.min(100000, Math.max(0, Math.floor(prodData.stock + totalQty)));
            updates.push({ ref: prodRef, stock: nextStock });
          }
        }
        for (const u of updates) {
          tx.update(u.ref, { stock: u.stock });
        }
        tx.update(orderRef, { stockRestored: true });
        restoredCount = updates.length;
      });
      setSelectedOrder((prev) => (prev && prev.id === order.id ? { ...prev, stockRestored: true } : prev));
      Swal.fire({
        icon: 'success',
        title: 'Stock restaurado',
        text: restoredCount > 0 ? `Se devolvió el stock de ${restoredCount} producto(s) al catálogo.` : 'Pedido marcado como restaurado.',
        timer: 2600,
        showConfirmButton: false
      });
    } catch (err) {
      console.error('Error restaurando stock en Admin:', err);
      Swal.fire('Error', 'No se pudo devolver el stock a la tienda.', 'error');
    }
  };

  const handleSaveQuickEdits = async () => {
    if (!isAdminUser || quickEditModifiedIds.length === 0) return;

    const updatesToApply = [];
    for (const id of quickEditModifiedIds) {
      const prod = productos.find((p) => p.id === id);
      if (!prod) continue;
      const draft = quickEdits[id];
      const parsedPrice = Number(draft.precio);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0 || parsedPrice > 1000000000) {
        Swal.fire('Precio inválido', `Revisa el precio de "${prod.nombre}".`, 'warning');
        return;
      }

      const updateFields = {
        precio: Math.round(parsedPrice),
        promocion: String(draft.promocion || '').trim().slice(0, 100),
        discount: deleteField(),
        publicado: Boolean(draft.publicado)
      };

      if (prod.tipoEntrega !== 'bajo_pedido') {
        const rawStock = String(draft.stock ?? '').trim();
        if (rawStock === '') {
          updateFields.stock = null;
        } else {
          const parsedStock = parseInt(rawStock, 10);
          if (Number.isNaN(parsedStock) || parsedStock < 0 || parsedStock > 100000) {
            Swal.fire('Stock inválido', `El stock de "${prod.nombre}" debe ser un número entero entre 0 y 100.000.`, 'warning');
            return;
          }
          updateFields.stock = parsedStock;
        }
      }

      updatesToApply.push({ id, updateFields });
    }

    setSavingQuickEdits(true);
    try {
      const batch = writeBatch(db);
      for (const { id, updateFields } of updatesToApply) {
        batch.update(doc(db, 'productos', id), updateFields);
      }
      await batch.commit();
      setQuickEdits({});
      Swal.fire({
        icon: 'success',
        title: `${updatesToApply.length} ${updatesToApply.length === 1 ? 'producto actualizado' : 'productos actualizados'}`,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 2600
      });
    } catch (error) {
      console.error('Error guardando edición rápida:', error);
      Swal.fire('Error', 'No se pudieron guardar los cambios en lote.', 'error');
    } finally {
      setSavingQuickEdits(false);
    }
  };

  const handleOpenModal = (prod = null) => {
    if (prod) {
      setEditingId(prod.id);
      setFormData({
        nombre: prod.nombre || '',
        descripcion: prod.descripcion || '',
        precio: prod.precio ?? '',
        precioAnterior: prod.precioAnterior ?? '',
        promocion: prod.promocion || prod.discount || '',
        categoria: prod.categoria || '',
        image: prod.image || prod.imageUrl || '',
        storagePath: prod.storagePath || '',
        imagenes: Array.isArray(prod.imagenes) ? prod.imagenes : [],
        storagePaths: Array.isArray(prod.storagePaths) ? prod.storagePaths : [],
        aromasText: Array.isArray(prod.aromas) ? prod.aromas.join(', ') : '',
        tamanosText: Array.isArray(prod.tamanos) ? prod.tamanos.join(', ') : '',
        preciosPorTamano: (prod.preciosPorTamano && typeof prod.preciosPorTamano === 'object') ? { ...prod.preciosPorTamano } : {},
        tipoEntrega: prod.tipoEntrega || 'inmediata',
        diasFabricacion: prod.diasFabricacion || 10,
        stock: typeof prod.stock === 'number' ? String(prod.stock) : '',
        publicado: prod.publicado !== false,
      });
    } else {
      setEditingId(null);
      setFormData({ nombre: '', descripcion: '', precio: '', precioAnterior: '', promocion: '', categoria: '', image: '', storagePath: '', imagenes: [], storagePaths: [], aromasText: '', tamanosText: '', preciosPorTamano: {}, tipoEntrega: 'inmediata', diasFabricacion: 10, stock: '', publicado: true });
    }
    setImageFile(null);
    setGalleryFiles([]);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
  };

  const handleOpenOrderModal = (pedido) => {
    setSelectedOrder(pedido);
    setInternalNoteDraft(internalOrderNotes[pedido.id]?.texto || '');
    setIsOrderModalOpen(true);
  };

  const handleCloseOrderModal = () => {
    setIsOrderModalOpen(false);
    setSelectedOrder(null);
    setInternalNoteDraft('');
  };

  const handleSaveInternalNote = async () => {
    if (!isAdminUser || !selectedOrder?.id) return;
    setSavingInternalNote(true);
    try {
      const cleanText = String(internalNoteDraft || '').trim().slice(0, 1000);
      const noteRef = doc(db, 'notasInternasPedidos', selectedOrder.id);
      if (!cleanText) {
        await deleteDoc(noteRef);
      } else {
        await setDoc(noteRef, {
          texto: cleanText,
          updatedAt: new Date().toISOString(),
          updatedBy: String(user?.email || '').slice(0, 254)
        });
      }
      Swal.fire({
        icon: 'success',
        title: cleanText ? 'Nota interna guardada' : 'Nota interna eliminada',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 2200
      });
    } catch (error) {
      console.error('Error guardando nota interna:', error);
      Swal.fire('Error', 'No se pudo guardar la nota interna.', 'error');
    } finally {
      setSavingInternalNote(false);
    }
  };

  useEffect(() => {
    if (!isModalOpen && !isOrderModalOpen && !selectedClient) return undefined;
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (isOrderModalOpen) handleCloseOrderModal();
      else if (selectedClient) setSelectedClient(null);
      else if (isModalOpen) handleCloseModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen, isOrderModalOpen, selectedClient]);

  const generateInvoicePDF = async (order) => {
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable')
    ]);
    const doc = new jsPDF();
    
    // Configuración básica
    doc.setFont("helvetica");

    // Fondo de agua (Logo)
    try {
      const response = await fetch('/logo.jpg');
      if (response.ok && (response.headers.get('content-type') || '').startsWith('image/')) {
        const blob = await response.blob();
        const base64 = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.readAsDataURL(blob);
        });
        doc.setGState(new doc.GState({ opacity: 0.1 }));
        doc.addImage(base64, 'JPEG', 55, 100, 100, 100);
        doc.setGState(new doc.GState({ opacity: 1.0 }));
      }
    } catch (e) {
      console.error("Error loading logo for PDF", e);
    }
    
    // Header - Logo o Nombre
    doc.setFontSize(24);
    doc.setTextColor(231, 76, 60); // Rojo velitas (o similar)
    doc.text("Velitas Vanesa", 14, 25);
    
    // Header - Información de la empresa
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Tel: ${storeConfig.whatsappNumber || '+57 322 857 5725'}`, 14, 32);
    doc.text(`Email: ${storeConfig.contactEmail || 'velitasvans@gmail.com'}`, 14, 37);
    doc.text("Bogotá, Colombia", 14, 42);

    // Detalles del recibo/factura
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text("Recibo de Compra", 140, 25);
    
    doc.setFontSize(10);
    doc.text(`N° de Orden: ${order.id.slice(0, 8).toUpperCase()}`, 140, 32);
    let orderDateStr = new Date().toLocaleDateString();
    try {
      if (order.fecha) {
        if (order.fecha.toDate) {
          orderDateStr = order.fecha.toDate().toLocaleDateString();
        } else if (order.fecha.seconds) {
          orderDateStr = new Date(order.fecha.seconds * 1000).toLocaleDateString();
        } else {
          orderDateStr = new Date(order.fecha).toLocaleDateString();
        }
      }
    } catch (e) {
      console.error("Error formatting date", e);
    }
    doc.text(`Fecha: ${orderDateStr}`, 140, 37);
    doc.text(`Estado: ${order.estado || 'Pendiente'}`, 140, 42);
    if (order.metodoPago) {
      doc.text(`Pago: ${order.metodoPago}`, 140, 47);
    }

    // Línea separadora
    doc.setDrawColor(200, 200, 200);
    doc.line(14, 52, 196, 52);

    // Información del cliente
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Facturado a:", 14, 62);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    let infoY = 68;
    const printClientLine = (label, value) => {
      const wrapped = doc.splitTextToSize(`${label}: ${value || 'N/A'}`, 180);
      doc.text(wrapped, 14, infoY);
      infoY += wrapped.length * 5;
    };
    printClientLine('Nombre', order.clienteNombre);
    if (order.clienteCedula) printClientLine('Cédula/NIT', order.clienteCedula);
    if (order.clienteEmail && order.clienteEmail !== 'sin-email@velitas.com') printClientLine('Email', order.clienteEmail);
    printClientLine('Teléfono', order.clienteTelefono);
    printClientLine('Dirección', order.clienteDireccion);
    if (order.clienteCiudad) printClientLine('Ciudad', order.clienteCiudad);

    // Tabla de productos
    const orderItems = (order.items || order.productos || []).filter(p => p && typeof p === 'object');
    const tableData = orderItems.map(p => [
      p.nombre || p.name || 'Producto',
      p.cantidad || p.quantity || 1,
      `$${Number(p.precio || p.price || 0).toLocaleString('es-CO')}`,
      `$${Math.round(Number(p.precio || p.price || 0) * (p.cantidad || p.quantity || 1)).toLocaleString('es-CO')}`
    ]);

    const totalOrder = Number(order.total || 0);
    const envioAmount = Number(order.costoEnvio ?? order.envioCosto ?? 0);
    const descuentoAmount = Number(order.descuento ?? 0);
    const computedItemsSum = orderItems.reduce(
      (sum, p) => sum + Number(p.precio || p.price || 0) * (p.cantidad || p.quantity || 1),
      0
    );
    const subtotal = order.subtotal !== undefined
      ? Number(order.subtotal)
      : (computedItemsSum > 0 ? Math.round(computedItemsSum) : Math.max(0, totalOrder - envioAmount + descuentoAmount));

    autoTable(doc, {
      startY: Math.max(98, infoY + 4),
      head: [['Producto', 'Cantidad', 'Precio Unit.', 'Subtotal']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [231, 76, 60] },
      styles: { fontSize: 10 }
    });

    // Totales
    let currentY = doc.lastAutoTable.finalY + 10;
    if (currentY > 245) {
      doc.addPage();
      currentY = 25;
    }
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");

    doc.text(`Subtotal:`, 125, currentY);
    doc.text(`$${subtotal.toLocaleString('es-CO')}`, 196, currentY, { align: 'right' });
    currentY += 6;

    if (descuentoAmount > 0) {
      const couponLabel = order.cupon ? `Descuento (${String(order.cupon).slice(0, 16)}):` : 'Descuento:';
      doc.text(couponLabel, 125, currentY);
      doc.text(`-$${descuentoAmount.toLocaleString('es-CO')}`, 196, currentY, { align: 'right' });
      currentY += 6;
    }

    const envioLabel = order.ubicacion === 'nacional' && envioAmount === 0
      ? 'Contra Entrega'
      : (envioAmount === 0 ? 'Gratis' : `$${envioAmount.toLocaleString('es-CO')}`);
    doc.text(`Costo de Envío:`, 125, currentY);
    doc.text(envioLabel, 196, currentY, { align: 'right' });
    currentY += 7;

    doc.setFont("helvetica", "bold");
    doc.text(`Total:`, 125, currentY);
    doc.text(`$${totalOrder.toLocaleString('es-CO')}`, 196, currentY, { align: 'right' });

    const noteContent = order.notaPedido || order.notas;
    if (noteContent) {
      currentY += 12;
      if (currentY > 255) {
        doc.addPage();
        currentY = 25;
      }
      doc.setFont("helvetica", "bold");
      doc.text("Nota / Dedicatoria:", 14, currentY);
      doc.setFont("helvetica", "normal");
      const wrappedNote = doc.splitTextToSize(String(noteContent), 180);
      doc.text(wrappedNote, 14, currentY + 6);
    }

    // Footer
    doc.setFont("helvetica", "italic");
    doc.setFontSize(10);
    doc.setTextColor(150, 150, 150);
    doc.text("¡Gracias por iluminar tus momentos con Velitas Vanesa!", 105, 280, { align: 'center' });

    doc.save(`Recibo_VelitasVanesa_${order.id.slice(0, 8)}.pdf`);
  };

  const generateShippingLabelPDF = async (order) => {
    const { jsPDF } = await import('jspdf');
    const docPdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a6' });
    const isLocal = isLocalBogotaOrder(order);
    const shortId = `#${String(order.id || '').slice(0, 8).toUpperCase()}`;
    const itemsList = Array.isArray(order.items) ? order.items.filter(it => it && typeof it === 'object') : [];
    const totalUnits = itemsList.reduce((acc, it) => acc + (Number(it.cantidad || it.quantity) || 1), 0);
    const guiaVal = String(order.guiaEnvio || order.guia || '').trim();

    docPdf.setFont('helvetica');
    docPdf.setDrawColor(40, 40, 40);
    docPdf.setLineWidth(0.7);
    docPdf.rect(4, 4, 97, 140);

    // Encabezado
    docPdf.setFillColor(154, 98, 52);
    docPdf.rect(4, 4, 97, 16, 'F');
    docPdf.setTextColor(255, 255, 255);
    docPdf.setFont('helvetica', 'bold');
    docPdf.setFontSize(13);
    docPdf.text('VELITAS VANESA', 8, 12);
    docPdf.setFontSize(9);
    docPdf.setFont('helvetica', 'normal');
    docPdf.text(`PEDIDO ${shortId}`, 97, 12, { align: 'right' });
    docPdf.setFontSize(7.5);
    docPdf.text('Velas Artesanales de Cera de Soja', 8, 17);
    docPdf.text(toDateSafe(order.fecha)?.toLocaleDateString('es-CO') || new Date().toLocaleDateString('es-CO'), 97, 17, { align: 'right' });

    // Remitente
    docPdf.setTextColor(80, 80, 80);
    docPdf.setFont('helvetica', 'bold');
    docPdf.setFontSize(7.5);
    docPdf.text('REMITENTE:', 8, 26);
    docPdf.setFont('helvetica', 'normal');
    docPdf.setTextColor(30, 30, 30);
    docPdf.text(`Velitas Vanesa · Tel: ${storeConfig.whatsappNumber || '+57 322 857 5725'}`, 8, 30.5);
    docPdf.text('Bogotá, Colombia · Transv. 73 G Bis A #73 B Sur-23', 8, 34.5);

    docPdf.setDrawColor(200, 200, 200);
    docPdf.setLineWidth(0.3);
    docPdf.line(8, 38, 97, 38);

    // Destinatario (Destacado)
    docPdf.setTextColor(154, 98, 52);
    docPdf.setFont('helvetica', 'bold');
    docPdf.setFontSize(8.5);
    docPdf.text('DESTINATARIO:', 8, 44);

    docPdf.setTextColor(15, 15, 15);
    docPdf.setFontSize(12);
    const nameLines = docPdf.splitTextToSize(String(order.clienteNombre || 'Cliente').toUpperCase(), 89);
    docPdf.text(nameLines, 8, 50.5);
    let y = 50.5 + nameLines.length * 5.2;

    docPdf.setFont('helvetica', 'bold');
    docPdf.setFontSize(9.5);
    docPdf.text(`Tel: ${order.clienteTelefono || 'Sin teléfono'}`, 8, y + 1);
    y += 6.5;

    docPdf.setFont('helvetica', 'normal');
    docPdf.setFontSize(9.5);
    const addrLines = docPdf.splitTextToSize(`Dirección: ${order.clienteDireccion || 'Sin dirección'}`, 89);
    docPdf.text(addrLines, 8, y);
    y += addrLines.length * 4.6 + 2;

    // Badge Local / Nacional
    docPdf.setFillColor(isLocal ? 220 : 224, isLocal ? 252 : 231, isLocal ? 231 : 255);
    docPdf.roundedRect(8, y, 89, 8.5, 1.5, 1.5, 'F');
    docPdf.setTextColor(isLocal ? 22 : 55, isLocal ? 101 : 48, isLocal ? 52 : 163);
    docPdf.setFont('helvetica', 'bold');
    docPdf.setFontSize(8.5);
    const destinoLabel = isLocal
      ? 'ENTREGA LOCAL — BOGOTÁ Y SABANA'
      : `ENVÍO NACIONAL${order.transportadora ? ` · ${String(order.transportadora).toUpperCase()}` : ''}`;
    docPdf.text(destinoLabel, 52.5, y + 5.7, { align: 'center' });
    y += 12;

    if (guiaVal) {
      docPdf.setTextColor(30, 30, 30);
      docPdf.setFont('helvetica', 'bold');
      docPdf.setFontSize(8.5);
      docPdf.text(`Guía: ${guiaVal}`, 8, y);
      y += 5;
    }

    // Contra Entrega alert if applicable
    if (order.metodoPago === 'Contra Entrega') {
      docPdf.setFillColor(254, 243, 199);
      docPdf.roundedRect(8, y, 89, 9, 1.5, 1.5, 'F');
      docPdf.setTextColor(146, 64, 14);
      docPdf.setFont('helvetica', 'bold');
      docPdf.setFontSize(9);
      docPdf.text(`COBRAR CONTRA ENTREGA: $${Number(order.total || 0).toLocaleString('es-CO')}`, 52.5, y + 6, { align: 'center' });
      y += 12;
    }

    // Resumen de contenido
    docPdf.setDrawColor(210, 210, 210);
    docPdf.line(8, y, 97, y);
    y += 5;
    docPdf.setTextColor(60, 60, 60);
    docPdf.setFont('helvetica', 'bold');
    docPdf.setFontSize(8);
    docPdf.text(`CONTENIDO (${totalUnits} ${totalUnits === 1 ? 'unidad' : 'unidades'}):`, 8, y);
    y += 4.2;
    docPdf.setFont('helvetica', 'normal');
    docPdf.setFontSize(7.5);
    const itemsPreview = itemsList
      .slice(0, 4)
      .map(it => `• ${it.cantidad || it.quantity || 1}x ${String(it.nombre || 'Vela').slice(0, 42)}`)
      .join('\n') + (itemsList.length > 4 ? `\n+ ${itemsList.length - 4} artículo(s) más` : '');
    const wrappedItems = docPdf.splitTextToSize(itemsPreview || 'Velas artesanales', 89);
    docPdf.text(wrappedItems.slice(0, 5), 8, y);

    // Bloque de Tarjeta Dedicatoria si el cliente incluyó una
    if (order.dedicatoria && (order.dedicatoria.para || order.dedicatoria.mensaje || order.dedicatoria.de)) {
      const ded = order.dedicatoria;
      const dedY = Math.min(102, y + wrappedItems.slice(0, 4).length * 3.6 + 3);
      docPdf.setFillColor(255, 250, 245);
      docPdf.setDrawColor(180, 120, 70);
      docPdf.roundedRect(8, dedY, 89, 21, 1.5, 1.5, 'FD');
      docPdf.setTextColor(124, 74, 33);
      docPdf.setFont('helvetica', 'bold');
      docPdf.setFontSize(7.5);
      docPdf.text(`TARJETA DEDICATORIA (${String(ded.estilo || 'clasica').toUpperCase()})`, 10, dedY + 4.5);
      docPdf.setTextColor(40, 40, 40);
      docPdf.setFont('helvetica', 'normal');
      docPdf.setFontSize(7);
      const dedLine1 = `Para: ${ded.para || 'Especial'}   |   De: ${ded.de || 'Cliente'}`;
      docPdf.text(dedLine1.slice(0, 62), 10, dedY + 8.8);
      const msgLines = docPdf.splitTextToSize(`"${ded.mensaje || ''}"`, 84);
      docPdf.text(msgLines.slice(0, 3), 10, dedY + 12.6);
    }

    // Sello FRÁGIL inferior
    docPdf.setFillColor(220, 38, 38);
    docPdf.rect(8, 126, 89, 13, 'F');
    docPdf.setTextColor(255, 255, 255);
    docPdf.setFont('helvetica', 'bold');
    docPdf.setFontSize(10.5);
    docPdf.text('FRÁGIL — VELAS ARTESANALES', 52.5, 132, { align: 'center' });
    docPdf.setFont('helvetica', 'normal');
    docPdf.setFontSize(7.2);
    docPdf.text('Mantener en lugar fresco · No exponer al sol ni al calor', 52.5, 136.5, { align: 'center' });

    docPdf.save(`Etiqueta_Envio_${order.id.slice(0, 8)}.pdf`);
  };

  const handleDownloadSocialCard = async (prod) => {
    const { isConfirmed, isDenied } = await Swal.fire({
      title: `📸 Imagen para redes: ${prod.nombre}`,
      text: 'Elige el formato para descargar la tarjeta con el marco de tu temporada activa:',
      icon: 'question',
      showDenyButton: true,
      showCancelButton: true,
      confirmButtonText: 'Post Cuadrado (1:1)',
      denyButtonText: 'Historia Vertical (9:16)',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#9a6234',
      denyButtonColor: '#1f2937'
    });
    if (!isConfirmed && !isDenied) return;
    const format = isDenied ? 'story' : 'post';
    const igRaw = String(storeConfig.instagramUrl || '').trim();
    const igMatch = igRaw.match(/instagram\.com\/([^/?#]+)/i);
    const instagramHandle = igMatch ? `@${igMatch[1]}` : '@velitas_vans';
    try {
      await downloadSocialProductCard({
        product: prod,
        format,
        seasonThemeId: storeConfig.seasonTheme || 'clasica',
        instagramHandle
      });
      Swal.fire({
        icon: 'success',
        title: `Imagen ${format === 'story' ? 'Historia 9:16' : 'Post 1:1'} descargada`,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 2600
      });
    } catch (err) {
      console.error('Error generando tarjeta social:', err);
      Swal.fire('Error', 'No se pudo generar la imagen. Verifica que el producto tenga foto válida.', 'error');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      Swal.fire('Archivo inválido', 'Solo se permiten archivos de imagen.', 'warning');
      e.target.value = '';
      return;
    }
    if (file.size >= 10 * 1024 * 1024) {
      Swal.fire('Imagen muy grande', 'La imagen debe pesar menos de 10 MB.', 'warning');
      e.target.value = '';
      return;
    }
    setImageFile(file);
  };

  const handleGalleryFilesChange = (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;
    const valid = [];
    for (const file of selected) {
      if (!file.type.startsWith('image/')) {
        Swal.fire('Archivo inválido', 'Solo se permiten archivos de imagen.', 'warning');
        continue;
      }
      if (file.size >= 10 * 1024 * 1024) {
        Swal.fire('Imagen muy grande', `${file.name} supera los 10 MB.`, 'warning');
        continue;
      }
      valid.push(file);
    }
    const maxAdditional = Math.max(0, 5 - (formData.imagenes?.length || 0));
    setGalleryFiles(prev => [...prev, ...valid].slice(0, maxAdditional));
    e.target.value = '';
  };

  const handleRemoveExistingGalleryImage = (idx) => {
    setFormData(prev => ({
      ...prev,
      imagenes: (prev.imagenes || []).filter((_, i) => i !== idx),
      storagePaths: (prev.storagePaths || []).filter((_, i) => i !== idx),
    }));
  };

  const handleRemoveNewGalleryFile = (idx) => {
    setGalleryFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!isAdminUser) {
      Swal.fire('Atención', 'Debes iniciar sesión con una cuenta de administrador para realizar esta acción.', 'warning');
      return;
    }
    
    const parsedPrice = Number(formData.precio);
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      Swal.fire('Atención', 'Ingresa un precio válido.', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      let finalImageUrl = formData.image;
      let finalStoragePath = formData.storagePath || '';

      // Si hay archivo principal, subimos a Cloudinary
      if (imageFile) {
        const uploaded = await uploadImageToCloudinary(imageFile, 'velas');
        finalImageUrl = uploaded.url;
        finalStoragePath = uploaded.publicId ? `cloudinary:${uploaded.publicId}` : '';
      }

      // Subir fotos adicionales de galería a Cloudinary
      const uploadedGalleryUrls = [...(formData.imagenes || [])];
      const uploadedGalleryPaths = [...(formData.storagePaths || [])];
      for (const gFile of galleryFiles) {
        const uploaded = await uploadImageToCloudinary(gFile, 'velas/galeria');
        uploadedGalleryUrls.push(uploaded.url);
        uploadedGalleryPaths.push(uploaded.publicId ? `cloudinary:${uploaded.publicId}` : '');
      }

      const parsedAromas = String(formData.aromasText || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
        .slice(0, 20);
      const parsedTamanos = String(formData.tamanosText || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
        .slice(0, 10);

      const rawStock = String(formData.stock ?? '').trim();
      let parsedStock = null;
      if (formData.tipoEntrega !== 'bajo_pedido' && rawStock !== '') {
        const numericStock = parseInt(rawStock, 10);
        if (Number.isNaN(numericStock) || numericStock < 0) {
          Swal.fire('Atención', 'El stock debe ser un número entero igual o mayor a 0.', 'warning');
          setIsSaving(false);
          return;
        }
        parsedStock = numericStock;
      }

      const rawPrevPrice = String(formData.precioAnterior ?? '').trim();
      let parsedPrevPrice = null;
      if (rawPrevPrice !== '') {
        const numericPrev = Number(rawPrevPrice);
        if (Number.isNaN(numericPrev) || numericPrev < 0) {
          Swal.fire('Atención', 'El precio anterior debe ser un número válido.', 'warning');
          setIsSaving(false);
          return;
        }
        parsedPrevPrice = numericPrev > parsedPrice ? numericPrev : null;
      }

      const trimmedNombre = formData.nombre.trim();
      if (!trimmedNombre) {
        Swal.fire('Atención', 'El nombre del producto es obligatorio.', 'warning');
        setIsSaving(false);
        return;
      }

      const cleanAromas = Array.from(new Set(parsedAromas.map(a => a.slice(0, 100)).filter(Boolean))).slice(0, 20);
      const cleanTamanos = Array.from(new Set(parsedTamanos.map(t => t.slice(0, 100)).filter(Boolean))).slice(0, 10);

      const cleanPreciosPorTamano = {};
      if (formData.preciosPorTamano && typeof formData.preciosPorTamano === 'object') {
        cleanTamanos.forEach((size) => {
          const rawVal = formData.preciosPorTamano[size];
          if (rawVal !== '' && rawVal !== null && rawVal !== undefined) {
            const numVal = Number(rawVal);
            if (Number.isFinite(numVal) && numVal > 0 && numVal <= 1000000000) {
              cleanPreciosPorTamano[size] = Math.round(numVal);
            }
          }
        });
      }

      const productToSave = {
        nombre: trimmedNombre.slice(0, 200),
        descripcion: formData.descripcion.trim().slice(0, 2000),
        precio: parsedPrice,
        precioAnterior: parsedPrevPrice,
        promocion: formData.promocion.trim().slice(0, 100),
        categoria: (formData.categoria || '').trim().slice(0, 100),
        image: finalImageUrl,
        storagePath: finalStoragePath,
        imagenes: uploadedGalleryUrls.slice(0, 5),
        storagePaths: uploadedGalleryPaths.slice(0, 5),
        aromas: cleanAromas,
        tamanos: cleanTamanos,
        preciosPorTamano: cleanPreciosPorTamano,
        tipoEntrega: formData.tipoEntrega || 'inmediata',
        diasFabricacion: parseInt(formData.diasFabricacion, 10) || 10,
        stock: parsedStock,
        publicado: formData.publicado !== false,
      };

      if (editingId) {
        // Actualizar y limpiar alias legacy para evitar badges fantasma
        const docRef = doc(db, "productos", editingId);
        await updateDoc(docRef, { ...productToSave, discount: deleteField(), imageUrl: deleteField() });
      } else {
        // Crear
        await addDoc(collection(db, "productos"), productToSave);
      }

      handleCloseModal();
    } catch (error) {
      console.error("Error al guardar producto:", error);
      Swal.fire('Error', 'Error al guardar el producto: ' + error.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickStockChange = async (prod, delta) => {
    if (!isAdminUser || prod.tipoEntrega === 'bajo_pedido') return;
    const current = typeof prod.stock === 'number' ? prod.stock : 0;
    const nextStock = Math.max(0, current + delta);
    try {
      await updateDoc(doc(db, "productos", prod.id), { stock: nextStock });
    } catch (error) {
      console.error("Error al actualizar stock:", error);
      Swal.fire('Error', 'No se pudo actualizar el stock.', 'error');
    }
  };

  const handleToggleStockAlert = async (alertDoc) => {
    if (!isAdminUser || !alertDoc?.id) return;
    try {
      await updateDoc(doc(db, "alertas_stock", alertDoc.id), { atendido: !alertDoc.atendido });
    } catch (error) {
      console.error("Error actualizando alerta de stock:", error);
      Swal.fire('Error', 'No se pudo actualizar la alerta.', 'error');
    }
  };

  const handleDeleteStockAlert = async (alertId) => {
    if (!isAdminUser || !alertId) return;
    try {
      await deleteDoc(doc(db, "alertas_stock", alertId));
    } catch (error) {
      console.error("Error eliminando alerta de stock:", error);
      Swal.fire('Error', 'No se pudo eliminar la alerta.', 'error');
    }
  };

  const getCustomerWhatsAppLink = (rawPhone, message) => {
    const digits = String(rawPhone || '').replace(/\D/g, '');
    if (digits.length < 7) return null;
    const normalized = digits.length === 10 && digits.startsWith('3') ? `57${digits}` : digits;
    return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
  };

  const handleTogglePublicado = async (prod) => {
    if (!isAdminUser) return;
    const nextPublicado = prod.publicado === false;
    if (nextPublicado && !prod.image && !prod.imageUrl) {
      const confirm = await Swal.fire({
        title: 'Producto sin imagen',
        text: `"${prod.nombre}" todavía no tiene foto. ¿Seguro que quieres publicarlo en la tienda pública?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#f97316',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Publicar igual',
        cancelButtonText: 'Mejor subir foto primero',
      });
      if (!confirm.isConfirmed) return;
    }
    try {
      await updateDoc(doc(db, "productos", prod.id), { publicado: nextPublicado });
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: nextPublicado ? 'Producto publicado en la tienda' : 'Producto ocultado como borrador',
        showConfirmButton: false,
        timer: 2200,
      });
    } catch (error) {
      console.error("Error cambiando visibilidad:", error);
      Swal.fire('Error', 'No se pudo cambiar la visibilidad del producto.', 'error');
    }
  };

  const handleDelete = async (prod) => {
    if (!isAdminUser) return;
    const result = await Swal.fire({
      title: '¿Estás seguro?',
      text: "¿Seguro que deseas eliminar este producto?",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#000',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });
    if (result.isConfirmed) {
      try {
        await deleteDoc(doc(db, "productos", prod.id));
        const imgTarget = isLegacyFirebaseStorageTarget(prod.storagePath)
          ? prod.storagePath
          : (isLegacyFirebaseStorageTarget(prod.image) ? prod.image : null);
        if (imgTarget) {
          deleteObject(ref(storage, imgTarget)).catch((err) => console.warn("No se pudo borrar imagen en Storage:", err));
        }
        if (Array.isArray(prod.storagePaths)) {
          prod.storagePaths.forEach(p => {
            if (isLegacyFirebaseStorageTarget(p)) {
              deleteObject(ref(storage, p)).catch((err) => console.warn("No se pudo borrar foto de galería:", err));
            }
          });
        }
        Swal.fire('Eliminado!', 'El producto ha sido eliminado.', 'success');
      } catch (error) {
        console.error("Error al eliminar producto:", error);
        Swal.fire('Error', 'Error al eliminar el producto.', 'error');
      }
    }
  };

  const dashboardStats = useMemo(() => {
    let totalRevenue = 0;
    let totalDiscounts = 0;
    let pendingOrders = 0;
    let validOrdersCount = 0;
    const statusCounts = { Pendiente: 0, Procesando: 0, Enviado: 0, Entregado: 0, Cancelado: 0 };
    const salesBuckets = Object.create(null);
    const productSales = Object.create(null);
    const aromaSales = Object.create(null);
    const paymentSales = Object.create(null);
    const locationSales = { bogota: 0, nacional: 0 };

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime();
    const startOf7Days = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime();
    const startOfPrev7Days = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 13).getTime();
    const startOf30Days = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29).getTime();
    const startOfPrev30Days = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 59).getTime();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();

    const rangeMeta = {
      today: { cutoffMs: startOfToday, prevStartMs: startOfYesterday, prevEndMs: startOfToday, prevLabel: 'vs ayer', seriesMode: 'hour', seriesTitle: 'Ventas de Hoy (por hora)' },
      '7d': { cutoffMs: startOf7Days, prevStartMs: startOfPrev7Days, prevEndMs: startOf7Days, prevLabel: 'vs 7 días ant.', seriesMode: 'day', seriesTitle: 'Ventas Diarias (últimos 7 días)' },
      '30d': { cutoffMs: startOf30Days, prevStartMs: startOfPrev30Days, prevEndMs: startOf30Days, prevLabel: 'vs 30 días ant.', seriesMode: 'day', seriesTitle: 'Ventas Diarias (últimos 30 días)' },
      month: { cutoffMs: startOfMonth, prevStartMs: startOfPrevMonth, prevEndMs: startOfMonth, prevLabel: 'vs mes anterior', seriesMode: 'day', seriesTitle: 'Ventas Diarias (este mes)' },
      all: { cutoffMs: 0, prevStartMs: 0, prevEndMs: 0, prevLabel: '', seriesMode: 'month', seriesTitle: 'Ventas por Mes' }
    }[dashboardRange] || { cutoffMs: 0, prevStartMs: 0, prevEndMs: 0, prevLabel: '', seriesMode: 'month', seriesTitle: 'Ventas por Mes' };

    const getOrderTimeMs = (pedido) => {
      const dt = toDateSafe(pedido.fecha);
      if (dt) return dt.getTime();
      return Number(pedido.timestamp) || 0;
    };

    const formatDayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const formatDayLabel = (d) => d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });

    if (rangeMeta.seriesMode === 'day') {
      const cursor = new Date(rangeMeta.cutoffMs);
      const endMs = startOfToday;
      while (cursor.getTime() <= endMs) {
        const key = formatDayKey(cursor);
        salesBuckets[key] = { name: formatDayLabel(cursor), Ventas: 0, Pedidos: 0 };
        cursor.setDate(cursor.getDate() + 1);
      }
    }

    const rangedPedidos = rangeMeta.cutoffMs > 0
      ? pedidos.filter(p => getOrderTimeMs(p) >= rangeMeta.cutoffMs)
      : pedidos;

    let prevRevenue = 0;
    let prevOrders = 0;
    if (rangeMeta.prevStartMs > 0) {
      pedidos.forEach(p => {
        if ((p.estado || '').toLowerCase() === 'cancelado') return;
        const ms = getOrderTimeMs(p);
        if (ms >= rangeMeta.prevStartMs && ms < rangeMeta.prevEndMs) {
          prevRevenue += Number(p.total) || 0;
          prevOrders += 1;
        }
      });
    }

    rangedPedidos.forEach(pedido => {
      const estadoRaw = pedido.estado || 'Pendiente';
      const estadoLower = estadoRaw.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(statusCounts, estadoRaw)) {
        statusCounts[estadoRaw] += 1;
      }
      if (estadoLower === 'pendiente') {
        pendingOrders += 1;
      }
      if (estadoLower === 'cancelado') {
        return;
      }

      validOrdersCount += 1;
      const pedidoTotal = Number(pedido.total) || 0;
      totalRevenue += pedidoTotal;
      totalDiscounts += Number(pedido.descuento) || 0;

      const payMethod = String(pedido.metodoPago || 'Sin especificar').trim() || 'Sin especificar';
      if (!paymentSales[payMethod]) {
        paymentSales[payMethod] = { name: payMethod, Ingresos: 0, Pedidos: 0 };
      }
      paymentSales[payMethod].Ingresos += pedidoTotal;
      paymentSales[payMethod].Pedidos += 1;

      if (isLocalBogotaOrder(pedido)) {
        locationSales.bogota += 1;
      } else {
        locationSales.nacional += 1;
      }

      const orderMs = getOrderTimeMs(pedido);
      if (orderMs > 0) {
        const date = new Date(orderMs);
        if (!Number.isNaN(date.getTime())) {
          if (rangeMeta.seriesMode === 'day') {
            const key = formatDayKey(date);
            if (!salesBuckets[key]) {
              salesBuckets[key] = { name: formatDayLabel(date), Ventas: 0, Pedidos: 0 };
            }
            salesBuckets[key].Ventas += pedidoTotal;
            salesBuckets[key].Pedidos += 1;
          } else if (rangeMeta.seriesMode === 'hour') {
            const h = String(date.getHours()).padStart(2, '0');
            const key = `${h}:00`;
            if (!salesBuckets[key]) {
              salesBuckets[key] = { name: `${h}h`, Ventas: 0, Pedidos: 0 };
            }
            salesBuckets[key].Ventas += pedidoTotal;
            salesBuckets[key].Pedidos += 1;
          } else {
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            const monthLabel = date.toLocaleString('es-ES', { month: 'short', year: '2-digit' });
            if (!salesBuckets[monthKey]) {
              salesBuckets[monthKey] = { name: monthLabel, Ventas: 0, Pedidos: 0 };
            }
            salesBuckets[monthKey].Ventas += pedidoTotal;
            salesBuckets[monthKey].Pedidos += 1;
          }
        }
      }

      if (Array.isArray(pedido.items)) {
        pedido.items.forEach(item => {
          if (!item || typeof item !== 'object') return;
          const qty = Number(item.quantity || item.cantidad || 1);
          if (!Number.isFinite(qty) || qty <= 0) return;
          const unitPrice = Number(item.precio) || 0;
          const prodLabel = stripVariantSuffix(item.baseNombre || item.nombre || 'Producto');
          if (prodLabel) {
            if (!productSales[prodLabel]) {
              productSales[prodLabel] = { Cantidad: 0, Ingresos: 0 };
            }
            productSales[prodLabel].Cantidad += qty;
            productSales[prodLabel].Ingresos += qty * unitPrice;
          }

          let aroma = String(item.aroma || item.aromaSeleccionado || '').trim();
          if (!aroma && typeof item.nombre === 'string') {
            const match = item.nombre.match(/Aroma:\s*([^,)]+)/i);
            if (match) aroma = match[1].trim();
          }
          if (aroma) {
            aromaSales[aroma] = (aromaSales[aroma] || 0) + qty;
          }
        });
      }
    });

    const computeDeltaPct = (curr, prev) => {
      if (!rangeMeta.prevStartMs) return null;
      if (prev === 0) return curr > 0 ? 100 : 0;
      return Math.round(((curr - prev) / prev) * 100);
    };

    const revenueDeltaPct = computeDeltaPct(totalRevenue, prevRevenue);
    const ordersDeltaPct = computeDeltaPct(validOrdersCount, prevOrders);

    const locationData = [
      { name: 'Bogotá y Sabana', value: locationSales.bogota },
      { name: 'Nacional', value: locationSales.nacional }
    ];

    const salesSeriesData = Object.keys(salesBuckets)
      .sort()
      .map(key => salesBuckets[key]);

    const topProductsData = Object.keys(productSales)
      .map(name => ({
        name,
        shortName: name.length > 18 ? `${name.slice(0, 17)}…` : name,
        Cantidad: productSales[name].Cantidad,
        Ingresos: Math.round(productSales[name].Ingresos)
      }))
      .sort((a, b) => b.Cantidad - a.Cantidad)
      .slice(0, 6);

    const paymentMethodData = Object.values(paymentSales)
      .sort((a, b) => b.Ingresos - a.Ingresos);

    const topAromasData = Object.keys(aromaSales)
      .map(name => ({ name, Cantidad: aromaSales[name] }))
      .sort((a, b) => b.Cantidad - a.Cantidad)
      .slice(0, 6);

    const COLORS = ['#9a6234', '#c27d48', '#d97706', '#0f766e', '#2563eb', '#7c3aed'];
    const LOCATION_COLORS = ['#9a6234', '#2563eb'];

    const clientesMap = Object.create(null);
    pedidos.forEach(pedido => {
      if ((pedido.estado || '').toLowerCase() === 'cancelado') return;
      const normEmail = pedido.clienteEmail && pedido.clienteEmail !== 'sin-email@velitas.com'
        ? String(pedido.clienteEmail).trim().toLowerCase()
        : '';
      const normPhone = String(pedido.clienteTelefono || '').replace(/\D/g, '').replace(/^57(?=\d{10}$)/, '');
      const idCliente = normEmail || normPhone || 'Desconocido';
      if (idCliente === 'Desconocido') return;

      if (!clientesMap[idCliente]) {
        clientesMap[idCliente] = {
          id: idCliente,
          nombre: pedido.clienteNombre || 'Sin Nombre',
          email: normEmail ? pedido.clienteEmail.trim() : 'N/A',
          telefono: pedido.clienteTelefono || 'N/A',
          direccion: pedido.clienteDireccion || 'N/A',
          totalComprado: 0,
          numeroPedidos: 0,
          ultimoPedido: pedido.fecha || pedido.timestamp,
          pedidos: []
        };
      }

      clientesMap[idCliente].totalComprado += Number(pedido.total) || 0;
      clientesMap[idCliente].numeroPedidos += 1;
      clientesMap[idCliente].pedidos.push(pedido);

      const currentDate = getOrderTimeMs(pedido);
      const lastDate = toDateSafe(clientesMap[idCliente].ultimoPedido)?.getTime() || Number(clientesMap[idCliente].ultimoPedido) || 0;
      if (currentDate > lastDate) {
        clientesMap[idCliente].ultimoPedido = pedido.fecha || pedido.timestamp;
      }
    });

    const clientesData = Object.values(clientesMap).sort((a, b) => b.totalComprado - a.totalComprado);

    const lowStockCount = productos.filter(
      p => p.tipoEntrega !== 'bajo_pedido' && typeof p.stock === 'number' && p.stock <= 5
    ).length;
    const outOfStockCount = productos.filter(
      p => p.tipoEntrega !== 'bajo_pedido' && typeof p.stock === 'number' && p.stock === 0
    ).length;
    const averageTicket = validOrdersCount > 0 ? Math.round(totalRevenue / validOrdersCount) : 0;
    const allPendingOrdersCount = pedidos.filter(p => (p.estado || 'Pendiente').toLowerCase() === 'pendiente').length;
    const pendingStockAlertsCount = stockAlerts.filter(a => !a.atendido).length;
    const recentOrders = pedidos.slice(0, 5);

    return {
      totalRevenue,
      totalDiscounts,
      totalOrders: validOrdersCount,
      pendingOrders,
      allPendingOrdersCount,
      averageTicket,
      lowStockCount,
      outOfStockCount,
      pendingStockAlertsCount,
      statusCounts,
      revenueDeltaPct,
      ordersDeltaPct,
      prevPeriodLabel: rangeMeta.prevLabel,
      salesSeriesTitle: rangeMeta.seriesTitle,
      salesSeriesData,
      topProductsData,
      paymentMethodData,
      topAromasData,
      COLORS,
      LOCATION_COLORS,
      clientesData,
      locationData,
      recentOrders
    };
  }, [pedidos, productos, stockAlerts, dashboardRange]);

  const productCategories = useMemo(() => {
    const set = new Set(productos.map(p => p.categoria || 'Sin categoría'));
    return ['Todas', ...Array.from(set)];
  }, [productos]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return productos.filter(prod => {
      const cat = prod.categoria || 'Sin categoría';
      if (productCategoryFilter !== 'Todas' && cat !== productCategoryFilter) return false;
      if (productStockFilter === 'low' && !(prod.tipoEntrega !== 'bajo_pedido' && typeof prod.stock === 'number' && prod.stock <= 5)) return false;
      if (productStockFilter === 'out' && !(prod.tipoEntrega !== 'bajo_pedido' && typeof prod.stock === 'number' && prod.stock === 0)) return false;
      if (productStockFilter === 'bajo_pedido' && prod.tipoEntrega !== 'bajo_pedido') return false;
      if (productStockFilter === 'drafts' && prod.publicado !== false) return false;
      if (!q) return true;
      return (prod.nombre || '').toLowerCase().includes(q) || (prod.descripcion || '').toLowerCase().includes(q) || cat.toLowerCase().includes(q);
    });
  }, [productos, productSearch, productCategoryFilter, productStockFilter]);

  const filteredPedidos = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return pedidos.filter(pedido => {
      const est = pedido.estado || 'Pendiente';
      if (orderStatusFilter !== 'Todos' && est !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        pedido.id.toLowerCase().includes(q) ||
        (pedido.clienteNombre || '').toLowerCase().includes(q) ||
        (pedido.clienteEmail || '').toLowerCase().includes(q) ||
        (pedido.clienteTelefono || '').toLowerCase().includes(q)
      );
    });
  }, [pedidos, orderSearch, orderStatusFilter]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return dashboardStats.clientesData;
    return dashboardStats.clientesData.filter(c =>
      (c.nombre || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.telefono || '').toLowerCase().includes(q) ||
      (c.direccion || '').toLowerCase().includes(q)
    );
  }, [dashboardStats.clientesData, clientSearch]);

  const handleExportOrdersCsv = () => {
    const headers = ['ID', 'Fecha', 'Cliente', 'Email', 'Telefono', 'Direccion', 'Ubicacion', 'MetodoPago', 'Estado', 'Cupon', 'Subtotal', 'Envio', 'Descuento', 'Total', 'Articulos'];
    const rows = filteredPedidos.map(p => [
      p.id,
      toDateSafe(p.fecha)?.toLocaleString('es-CO') || '',
      p.clienteNombre || '',
      p.clienteEmail || '',
      p.clienteTelefono || '',
      p.clienteDireccion || '',
      p.ubicacion || '',
      p.metodoPago || '',
      p.estado || 'Pendiente',
      p.cupon || '',
      p.subtotal ?? '',
      p.costoEnvio ?? '',
      p.descuento ?? '',
      p.total ?? 0,
      (Array.isArray(p.items) ? p.items : []).filter(i => i && typeof i === 'object').map(i => `${i.quantity || i.cantidad || 1}x ${i.nombre || 'Producto'}`).join(' | ')
    ]);
    downloadCsv(`pedidos_velitas_vanesa_${getLocalDateFileStamp()}.csv`, headers, rows);
  };

  const handleExportClientsCsv = () => {
    const headers = ['Nombre', 'Telefono', 'Email', 'Direccion', 'TotalComprado', 'NumeroPedidos', 'UltimoPedido'];
    const rows = filteredClients.map(c => [
      c.nombre,
      c.telefono,
      c.email,
      c.direccion,
      c.totalComprado,
      c.numeroPedidos,
      toDateSafe(c.ultimoPedido)?.toLocaleDateString('es-CO') || ''
    ]);
    downloadCsv(`clientes_velitas_vanesa_${getLocalDateFileStamp()}.csv`, headers, rows);
  };

  if (!isAdminUser) {
    return (
      <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f9fafb', padding: '1rem' }}>
        <div style={{ backgroundColor: 'white', padding: '2rem 1.5rem', borderRadius: '16px', boxShadow: '0 10px 25px rgba(0,0,0,0.08)', maxWidth: '420px', width: '100%', textAlign: 'center' }}>
          <img src="/logo.jpg" alt="Velitas Admin" style={{ height: '56px', width: 'auto', marginBottom: '1rem', borderRadius: '10px' }} />
          <h2 style={{ margin: '0 0 0.75rem 0', color: '#1f2937' }}>Panel de Administración</h2>
          <p style={{ color: '#51443b', marginBottom: '1.5rem', lineHeight: 1.5, fontSize: '0.95rem' }}>
            {user
              ? `La cuenta ${user.email} no tiene permisos de administrador.`
              : 'Inicia sesión con una cuenta de administrador para acceder a este panel.'}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {!user ? (
              <button type="button" onClick={handleAdminLogin} className="btn-primary" style={{ justifyContent: 'center', width: '100%' }}>
                Iniciar sesión con Google
              </button>
            ) : (
              <button type="button" onClick={handleAdminLogout} className="btn-secondary" style={{ justifyContent: 'center', width: '100%' }}>
                Cambiar de cuenta
              </button>
            )}
            <a href="/" className="btn-secondary" style={{ display: 'inline-block', textDecoration: 'none', textAlign: 'center', padding: '0.65rem 1rem' }}>
              Volver a la Tienda
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-layout">
      {/* Sidebar minimalista (responsive en móvil) */}
      <aside className="admin-sidebar">
        <div className="sidebar-top-row">
          <div className="sidebar-header">
            <img src="/logo.jpg" alt="Velitas Admin" className="sidebar-logo" />
            <h2>Velitas Admin</h2>
          </div>
          <div className="sidebar-mobile-actions">
            <a href="/" className="sidebar-mobile-btn">Tienda</a>
            <button type="button" onClick={handleAdminLogout} className="sidebar-mobile-btn logout">Salir</button>
          </div>
        </div>
        <nav className="sidebar-nav" aria-label="Navegación de administración">
          <button type="button" className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}><ChartIcon /><span>Dashboard</span></button>
          <button type="button" className={`nav-item ${activeTab === 'productos' ? 'active' : ''}`} onClick={() => setActiveTab('productos')}><PackageIcon /><span>Productos</span></button>
          <button type="button" className={`nav-item ${activeTab === 'pedidos' ? 'active' : ''}`} onClick={() => setActiveTab('pedidos')}><ShoppingBagIcon /><span>Pedidos</span></button>
          <button type="button" className={`nav-item ${activeTab === 'clientes' ? 'active' : ''}`} onClick={() => setActiveTab('clientes')}><UsersIcon /><span>Clientes</span></button>
          <button type="button" className={`nav-item ${activeTab === 'club' ? 'active' : ''}`} onClick={() => setActiveTab('club')}><MailNavIcon /><span>Club</span></button>
          <button type="button" className={`nav-item ${activeTab === 'cupones' ? 'active' : ''}`} onClick={() => setActiveTab('cupones')}><TagIcon /><span>Cupones</span></button>
          <button type="button" className={`nav-item ${activeTab === 'banners' ? 'active' : ''}`} onClick={() => setActiveTab('banners')}><ImageIcon /><span>Banners</span></button>
          <button type="button" className={`nav-item ${activeTab === 'resenas' ? 'active' : ''}`} onClick={() => setActiveTab('resenas')}><StarNavIcon /><span>Reseñas</span></button>
          <button type="button" className={`nav-item ${activeTab === 'cotizaciones' ? 'active' : ''}`} onClick={() => setActiveTab('cotizaciones')}><ClipboardListIcon /><span>Cotizaciones{pendingQuotesCount > 0 ? ` (${pendingQuotesCount})` : ''}</span></button>
          <button type="button" className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => setActiveTab('settings')}><SettingsIcon /><span>Ajustes</span></button>
        </nav>
        <div className="sidebar-footer">
          <a href="/" className="nav-item" style={{ fontSize: '0.9rem' }}>← Ver Tienda</a>
          <button type="button" onClick={handleAdminLogout} className="nav-item" style={{ background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', color: '#dc2626', fontSize: '0.9rem' }}>
            Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Contenido Principal */}
      <main className="admin-main">
        {activeTab === 'dashboard' && (
          <>
            <div className="main-header" style={{ flexWrap: 'wrap', gap: '1rem', marginBottom: '1.15rem' }}>
              <div>
                <h1 style={{ marginBottom: '0.35rem' }}>Dashboard de Estadísticas</h1>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    padding: '0.2rem 0.6rem',
                    borderRadius: '999px',
                    backgroundColor: storeConfig.vacationMode ? '#fee2e2' : '#dcfce7',
                    color: storeConfig.vacationMode ? '#991b1b' : '#166534'
                  }}>
                    {storeConfig.vacationMode ? '⏸️ Tienda en pausa' : '🟢 Tienda abierta'}
                  </span>
                  <button
                    type="button"
                    onClick={() => { setSettingsInitialCard('emails'); setActiveTab('settings'); }}
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      padding: '0.2rem 0.6rem',
                      borderRadius: '999px',
                      border: 'none',
                      cursor: 'pointer',
                      backgroundColor: isEmailJsConfigured(storeConfig) ? '#eff6ff' : '#f3f4f6',
                      color: isEmailJsConfigured(storeConfig) ? '#1d4ed8' : '#6b7280'
                    }}
                  >
                    {isEmailJsConfigured(storeConfig) ? '📧 Correos activos' : '📧 Configurar correos'}
                  </button>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: 'Todo' },
                  { id: 'today', label: 'Hoy' },
                  { id: '7d', label: '7 días' },
                  { id: '30d', label: '30 días' },
                  { id: 'month', label: 'Este mes' }
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDashboardRange(opt.id)}
                    style={{
                      padding: '0.4rem 0.85rem',
                      borderRadius: '99px',
                      border: `1px solid ${dashboardRange === opt.id ? '#9a6234' : '#d1d5db'}`,
                      backgroundColor: dashboardRange === opt.id ? '#9a6234' : 'white',
                      color: dashboardRange === opt.id ? 'white' : '#374151',
                      fontSize: '0.82rem',
                      fontWeight: dashboardRange === opt.id ? 700 : 500,
                      cursor: 'pointer'
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="admin-kpi-grid">
              <div className="dash-kpi-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                  <h3 style={{ color: '#6b7280', fontSize: '0.86rem', margin: 0 }}>Ingresos</h3>
                  {dashboardStats.revenueDeltaPct !== null && (
                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '0.14rem 0.45rem',
                      borderRadius: '999px',
                      backgroundColor: dashboardStats.revenueDeltaPct >= 0 ? '#dcfce7' : '#fee2e2',
                      color: dashboardStats.revenueDeltaPct >= 0 ? '#166534' : '#991b1b'
                    }}>
                      {dashboardStats.revenueDeltaPct >= 0 ? '▲' : '▼'} {Math.abs(dashboardStats.revenueDeltaPct)}%
                    </span>
                  )}
                </div>
                <p style={{ fontSize: '1.7rem', fontWeight: 'bold', color: '#1f2937', margin: '0.35rem 0 0.2rem' }}>
                  ${dashboardStats.totalRevenue.toLocaleString('es-CO')}
                </p>
                <small style={{ color: '#6b7280', fontSize: '0.75rem', display: 'block' }}>
                  Ticket prom.: ${dashboardStats.averageTicket.toLocaleString('es-CO')}
                  {dashboardStats.prevPeriodLabel ? ` · ${dashboardStats.prevPeriodLabel}` : ''}
                </small>
                {dashboardStats.totalDiscounts > 0 && (
                  <small style={{ color: '#059669', fontSize: '0.73rem', display: 'block', marginTop: '0.15rem' }}>
                    Descuentos: -${dashboardStats.totalDiscounts.toLocaleString('es-CO')}
                  </small>
                )}
              </div>

              <button
                type="button"
                className="dash-kpi-card dash-kpi-btn"
                onClick={() => { setOrderStatusFilter('Todos'); setActiveTab('pedidos'); }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', width: '100%' }}>
                  <h3 style={{ color: '#6b7280', fontSize: '0.86rem', margin: 0 }}>Pedidos Válidos</h3>
                  {dashboardStats.ordersDeltaPct !== null && (
                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '0.14rem 0.45rem',
                      borderRadius: '999px',
                      backgroundColor: dashboardStats.ordersDeltaPct >= 0 ? '#dcfce7' : '#fee2e2',
                      color: dashboardStats.ordersDeltaPct >= 0 ? '#166534' : '#991b1b'
                    }}>
                      {dashboardStats.ordersDeltaPct >= 0 ? '▲' : '▼'} {Math.abs(dashboardStats.ordersDeltaPct)}%
                    </span>
                  )}
                </div>
                <p style={{ fontSize: '1.7rem', fontWeight: 'bold', color: '#1f2937', margin: '0.35rem 0 0.2rem' }}>
                  {dashboardStats.totalOrders}
                </p>
                <small style={{ color: '#6b7280', fontSize: '0.74rem' }}>
                  {dashboardStats.statusCounts.Enviado} env. · {dashboardStats.statusCounts.Entregado} entr. · {dashboardStats.statusCounts.Cancelado} canc.
                </small>
              </button>

              <button
                type="button"
                className="dash-kpi-card dash-kpi-btn"
                style={{ borderLeft: '4px solid #f97316' }}
                onClick={() => { setOrderStatusFilter('Pendiente'); setActiveTab('pedidos'); }}
              >
                <h3 style={{ color: '#6b7280', fontSize: '0.86rem', margin: 0 }}>Pedidos Pendientes</h3>
                <p style={{ fontSize: '1.7rem', fontWeight: 'bold', color: '#f97316', margin: '0.35rem 0 0.2rem' }}>
                  {dashboardStats.pendingOrders}
                </p>
                <small style={{ color: '#6b7280', fontSize: '0.75rem' }}>
                  {dashboardRange !== 'all' && dashboardStats.allPendingOrdersCount !== dashboardStats.pendingOrders
                    ? `${dashboardStats.allPendingOrdersCount} en total · Atender →`
                    : 'Ir a pedidos pendientes →'}
                </small>
              </button>

              <button
                type="button"
                className="dash-kpi-card dash-kpi-btn"
                style={{ borderLeft: `4px solid ${dashboardStats.outOfStockCount > 0 ? '#dc2626' : '#10b981'}` }}
                onClick={() => { setProductStockFilter('low'); setActiveTab('productos'); }}
              >
                <h3 style={{ color: '#6b7280', fontSize: '0.86rem', margin: 0 }}>Stock Bajo / Agotados</h3>
                <p style={{ fontSize: '1.7rem', fontWeight: 'bold', color: dashboardStats.lowStockCount > 0 ? '#dc2626' : '#10b981', margin: '0.35rem 0 0.2rem' }}>
                  {dashboardStats.lowStockCount}
                </p>
                <small style={{ color: dashboardStats.outOfStockCount > 0 ? '#dc2626' : '#6b7280', fontSize: '0.75rem' }}>
                  {dashboardStats.outOfStockCount > 0
                    ? `${dashboardStats.outOfStockCount} agotados · Revisar →`
                    : 'Inventario saludable →'}
                </small>
              </button>

              <button
                type="button"
                className="dash-kpi-card dash-kpi-btn"
                style={{ borderLeft: '4px solid #8b5cf6' }}
                onClick={() => setActiveTab('cotizaciones')}
              >
                <h3 style={{ color: '#6b7280', fontSize: '0.86rem', margin: 0 }}>Cotizaciones / Club</h3>
                <p style={{ fontSize: '1.7rem', fontWeight: 'bold', color: '#8b5cf6', margin: '0.35rem 0 0.2rem' }}>
                  {pendingQuotesCount}
                </p>
                <small style={{ color: '#6b7280', fontSize: '0.75rem' }}>
                  {dashboardStats.pendingStockAlertsCount} alertas stock · {subscribersCount} en Club
                </small>
              </button>
            </div>

            {/* Bloque accionable: Últimos pedidos + Centro de pendientes */}
            <div className="dash-action-grid">
              <div className="admin-chart-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', gap: '0.5rem' }}>
                  <h3 style={{ margin: 0, color: '#1f2937', fontSize: '1rem' }}>🛍️ Últimos Pedidos</h3>
                  <button
                    type="button"
                    onClick={() => { setOrderStatusFilter('Todos'); setActiveTab('pedidos'); }}
                    style={{ background: 'none', border: 'none', color: '#9a6234', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', padding: 0 }}
                  >
                    Ver todos →
                  </button>
                </div>
                {dashboardStats.recentOrders.length === 0 ? (
                  <div className="empty-state" style={{ padding: '1.5rem 0' }}>Aún no hay pedidos registrados.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {dashboardStats.recentOrders.map((order) => {
                      const est = order.estado || 'Pendiente';
                      const estStyle =
                        est === 'Pendiente' ? { bg: '#fff7ed', color: '#c2410c' } :
                        est === 'Procesando' ? { bg: '#eff6ff', color: '#1d4ed8' } :
                        est === 'Enviado' ? { bg: '#f5f3ff', color: '#6d28d9' } :
                        est === 'Entregado' ? { bg: '#ecfdf5', color: '#047857' } :
                        { bg: '#fef2f2', color: '#b91c1c' };
                      return (
                        <button
                          key={order.id}
                          type="button"
                          onClick={() => handleOpenOrderModal(order)}
                          className="dash-recent-order-row"
                        >
                          <div style={{ minWidth: 0, textAlign: 'left' }}>
                            <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#1f2937', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {order.clienteNombre || 'Cliente'} <span style={{ color: '#9ca3af', fontWeight: 500 }}>#{order.id.slice(0, 6)}</span>
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                              {toDateSafe(order.fecha)?.toLocaleDateString('es-CO') || ''} · {order.metodoPago || 'Pago'}
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                            <span style={{ fontWeight: 700, fontSize: '0.86rem', color: '#1f2937' }}>
                              ${Number(order.total || 0).toLocaleString('es-CO')}
                            </span>
                            <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.18rem 0.55rem', borderRadius: '999px', backgroundColor: estStyle.bg, color: estStyle.color }}>
                              {est}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="admin-chart-card">
                <h3 style={{ margin: '0 0 0.85rem', color: '#1f2937', fontSize: '1rem' }}>⚡ Para Atender Ahora</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  <button
                    type="button"
                    className="dash-task-row"
                    onClick={() => { setOrderStatusFilter('Pendiente'); setActiveTab('pedidos'); }}
                  >
                    <span>📦 Pedidos pendientes por confirmar/despachar</span>
                    <strong style={{ color: dashboardStats.allPendingOrdersCount > 0 ? '#ea580c' : '#059669' }}>
                      {dashboardStats.allPendingOrdersCount}
                    </strong>
                  </button>
                  <button
                    type="button"
                    className="dash-task-row"
                    onClick={() => { setProductStockFilter('all'); setActiveTab('productos'); }}
                  >
                    <span>🔔 Solicitudes &ldquo;Avísame cuando vuelva&rdquo;</span>
                    <strong style={{ color: dashboardStats.pendingStockAlertsCount > 0 ? '#b45309' : '#059669' }}>
                      {dashboardStats.pendingStockAlertsCount}
                    </strong>
                  </button>
                  <button
                    type="button"
                    className="dash-task-row"
                    onClick={() => setActiveTab('cotizaciones')}
                  >
                    <span>🎉 Cotizaciones de eventos sin responder</span>
                    <strong style={{ color: pendingQuotesCount > 0 ? '#7c3aed' : '#059669' }}>
                      {pendingQuotesCount}
                    </strong>
                  </button>
                  <button
                    type="button"
                    className="dash-task-row"
                    onClick={() => { setProductStockFilter('low'); setQuickEditMode(true); setActiveTab('productos'); }}
                  >
                    <span>📉 Velas agotadas o con stock bajo (≤5)</span>
                    <strong style={{ color: dashboardStats.lowStockCount > 0 ? '#dc2626' : '#059669' }}>
                      {dashboardStats.lowStockCount}
                    </strong>
                  </button>
                  <button
                    type="button"
                    className="dash-task-row"
                    onClick={() => setActiveTab('club')}
                  >
                    <span>💌 Miembros activos en el Club de Clientes</span>
                    <strong style={{ color: '#9a6234' }}>{subscribersCount}</strong>
                  </button>
                </div>
              </div>
            </div>

            <div className="admin-charts-grid">
              <div className="admin-chart-card dash-chart-wide">
                <h3 style={{ marginBottom: '1rem', color: '#374151', fontSize: '1rem' }}>{dashboardStats.salesSeriesTitle}</h3>
                <div style={{ height: 280 }}>
                  {dashboardStats.salesSeriesData.length > 0 && dashboardStats.salesSeriesData.some(d => d.Ventas > 0) ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={dashboardStats.salesSeriesData} margin={{ top: 8, right: 16, left: 4, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis
                          width={58}
                          tick={{ fontSize: 11 }}
                          tickFormatter={(value) => value >= 1000000 ? `$${(value / 1000000).toFixed(1)}M` : (value >= 1000 ? `$${Math.round(value / 1000)}k` : `$${value}`)}
                        />
                        <RechartsTooltip
                          formatter={(value, name) => name === 'Ventas' ? [`$${Number(value).toLocaleString('es-CO')}`, 'Ventas'] : [value, name]}
                        />
                        <Line type="monotone" dataKey="Ventas" stroke="#9a6234" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 6 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="empty-state">No hay ventas registradas en este periodo</div>
                  )}
                </div>
              </div>

              <div className="admin-chart-card">
                <h3 style={{ marginBottom: '1rem', color: '#374151', fontSize: '1rem' }}>🕯️ Top Velas Más Vendidas</h3>
                <div style={{ height: 280 }}>
                  {dashboardStats.topProductsData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dashboardStats.topProductsData} layout="vertical" margin={{ left: 6, right: 16 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                        <XAxis type="number" allowDecimals={false} />
                        <YAxis dataKey="shortName" type="category" width={122} tick={{ fontSize: 11 }} />
                        <RechartsTooltip
                          labelFormatter={(_, payload) => payload?.[0]?.payload?.name || ''}
                          formatter={(value, _, item) => [
                            `${value} uds ($${Number(item?.payload?.Ingresos || 0).toLocaleString('es-CO')})`,
                            'Vendidas'
                          ]}
                        />
                        <Bar dataKey="Cantidad" fill="#9a6234" radius={[0, 6, 6, 0]}>
                          {dashboardStats.topProductsData.map((entry, index) => (
                            <Cell key={`cell-${entry.name}`} fill={dashboardStats.COLORS[index % dashboardStats.COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="empty-state">No hay productos vendidos en este periodo</div>
                  )}
                </div>
              </div>

              <div className="admin-chart-card">
                <h3 style={{ marginBottom: '1rem', color: '#374151', fontSize: '1rem' }}>💳 Ingresos por Método de Pago</h3>
                {dashboardStats.paymentMethodData.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingTop: '0.25rem' }}>
                    {dashboardStats.paymentMethodData.map((pm, idx) => {
                      const pct = dashboardStats.totalRevenue > 0
                        ? Math.round((pm.Ingresos / dashboardStats.totalRevenue) * 100)
                        : 0;
                      const barColor = dashboardStats.COLORS[idx % dashboardStats.COLORS.length];
                      return (
                        <div key={pm.name}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: '0.85rem', marginBottom: '0.25rem' }}>
                            <span style={{ fontWeight: 600, color: '#1f2937' }}>
                              {pm.name} <span style={{ color: '#6b7280', fontWeight: 400 }}>({pm.Pedidos})</span>
                            </span>
                            <span style={{ fontWeight: 700, color: '#1f2937' }}>
                              ${pm.Ingresos.toLocaleString('es-CO')} <span style={{ color: '#6b7280', fontSize: '0.76rem' }}>({pct}%)</span>
                            </span>
                          </div>
                          <div style={{ width: '100%', height: '8px', backgroundColor: '#f3f4f6', borderRadius: '999px', overflow: 'hidden' }}>
                            <div style={{ width: `${Math.max(4, pct)}%`, height: '100%', backgroundColor: barColor, borderRadius: '999px' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="empty-state" style={{ padding: '2rem 0' }}>No hay pagos registrados en este periodo</div>
                )}
              </div>

              <div className="admin-chart-card">
                <h3 style={{ marginBottom: '1rem', color: '#374151', fontSize: '1rem' }}>🚚 Envíos por Ubicación</h3>
                <div style={{ height: 260 }}>
                  {dashboardStats.locationData.some(d => d.value > 0) ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={dashboardStats.locationData}
                          cx="50%"
                          cy="50%"
                          innerRadius={44}
                          outerRadius={84}
                          paddingAngle={3}
                          dataKey="value"
                          label={({ name, percent }) => `${name.split(' ')[0]} ${(percent * 100).toFixed(0)}%`}
                        >
                          {dashboardStats.locationData.map((entry, index) => (
                            <Cell key={`loc-${entry.name}`} fill={dashboardStats.LOCATION_COLORS[index % dashboardStats.LOCATION_COLORS.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip formatter={(value) => [`${value} pedidos`, 'Envíos']} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="empty-state">No hay envíos registrados en este periodo</div>
                  )}
                </div>
              </div>

              <div className="admin-chart-card">
                <h3 style={{ marginBottom: '1rem', color: '#374151', fontSize: '1rem' }}>🌸 Top Aromas Más Pedidos</h3>
                {dashboardStats.topAromasData.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', paddingTop: '0.25rem' }}>
                    {(() => {
                      const maxQty = dashboardStats.topAromasData[0]?.Cantidad || 1;
                      return dashboardStats.topAromasData.map((aroma, idx) => {
                        const widthPct = Math.round((aroma.Cantidad / maxQty) * 100);
                        return (
                          <div key={aroma.name}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.22rem' }}>
                              <span style={{ fontWeight: 600, color: '#1f2937' }}>{aroma.name}</span>
                              <span style={{ fontWeight: 700, color: '#7c4a21' }}>{aroma.Cantidad} uds</span>
                            </div>
                            <div style={{ width: '100%', height: '8px', backgroundColor: '#faf5f0', borderRadius: '999px', overflow: 'hidden' }}>
                              <div style={{ width: `${Math.max(8, widthPct)}%`, height: '100%', backgroundColor: dashboardStats.COLORS[idx % dashboardStats.COLORS.length], borderRadius: '999px' }} />
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                ) : (
                  <div className="empty-state" style={{ padding: '2rem 0' }}>
                    Aún no hay pedidos con aroma seleccionado en este periodo.
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {activeTab === 'productos' && (
          <>
            <div className="main-header" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
              <h1>Gestión de Catálogo</h1>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    if (quickEditMode && quickEditModifiedIds.length > 0) {
                      setQuickEdits({});
                    }
                    setQuickEditMode((prev) => !prev);
                  }}
                  style={quickEditMode ? { backgroundColor: '#fffbeb', borderColor: '#f59e0b', color: '#92400e', fontWeight: 700 } : undefined}
                >
                  {quickEditMode ? '✕ Salir edición rápida' : '⚡ Edición rápida'}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={async () => {
                    try {
                      await downloadCatalogPdf({ products: productos, storeConfig });
                      Swal.fire({
                        icon: 'success',
                        title: 'Catálogo PDF descargado',
                        toast: true,
                        position: 'top-end',
                        showConfirmButton: false,
                        timer: 2600
                      });
                    } catch (err) {
                      console.error('Error generando catálogo PDF:', err);
                      Swal.fire('Error', 'No se pudo generar el catálogo PDF.', 'error');
                    }
                  }}
                >
                  📄 Catálogo PDF
                </button>
                <button className="btn-primary" onClick={() => handleOpenModal()}>
                  <PlusIcon /> Nuevo Producto
                </button>
              </div>
            </div>

            {quickEditMode && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', backgroundColor: '#fffbeb', border: '1px solid #fcd34d', borderRadius: '12px', padding: '0.85rem 1.1rem', marginBottom: '1.1rem' }}>
                <div style={{ fontSize: '0.86rem', color: '#92400e' }}>
                  <strong>⚡ Edición rápida activa:</strong> cambia precios, stock, promociones o estado directo en la tabla y guarda todo en un clic.
                  {quickEditModifiedIds.length > 0 && (
                    <span style={{ marginLeft: '0.5rem', fontWeight: 700, backgroundColor: '#fef3c7', padding: '0.15rem 0.55rem', borderRadius: '999px' }}>
                      {quickEditModifiedIds.length} {quickEditModifiedIds.length === 1 ? 'cambio pendiente' : 'cambios pendientes'}
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {quickEditModifiedIds.length > 0 && (
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={savingQuickEdits}
                      onClick={() => setQuickEdits({})}
                      style={{ fontSize: '0.82rem', padding: '0.45rem 0.8rem' }}
                    >
                      Descartar
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={savingQuickEdits || quickEditModifiedIds.length === 0}
                    onClick={handleSaveQuickEdits}
                    style={{ fontSize: '0.84rem', padding: '0.48rem 1rem', opacity: (savingQuickEdits || quickEditModifiedIds.length === 0) ? 0.55 : 1 }}
                  >
                    {savingQuickEdits ? 'Guardando...' : `Guardar cambios (${quickEditModifiedIds.length})`}
                  </button>
                </div>
              </div>
            )}

            {stockAlerts.length > 0 && (
              <div style={{ backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', padding: '1rem 1.15rem', marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
                  <strong style={{ color: '#92400e', fontSize: '0.95rem' }}>
                    🔔 Solicitudes "Avísame cuando vuelva" ({stockAlerts.filter(a => !a.atendido).length} pendientes de {stockAlerts.length})
                  </strong>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '220px', overflowY: 'auto' }}>
                  {stockAlerts.slice(0, 20).map((alerta) => {
                    const waLink = !String(alerta.contacto || '').includes('@')
                      ? getCustomerWhatsAppLink(
                          alerta.contacto,
                          `¡Hola${alerta.nombre ? ` ${alerta.nombre}` : ''}! 🕯️ Ya tenemos nuevamente disponible "${alerta.productNombre}" en Velitas Vanesa. Puedes verla aquí: ${window.location.origin}/producto/${alerta.productId}`
                        )
                      : null;
                    return (
                      <div key={alerta.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', backgroundColor: alerta.atendido ? '#f9fafb' : '#ffffff', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #f3f4f6', opacity: alerta.atendido ? 0.65 : 1 }}>
                        <div style={{ fontSize: '0.84rem', color: '#374151', minWidth: 0 }}>
                          <strong>{alerta.productNombre}</strong> · {alerta.nombre ? `${alerta.nombre} — ` : ''}<span style={{ color: '#6b7280' }}>{alerta.contacto}</span>
                          <span style={{ marginLeft: '0.45rem', fontSize: '0.75rem', color: '#9ca3af' }}>
                            ({toDateSafe(alerta.fecha)?.toLocaleDateString('es-CO') || ''})
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
                          {waLink && (
                            <a href={waLink} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.76rem', fontWeight: 600, padding: '0.3rem 0.6rem', borderRadius: '6px', backgroundColor: '#dcfce7', color: '#166534', textDecoration: 'none' }}>
                              WhatsApp
                            </a>
                          )}
                          {isValidRecipientEmail(alerta.contacto) && (
                            <button
                              type="button"
                              onClick={() => handleSendRestockEmail(alerta)}
                              disabled={sendingAlertEmailId === alerta.id}
                              style={{ fontSize: '0.76rem', fontWeight: 600, padding: '0.3rem 0.6rem', borderRadius: '6px', backgroundColor: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', cursor: 'pointer' }}
                            >
                              {sendingAlertEmailId === alerta.id ? 'Enviando...' : 'Correo'}
                            </button>
                          )}
                          <button type="button" onClick={() => handleToggleStockAlert(alerta)} className="btn-secondary" style={{ fontSize: '0.76rem', padding: '0.3rem 0.6rem' }}>
                            {alerta.atendido ? 'Reabrir' : 'Atendida'}
                          </button>
                          <button type="button" onClick={() => handleDeleteStockAlert(alerta.id)} className="btn-secondary" style={{ fontSize: '0.76rem', padding: '0.3rem 0.55rem', color: '#b91c1c' }} aria-label="Eliminar alerta">
                            ✕
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Buscar vela por nombre, descripción o categoría..."
                style={{ flex: '1 1 240px', padding: '0.6rem 0.9rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.9rem' }}
              />
              <select
                value={productCategoryFilter}
                onChange={(e) => setProductCategoryFilter(e.target.value)}
                style={{ padding: '0.6rem 0.9rem', borderRadius: '8px', border: '1px solid #d1d5db', backgroundColor: 'white', fontSize: '0.9rem' }}
              >
                {productCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
              <select
                value={productStockFilter}
                onChange={(e) => setProductStockFilter(e.target.value)}
                style={{ padding: '0.6rem 0.9rem', borderRadius: '8px', border: '1px solid #d1d5db', backgroundColor: 'white', fontSize: '0.9rem' }}
              >
                <option value="all">Todo el stock</option>
                <option value="low">Stock bajo / agotado (&le;5)</option>
                <option value="out">Solo agotados (0)</option>
                <option value="bajo_pedido">Bajo pedido</option>
                <option value="drafts">Solo borradores (ocultos)</option>
              </select>
            </div>

            {loading ? (
              <div className="loading-state">Cargando catálogo...</div>
            ) : (
              <div className="table-card">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Imagen</th>
                      <th>Nombre & Descripción</th>
                      <th>Categoría</th>
                      <th>Precio</th>
                      <th>Stock</th>
                      <th>Promoción</th>
                      <th className="text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map(prod => {
                      const draftRow = quickEditMode ? getQuickEditRow(prod) : null;
                      const isRowModified = quickEditMode && quickEditModifiedIds.includes(prod.id);
                      const isDraftState = quickEditMode ? !draftRow.publicado : prod.publicado === false;
                      return (
                      <tr key={prod.id} style={isRowModified ? { backgroundColor: '#fef9c3' } : (isDraftState ? { backgroundColor: '#fffbeb' } : undefined)}>
                        <td>
                          {prod.image || prod.imageUrl ? (
                            <img src={getResponsiveCloudinaryUrl(prod.image || prod.imageUrl, 160)} alt={prod.nombre} loading="lazy" decoding="async" className="table-img" />
                          ) : (
                            <div className="table-img-placeholder">Sin imagen</div>
                          )}
                        </td>
                        <td>
                          <div className="prod-name" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                            <span>{prod.nombre}</span>
                            {isDraftState && (
                              <span style={{ backgroundColor: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d', padding: '0.1rem 0.45rem', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 700 }}>
                                📝 Borrador (Oculto)
                              </span>
                            )}
                          </div>
                          <div className="product-desc">{(prod.descripcion || '').substring(0, 50)}{(prod.descripcion || '').length > 50 ? '...' : ''}</div>
                        </td>
                        <td>
                          <span style={{ backgroundColor: '#f3f4f6', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.85rem' }}>
                            {prod.categoria || 'Sin categoría'}
                          </span>
                        </td>
                        <td style={{ fontWeight: 'bold' }}>
                          {quickEditMode ? (
                            <input
                              type="number"
                              min="0"
                              step="500"
                              aria-label={`Precio de ${prod.nombre}`}
                              value={draftRow.precio}
                              onChange={(e) => handleQuickEditField(prod, 'precio', e.target.value)}
                              style={{ width: '98px', padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.86rem', fontWeight: 700 }}
                            />
                          ) : (
                            `$${Number(prod.precio || 0).toLocaleString('es-CO')}`
                          )}
                        </td>
                        <td>
                          {prod.tipoEntrega === 'bajo_pedido' ? (
                            <span style={{ backgroundColor: '#ede9fe', color: '#6d28d9', padding: '0.25rem 0.6rem', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                              Bajo pedido
                            </span>
                          ) : quickEditMode ? (
                            <input
                              type="number"
                              min="0"
                              max="100000"
                              aria-label={`Stock de ${prod.nombre}`}
                              value={draftRow.stock}
                              onChange={(e) => handleQuickEditField(prod, 'stock', e.target.value)}
                              placeholder="Sin límite"
                              style={{ width: '86px', padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.85rem' }}
                            />
                          ) : typeof prod.stock !== 'number' ? (
                            <span style={{ backgroundColor: '#f3f4f6', color: '#6b7280', padding: '0.25rem 0.6rem', borderRadius: '999px', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                              Sin límite
                            </span>
                          ) : (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                              <button
                                type="button"
                                onClick={() => handleQuickStockChange(prod, -1)}
                                disabled={prod.stock <= 0}
                                aria-label={`Disminuir stock de ${prod.nombre}`}
                                style={{ width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #d1d5db', background: 'white', cursor: prod.stock <= 0 ? 'not-allowed' : 'pointer', opacity: prod.stock <= 0 ? 0.4 : 1, fontWeight: 'bold' }}
                              >
                                -
                              </button>
                              <span
                                style={{
                                  padding: '0.25rem 0.55rem',
                                  borderRadius: '999px',
                                  fontSize: '0.8rem',
                                  fontWeight: 'bold',
                                  minWidth: '58px',
                                  textAlign: 'center',
                                  backgroundColor: prod.stock === 0 ? '#fee2e2' : prod.stock <= 5 ? '#fef3c7' : '#dcfce7',
                                  color: prod.stock === 0 ? '#dc2626' : prod.stock <= 5 ? '#d97706' : '#15803d',
                                }}
                              >
                                {prod.stock === 0 ? 'Agotado' : `${prod.stock} uds`}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleQuickStockChange(prod, 1)}
                                aria-label={`Aumentar stock de ${prod.nombre}`}
                                style={{ width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #d1d5db', background: 'white', cursor: 'pointer', fontWeight: 'bold' }}
                              >
                                +
                              </button>
                            </div>
                          )}
                        </td>
                        <td>
                          {quickEditMode ? (
                            <input
                              type="text"
                              maxLength={100}
                              aria-label={`Promoción de ${prod.nombre}`}
                              value={draftRow.promocion}
                              onChange={(e) => handleQuickEditField(prod, 'promocion', e.target.value)}
                              placeholder="Ej: 15% OFF"
                              style={{ width: '112px', padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.82rem' }}
                            />
                          ) : prod.promocion || prod.discount ? (
                            <span className="badge-promo">{prod.promocion || prod.discount}</span>
                          ) : (
                            <span className="text-muted">-</span>
                          )}
                        </td>
                        <td className="text-right actions-cell">
                          <button
                            type="button"
                            onClick={() => quickEditMode
                              ? handleQuickEditField(prod, 'publicado', !draftRow.publicado)
                              : handleTogglePublicado(prod)}
                            title={isDraftState ? 'Publicar en la tienda' : 'Ocultar como borrador'}
                            style={{
                              padding: '0.3rem 0.6rem',
                              borderRadius: '6px',
                              border: isDraftState ? '1px solid #16a34a' : '1px solid #d1d5db',
                              backgroundColor: isDraftState ? '#dcfce7' : '#f9fafb',
                              color: isDraftState ? '#15803d' : '#4b5563',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              marginRight: '0.35rem',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {isDraftState ? 'Publicar' : 'Ocultar'}
                          </button>
                          <button
                            type="button"
                            className="btn-icon"
                            onClick={() => handleDownloadSocialCard(prod)}
                            title="Descargar Post / Historia para Instagram y WhatsApp"
                            style={{ color: '#9a6234' }}
                          >
                            📸
                          </button>
                          <button className="btn-icon edit" onClick={() => handleOpenModal(prod)} title="Editar">
                            <EditIcon />
                          </button>
                          <button className="btn-icon delete" onClick={() => handleDelete(prod)} title="Eliminar">
                            <TrashIcon />
                          </button>
                        </td>
                      </tr>
                      );
                    })}
                    {filteredProducts.length === 0 && (
                      <tr>
                        <td colSpan="7" className="text-center empty-state">
                          No se encontraron productos con los filtros aplicados.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {activeTab === 'pedidos' && (
          <>
            <div className="main-header">
              <h1>Gestión de Pedidos ({filteredPedidos.length})</h1>
              <button type="button" className="btn-secondary" onClick={handleExportOrdersCsv} disabled={filteredPedidos.length === 0}>
                Exportar CSV
              </button>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Buscar por #ID, cliente, correo o teléfono..."
                style={{ flex: '1 1 260px', padding: '0.6rem 0.9rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.9rem' }}
              />
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                style={{ padding: '0.6rem 0.9rem', borderRadius: '8px', border: '1px solid #d1d5db', backgroundColor: 'white', fontSize: '0.9rem' }}
              >
                <option value="Todos">Todos los estados</option>
                <option value="Pendiente">Pendiente</option>
                <option value="Procesando">Procesando</option>
                <option value="Enviado">Enviado</option>
                <option value="Entregado">Entregado</option>
                <option value="Cancelado">Cancelado</option>
              </select>
            </div>
            
            <div className="table-card">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ID Pedido</th>
                    <th>Cliente</th>
                    <th>Fecha</th>
                    <th>Total</th>
                    <th>Estado</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPedidos.map(pedido => (
                    <tr key={pedido.id}>
                      <td>
                        <div className="prod-name">#{pedido.id.slice(0,6)}</div>
                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '2px' }}>
                          {isSafeHttpUrl(pedido.comprobanteUrl) && (
                            <span style={{ display: 'inline-block', fontSize: '0.7rem', backgroundColor: '#ecfdf5', color: '#047857', padding: '1px 6px', borderRadius: '99px', fontWeight: 600 }}>
                              🧾 Comprobante
                            </span>
                          )}
                          {internalOrderNotes[pedido.id]?.texto && (
                            <span style={{ display: 'inline-block', fontSize: '0.7rem', backgroundColor: '#f3e8ff', color: '#6b21a8', padding: '1px 6px', borderRadius: '99px', fontWeight: 600 }}>
                              🔒 Nota
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="prod-name">{pedido.clienteNombre || 'Cliente anónimo'}</div>
                        <div className="prod-desc">{pedido.clienteEmail || ''}</div>
                      </td>
                      <td>{toDateSafe(pedido.fecha)?.toLocaleDateString('es-CO') || '-'}</td>
                      <td><div className="prod-price">${Number(pedido.total || 0).toLocaleString('es-CO')}</div></td>
                      <td>
                        <span 
                          className={`status-badge status-${(pedido.estado || 'Pendiente').toLowerCase()}`}
                          style={{ padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 'bold' }}
                        >
                          {pedido.estado || 'Pendiente'}
                        </span>
                      </td>
                      <td className="text-right actions-cell">
                        <button className="btn-icon edit" title="Ver detalles" onClick={() => handleOpenOrderModal(pedido)}>
                          <EyeIcon />
                        </button>
                        <button className="btn-icon" title="Descargar recibo PDF" onClick={() => generateInvoicePDF(pedido)} style={{ color: '#10b981', marginLeft: '5px' }}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                        </button>
                        <button className="btn-icon" title="Imprimir etiqueta de envío" onClick={() => generateShippingLabelPDF(pedido)} style={{ color: '#9a6234', marginLeft: '5px' }}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredPedidos.length === 0 && (
                    <tr>
                      <td colSpan="6" className="text-center empty-state">
                        No hay pedidos que coincidan con el filtro.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === 'clientes' && (
          <>
            <div className="main-header">
              <div>
                <h1>Directorio de Clientes</h1>
                <div style={{ color: '#6b7280', fontSize: '0.9rem' }}>
                  Mostrando {filteredClients.length} de {dashboardStats.clientesData.length} clientes únicos
                </div>
              </div>
              <button type="button" className="btn-secondary" onClick={handleExportClientsCsv} disabled={filteredClients.length === 0}>
                Exportar CSV
              </button>
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <input
                type="text"
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
                placeholder="Buscar cliente por nombre, teléfono, correo o dirección..."
                style={{ width: '100%', maxWidth: '420px', padding: '0.6rem 0.9rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.9rem' }}
              />
            </div>

            <div className="table-card">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Contacto</th>
                    <th>Dirección</th>
                    <th>Total Comprado</th>
                    <th>Pedidos</th>
                    <th>Último Pedido</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredClients.map((cliente, idx) => {
                    const waClientLink = getCustomerWhatsAppLink(
                      cliente.telefono,
                      `¡Hola ${cliente.nombre}! 🕯️ Te escribimos de Velitas Vanesa. Gracias por confiar en nuestras velas artesanales.`
                    );
                    return (
                    <tr key={cliente.id || idx} onClick={() => setSelectedClient(cliente)} style={{ cursor: 'pointer' }}>
                      <td>
                        <div className="prod-name">{cliente.nombre}</div>
                      </td>
                      <td>
                        <div className="prod-name">{cliente.telefono}</div>
                        <div className="prod-desc">{cliente.email}</div>
                      </td>
                      <td>
                        <div className="prod-desc" style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {cliente.direccion}
                        </div>
                      </td>
                      <td>
                        <div className="prod-price" style={{ color: '#16a34a' }}>${cliente.totalComprado.toLocaleString('es-CO')}</div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ backgroundColor: '#f3f4f6', padding: '0.25rem 0.5rem', borderRadius: '9999px', fontSize: '0.85rem', fontWeight: 'bold' }}>
                          {cliente.numeroPedidos}
                        </span>
                      </td>
                      <td>
                        {toDateSafe(cliente.ultimoPedido)?.toLocaleDateString('es-CO') || '-'}
                      </td>
                      <td className="text-right actions-cell" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setSelectedClient(cliente)}
                          className="btn-secondary"
                          style={{ fontSize: '0.76rem', padding: '0.3rem 0.6rem', marginRight: '0.35rem' }}
                        >
                          Ver ficha
                        </button>
                        {waClientLink && (
                          <a
                            href={waClientLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ fontSize: '0.76rem', fontWeight: 600, padding: '0.3rem 0.6rem', borderRadius: '6px', backgroundColor: '#dcfce7', color: '#166534', textDecoration: 'none' }}
                          >
                            WhatsApp
                          </a>
                        )}
                      </td>
                    </tr>
                    );
                  })}
                  {filteredClients.length === 0 && (
                    <tr>
                      <td colSpan="7" className="text-center empty-state">
                        No se encontraron clientes con ese criterio.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === 'club' && <SubscribersAdmin />}
        {activeTab === 'cupones' && <CouponsAdmin />}
        {activeTab === 'banners' && <BannersAdmin />}
        {activeTab === 'resenas' && <ReviewsAdmin productos={productos} />}
        {activeTab === 'cotizaciones' && <CotizacionesAdmin />}
        {activeTab === 'settings' && <SettingsAdmin initialCard={settingsInitialCard} />}
      </main>

      {/* Modal para Crear/Editar */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-content" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingId ? 'Editar Vela' : 'Nueva Vela'}</h2>
              <button type="button" className="btn-close" aria-label="Cerrar modal de producto" onClick={handleCloseModal}>
                <CloseIcon />
              </button>
            </div>
            
            <form onSubmit={handleSave} className="modal-form">
              {/* Carga de Imagen */}
              <div className="form-group image-upload-group">
                <label>Imagen del Producto</label>
                <div className="image-upload-area">
                  {(imagePreviewUrl || formData.image) ? (
                    <div className="image-preview">
                      <img 
                        src={imagePreviewUrl || formData.image} 
                        alt="Preview" 
                      />
                      <button type="button" className="btn-change-img" onClick={() => document.getElementById('fileUpload').click()}>
                        Cambiar Imagen
                      </button>
                    </div>
                  ) : (
                    <div className="upload-placeholder" onClick={() => document.getElementById('fileUpload').click()}>
                      <UploadIcon />
                      <span>Haz clic para subir una imagen</span>
                    </div>
                  )}
                  <input 
                    type="file" 
                    id="fileUpload" 
                    accept="image/*" 
                    style={{ display: 'none' }} 
                    onChange={handleFileChange}
                  />
                </div>
              </div>

              {/* Galería adicional */}
              <div className="form-group">
                <label>Fotos adicionales de galería (opcional, máx. 5)</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  {(formData.imagenes || []).map((url, idx) => (
                    <div key={`existing-${idx}`} style={{ position: 'relative', width: '64px', height: '64px', borderRadius: '8px', overflow: 'hidden', border: '1px solid #e5e7eb' }}>
                      <img src={url} alt={`Galería ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button
                        type="button"
                        onClick={() => handleRemoveExistingGalleryImage(idx)}
                        style={{ position: 'absolute', top: '2px', right: '2px', width: '20px', height: '20px', borderRadius: '50%', border: 'none', backgroundColor: 'rgba(0,0,0,0.65)', color: 'white', cursor: 'pointer', fontSize: '0.75rem', lineHeight: 1 }}
                        title="Quitar foto"
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                  {galleryPreviewUrls.map((url, idx) => (
                    <div key={`new-${idx}`} style={{ position: 'relative', width: '64px', height: '64px', borderRadius: '8px', overflow: 'hidden', border: '2px solid #f97316' }}>
                      <img src={url} alt={`Nueva ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button
                        type="button"
                        onClick={() => handleRemoveNewGalleryFile(idx)}
                        style={{ position: 'absolute', top: '2px', right: '2px', width: '20px', height: '20px', borderRadius: '50%', border: 'none', backgroundColor: 'rgba(0,0,0,0.65)', color: 'white', cursor: 'pointer', fontSize: '0.75rem', lineHeight: 1 }}
                        title="Quitar foto"
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
                {((formData.imagenes?.length || 0) + galleryFiles.length) < 5 && (
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleGalleryFilesChange}
                    style={{ width: '100%', padding: '0.45rem', borderRadius: '8px', border: '1px dashed #d1d5db', fontSize: '0.85rem', backgroundColor: '#f9fafb' }}
                  />
                )}
              </div>

              <div className="form-group">
                <label>Nombre de la Vela</label>
                <input 
                  type="text" 
                  name="nombre" 
                  value={formData.nombre} 
                  onChange={handleInputChange} 
                  required 
                  placeholder="Ej. Vela Lavanda Relajante"
                />
              </div>

              <div className="form-group">
                <label>Descripción corta</label>
                <textarea 
                  name="descripcion" 
                  value={formData.descripcion} 
                  onChange={handleInputChange} 
                  rows="3"
                  placeholder="Describe los aromas, beneficios, etc."
                />
              </div>

              <div className="form-group">
                <label>Categoría</label>
                <input 
                  type="text" 
                  name="categoria" 
                  value={formData.categoria} 
                  onChange={handleInputChange} 
                  placeholder="Ej. Dulces, Relajantes, Decorativas"
                  list="categorias-list"
                />
                <datalist id="categorias-list">
                  <option value="Dulces" />
                  <option value="Relajantes" />
                  <option value="Especiadas" />
                  <option value="Florales" />
                  <option value="Decorativas" />
                </datalist>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Aromas disponibles (opcional)</label>
                  <input
                    type="text"
                    name="aromasText"
                    value={formData.aromasText}
                    onChange={handleInputChange}
                    placeholder="Ej. Vainilla, Lavanda, Canela"
                  />
                </div>
                <div className="form-group">
                  <label>Tamaños / Presentaciones (opcional)</label>
                  <input
                    type="text"
                    name="tamanosText"
                    value={formData.tamanosText}
                    onChange={handleInputChange}
                    placeholder="Ej. 150g, 250g, 400g"
                  />
                </div>
              </div>

              {(() => {
                const sizesList = Array.from(new Set(
                  String(formData.tamanosText || '').split(',').map(s => s.trim()).filter(Boolean)
                )).slice(0, 10);
                if (sizesList.length === 0) return null;
                return (
                  <div className="form-group" style={{ backgroundColor: '#faf8f6', padding: '0.85rem', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                      Precio por tamaño (opcional — si queda vacío usa el Precio de Venta base)
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.55rem' }}>
                      {sizesList.map((size) => (
                        <div key={size} style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#51443b' }}>{size}</span>
                          <input
                            type="number"
                            min="0"
                            placeholder={formData.precio ? `$${formData.precio} (base)` : 'Precio COP'}
                            value={formData.preciosPorTamano?.[size] ?? ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setFormData(prev => ({
                                ...prev,
                                preciosPorTamano: { ...(prev.preciosPorTamano || {}), [size]: val }
                              }));
                            }}
                            style={{ padding: '0.45rem 0.65rem', fontSize: '0.88rem' }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div className="form-row">
                <div className="form-group">
                  <label>Precio de Venta</label>
                  <input 
                    type="number" 
                    name="precio" 
                    value={formData.precio} 
                    onChange={handleInputChange} 
                    required 
                    placeholder="Ej. 35000"
                  />
                </div>
                <div className="form-group">
                  <label>Precio Anterior / Tachado (opcional)</label>
                  <input 
                    type="number" 
                    name="precioAnterior" 
                    value={formData.precioAnterior} 
                    onChange={handleInputChange} 
                    min="0"
                    placeholder="Ej. 45000 (si está en oferta)"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Promoción / Etiqueta (opcional)</label>
                <input 
                  type="text" 
                  name="promocion" 
                  value={formData.promocion} 
                  onChange={handleInputChange} 
                  placeholder="Ej. -20% o Nuevo (se calcula % auto si pones Precio Anterior)"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Tipo de Entrega</label>
                  <select 
                    name="tipoEntrega" 
                    value={formData.tipoEntrega} 
                    onChange={handleInputChange} 
                    style={{ width: '100%', padding: '0.75rem', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '1rem' }}
                  >
                    <option value="inmediata">Entrega Inmediata (En Stock)</option>
                    <option value="bajo_pedido">Bajo Pedido (Para Eventos)</option>
                  </select>
                </div>
                {formData.tipoEntrega === 'bajo_pedido' ? (
                  <div className="form-group">
                    <label>Días de fabricación (hábiles)</label>
                    <input 
                      type="number" 
                      name="diasFabricacion" 
                      value={formData.diasFabricacion} 
                      onChange={handleInputChange} 
                      min="1"
                    />
                  </div>
                ) : (
                  <div className="form-group">
                    <label>Stock disponible (opcional)</label>
                    <input 
                      type="number" 
                      name="stock" 
                      value={formData.stock} 
                      onChange={handleInputChange} 
                      min="0"
                      max="100000"
                      placeholder="Vacío = sin límite"
                    />
                  </div>
                )}
              </div>

              <div className="form-group" style={{ backgroundColor: formData.publicado === false ? '#fffbeb' : '#f0fdf4', border: `1px solid ${formData.publicado === false ? '#fcd34d' : '#bbf7d0'}`, borderRadius: '10px', padding: '0.75rem 1rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', margin: 0, cursor: 'pointer', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={formData.publicado !== false}
                    onChange={(e) => setFormData(prev => ({ ...prev, publicado: e.target.checked }))}
                    style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                  />
                  <span>Visible en la tienda pública</span>
                </label>
                <p style={{ margin: '0.35rem 0 0 1.65rem', fontSize: '0.8rem', color: '#4b5563' }}>
                  {formData.publicado === false
                    ? 'Actualmente es un borrador oculto. Sube su foto y marca esta casilla cuando esté lista para venderse.'
                    : 'El producto es visible para todos los clientes en la tienda.'}
                </p>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={handleCloseModal}>Cancelar</button>
                <button type="submit" className="btn-primary" disabled={isSaving}>
                  {isSaving ? 'Guardando...' : 'Guardar Vela'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal para Detalles del Pedido */}
      {isOrderModalOpen && selectedOrder && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Detalles del pedido ${selectedOrder.id.slice(0, 6)}`}
          onClick={handleCloseOrderModal}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Detalles del Pedido #{selectedOrder.id.slice(0,6)}</h2>
              <button type="button" className="btn-close" onClick={handleCloseOrderModal} aria-label="Cerrar detalles del pedido">
                <CloseIcon />
              </button>
            </div>

            <div style={{ overflowY: 'auto', flex: 1 }}>
              <div className="order-details-body" style={{ padding: '1.25rem 1.5rem' }}>
                <div style={{ marginBottom: '1.5rem' }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', fontWeight: 'bold' }}>Información del Cliente</h3>
                  <p style={{ margin: '0.25rem 0', wordBreak: 'break-word' }}><strong>Nombre:</strong> {selectedOrder.clienteNombre || 'N/A'}</p>
                  <p style={{ margin: '0.25rem 0', wordBreak: 'break-word' }}><strong>Email:</strong> {selectedOrder.clienteEmail || 'N/A'}</p>
                  <p style={{ margin: '0.25rem 0' }}><strong>Teléfono:</strong> {selectedOrder.clienteTelefono || 'N/A'}</p>
                  <p style={{ margin: '0.25rem 0', wordBreak: 'break-word' }}>
                    <strong>Dirección:</strong> {selectedOrder.clienteDireccion || 'N/A'}
                    <span style={{ 
                      marginLeft: '8px',
                      marginTop: '4px',
                      display: 'inline-block',
                      padding: '3px 8px', 
                      borderRadius: '4px', 
                      fontSize: '0.75rem', 
                      fontWeight: 'bold', 
                      background: isLocalBogotaOrder(selectedOrder) ? '#dcfce7' : '#e0e7ff', 
                      color: isLocalBogotaOrder(selectedOrder) ? '#166534' : '#3730a3' 
                    }}>
                      {isLocalBogotaOrder(selectedOrder) ? 'Local (Bogotá)' : 'Envío Nacional'}
                    </span>
                  </p>
                </div>
                <div style={{ marginBottom: '1.5rem' }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', fontWeight: 'bold' }}>Detalles de la Compra</h3>
                  <p style={{ margin: '0.25rem 0' }}><strong>Fecha:</strong> {toDateSafe(selectedOrder.fecha)?.toLocaleString('es-CO') || 'N/A'}</p>
                  <p style={{ margin: '0.25rem 0', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <strong>Estado en ERP:</strong> 
                    <span className={`status-badge status-${(selectedOrder.estado || 'Pendiente').toLowerCase()}`} style={{ padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                      {selectedOrder.estado || 'Pendiente'}
                    </span>
                    {selectedOrder.estado === 'Cancelado' && !selectedOrder.stockRestored && selectedOrder.origen !== 'crm' && selectedOrder.origen !== 'cotizacion' && (
                      <button
                        type="button"
                        onClick={() => handleManualRestockCancelledOrder(selectedOrder)}
                        style={{ padding: '0.28rem 0.65rem', borderRadius: '6px', border: '1px solid #f59e0b', background: '#fffbeb', color: '#92400e', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        ↩ Devolver stock a tienda
                      </button>
                    )}
                  </p>
                  {selectedOrder.metodoPago && (
                    <p style={{ margin: '0.25rem 0' }}><strong>Método de pago:</strong> {selectedOrder.metodoPago}</p>
                  )}
                  {(selectedOrder.notaPedido || selectedOrder.notas) && (
                    <div style={{ margin: '0.6rem 0', padding: '0.75rem', backgroundColor: '#fff7ed', borderLeft: '4px solid #f97316', borderRadius: '6px', fontSize: '0.9rem', color: '#9a3412', wordBreak: 'break-word' }}>
                      <strong>🎁 Nota / Dedicatoria:</strong> {selectedOrder.notaPedido || selectedOrder.notas}
                    </div>
                  )}
                  {isSafeHttpUrl(selectedOrder.comprobanteUrl) && (
                    <div style={{ margin: '0.75rem 0', padding: '0.75rem', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '8px' }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#047857', marginBottom: '0.5rem' }}>
                        🧾 Comprobante de Pago Adjunto
                      </div>
                      <a href={selectedOrder.comprobanteUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block' }}>
                        <img
                          src={selectedOrder.comprobanteUrl}
                          alt="Comprobante de pago"
                          style={{ maxWidth: '180px', maxHeight: '180px', borderRadius: '6px', border: '1px solid #d1d5db', objectFit: 'cover', display: 'block' }}
                        />
                      </a>
                    </div>
                  )}
                  <p style={{ margin: '0.25rem 0' }}><strong>Total:</strong> ${Number(selectedOrder.total || 0).toLocaleString('es-CO')}</p>
                </div>
                <div>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', fontWeight: 'bold' }}>Artículos</h3>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                    {(Array.isArray(selectedOrder.items) ? selectedOrder.items : []).filter(item => item && typeof item === 'object').map((item, idx) => (
                      <li key={idx} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', padding: '0.5rem 0', borderBottom: '1px solid #eee' }}>
                        <div style={{ minWidth: 0, wordBreak: 'break-word' }}>
                          <strong>{item.nombre || 'Producto'}</strong> (x{item.cantidad || item.quantity || 1})
                        </div>
                        <div style={{ fontWeight: '500', whiteSpace: 'nowrap' }}>${Math.round(Number(item.precio || 0) * (item.cantidad || item.quantity || 1)).toLocaleString('es-CO')}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              {/* Campos adicionales de Envío */}
              {!isLocalBogotaOrder(selectedOrder) && (
                <div style={{ padding: '0 1.5rem 1.5rem 1.5rem' }}>
                  <div style={{ background: '#f9f9f9', padding: '1rem', borderRadius: '8px', borderLeft: '4px solid #3730a3' }}>
                    <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem', fontWeight: 'bold', color: '#3730a3' }}>Datos de Envío Nacional</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div className="form-row" style={{ gap: '10px' }}>
                        <input 
                          type="text" 
                          placeholder="Transportadora (ej. Interrapidisimo)" 
                          value={selectedOrder.transportadora || ''}
                          onChange={(e) => setSelectedOrder({...selectedOrder, transportadora: e.target.value})}
                          style={{ width: '100%', padding: '0.55rem 0.7rem', borderRadius: '6px', border: '1px solid #ccc', fontSize: '0.9rem' }}
                        />
                        <input 
                          type="text" 
                          placeholder="Número de Guía" 
                          value={selectedOrder.guiaEnvio ?? selectedOrder.guia ?? ''}
                          onChange={(e) => setSelectedOrder({...selectedOrder, guiaEnvio: e.target.value, guia: ''})}
                          style={{ width: '100%', padding: '0.55rem 0.7rem', borderRadius: '6px', border: '1px solid #ccc', fontSize: '0.9rem' }}
                        />
                      </div>
                      <input 
                        type="url" 
                        placeholder="Link de rastreo (ej. https://rastreo.interrapidisimo.com...)" 
                        value={selectedOrder.linkRastreo || ''}
                        onChange={(e) => setSelectedOrder({...selectedOrder, linkRastreo: e.target.value})}
                        style={{ width: '100%', padding: '0.55rem 0.7rem', borderRadius: '6px', border: '1px solid #ccc', fontSize: '0.9rem', boxSizing: 'border-box' }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <p style={{ fontSize: '0.78rem', color: '#6b7280', margin: 0 }}>Guarda los datos aquí o antes de pasar el pedido a "Enviado".</p>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={savingShippingInfo}
                          onClick={handleSaveShippingInfo}
                          style={{ fontSize: '0.82rem', padding: '0.45rem 0.85rem' }}
                        >
                          {savingShippingInfo ? 'Guardando...' : 'Guardar datos de envío'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Nota interna privada (solo Admin) */}
              <div style={{ padding: '0 1.5rem 1.25rem 1.5rem' }}>
                <div style={{ background: '#faf5ff', padding: '0.95rem 1rem', borderRadius: '8px', borderLeft: '4px solid #7c3aed' }}>
                  <h3 style={{ fontSize: '0.95rem', margin: '0 0 0.45rem', fontWeight: 'bold', color: '#5b21b6' }}>
                    🔒 Nota interna (solo visible para Admin)
                  </h3>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={internalNoteDraft}
                    onChange={(e) => setInternalNoteDraft(e.target.value)}
                    placeholder="Ej: Pagó por Nequi a las 4pm / Entregar después de las 6pm en portería..."
                    style={{ width: '100%', padding: '0.55rem 0.7rem', borderRadius: '6px', border: '1px solid #d8b4fe', fontSize: '0.88rem', fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box', backgroundColor: '#ffffff' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.45rem' }}>
                    <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                      El cliente nunca verá esta nota al rastrear su pedido.
                    </span>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={savingInternalNote}
                      onClick={handleSaveInternalNote}
                      style={{ fontSize: '0.8rem', padding: '0.4rem 0.85rem', borderColor: '#c4b5fd', color: '#5b21b6', fontWeight: 600 }}
                    >
                      {savingInternalNote ? 'Guardando...' : 'Guardar nota interna'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-actions" style={{ padding: '1rem 1.5rem', borderTop: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <label style={{ fontWeight: 'bold', fontSize: '0.9rem', color: '#4b5563', whiteSpace: 'nowrap' }}>Cambiar estado:</label>
                <CustomStatusDropdown 
                  value={selectedOrder.estado || 'Pendiente'}
                  options={['Pendiente', 'Procesando', 'Enviado', 'Entregado', 'Cancelado']}
                  onChange={(val) => handleStatusChange(selectedOrder.id, val)}
                  direction="up"
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => generateShippingLabelPDF(selectedOrder)}
                  className="btn-secondary"
                  style={{ backgroundColor: '#fffaf5', color: '#7c4a21', borderColor: '#d6bfa9', fontWeight: 600, fontSize: '0.85rem' }}
                >
                  🖨️ Etiqueta de envío
                </button>
                {isValidRecipientEmail(selectedOrder.clienteEmail) && (
                  <button
                    type="button"
                    disabled={sendingOrderEmail}
                    onClick={() => handleSendManualOrderEmail(selectedOrder)}
                    className="btn-secondary"
                    style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', borderColor: '#bfdbfe', fontWeight: 600, fontSize: '0.85rem' }}
                  >
                    {sendingOrderEmail ? 'Enviando correo...' : '📧 Notificar por Correo'}
                  </button>
                )}
                {(() => {
                  const guia = selectedOrder.guiaEnvio || selectedOrder.guia;
                  const msgParts = [
                    `¡Hola ${selectedOrder.clienteNombre || ''}! 🕯️ Te escribimos de Velitas Vanesa sobre tu pedido #${selectedOrder.id.slice(0, 6)}.`,
                    `Estado actual: ${selectedOrder.estado || 'Pendiente'}.`,
                    selectedOrder.transportadora ? `Transportadora: ${selectedOrder.transportadora}.` : '',
                    guia ? `Número de guía: ${guia}.` : '',
                    selectedOrder.linkRastreo ? `Rastreo: ${selectedOrder.linkRastreo}` : ''
                  ].filter(Boolean).join(' ');
                  const waUrl = getCustomerWhatsAppLink(selectedOrder.clienteTelefono, msgParts);
                  if (!waUrl) return null;
                  return (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary"
                      style={{ backgroundColor: '#dcfce7', color: '#166534', borderColor: '#86efac', fontWeight: 600, fontSize: '0.85rem', textDecoration: 'none' }}
                    >
                      Notificar por WhatsApp
                    </a>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ficha de Cliente */}
      {selectedClient && (
        <div className="modal-overlay" onClick={() => setSelectedClient(null)}>
          <div className="modal-content" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div className="modal-header" style={{ flexShrink: 0 }}>
              <div>
                <h2 style={{ margin: 0 }}>{selectedClient.nombre}</h2>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: '#6b7280' }}>
                  {selectedClient.telefono} · {selectedClient.email}
                </p>
              </div>
              <button type="button" className="btn-close" aria-label="Cerrar ficha de cliente" onClick={() => setSelectedClient(null)}>
                <CloseIcon />
              </button>
            </div>
            <div style={{ padding: '1.25rem 1.5rem', overflowY: 'auto', flex: 1 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.75rem', marginBottom: '1.15rem' }}>
                <div style={{ background: '#f9fafb', padding: '0.8rem', borderRadius: '10px', border: '1px solid #f3f4f6' }}>
                  <div style={{ fontSize: '0.74rem', color: '#6b7280', fontWeight: 600 }}>Total Comprado</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#16a34a' }}>${selectedClient.totalComprado.toLocaleString('es-CO')}</div>
                </div>
                <div style={{ background: '#f9fafb', padding: '0.8rem', borderRadius: '10px', border: '1px solid #f3f4f6' }}>
                  <div style={{ fontSize: '0.74rem', color: '#6b7280', fontWeight: 600 }}>Pedidos</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1f2937' }}>{selectedClient.numeroPedidos}</div>
                </div>
                <div style={{ background: '#f9fafb', padding: '0.8rem', borderRadius: '10px', border: '1px solid #f3f4f6' }}>
                  <div style={{ fontSize: '0.74rem', color: '#6b7280', fontWeight: 600 }}>Ticket Prom.</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#9a6234' }}>
                    ${Math.round(selectedClient.totalComprado / Math.max(1, selectedClient.numeroPedidos)).toLocaleString('es-CO')}
                  </div>
                </div>
              </div>

              <div style={{ fontSize: '0.86rem', color: '#374151', marginBottom: '1.15rem', padding: '0.7rem 0.9rem', background: '#fffaf5', borderRadius: '8px', border: '1px solid #ead9c7' }}>
                <strong>📍 Última dirección:</strong> {selectedClient.direccion || 'No registrada'}
              </div>

              <h3 style={{ fontSize: '0.96rem', margin: '0 0 0.65rem', color: '#1f2937' }}>
                Historial de Pedidos ({(selectedClient.pedidos || []).length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {(selectedClient.pedidos || []).map((ord) => (
                  <div key={ord.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', padding: '0.7rem 0.85rem', borderRadius: '10px', border: '1px solid #e5e7eb', background: '#ffffff', flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#1f2937' }}>
                        Pedido #{ord.id.slice(0, 6)} · <span style={{ color: '#6b7280', fontWeight: 500 }}>{toDateSafe(ord.fecha)?.toLocaleDateString('es-CO') || '-'}</span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#6b7280' }}>
                        {ord.estado || 'Pendiente'} · {ord.metodoPago || 'Pago'} · {(Array.isArray(ord.items) ? ord.items.length : 0)} ref.
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <strong style={{ fontSize: '0.9rem', color: '#1f2937' }}>${Number(ord.total || 0).toLocaleString('es-CO')}</strong>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ fontSize: '0.78rem', padding: '0.32rem 0.65rem' }}
                        onClick={() => {
                          setSelectedClient(null);
                          handleOpenOrderModal(ord);
                        }}
                      >
                        Ver pedido →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-actions" style={{ padding: '0.9rem 1.5rem', borderTop: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', flexShrink: 0 }}>
              {(() => {
                const waUrl = getCustomerWhatsAppLink(
                  selectedClient.telefono,
                  `¡Hola ${selectedClient.nombre}! 🕯️ Te saludamos desde Velitas Vanesa. Gracias por ser parte de nuestros clientes.`
                );
                return waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                    style={{ backgroundColor: '#dcfce7', color: '#166534', borderColor: '#86efac', fontWeight: 600, fontSize: '0.85rem', textDecoration: 'none' }}
                  >
                    💬 Escribir por WhatsApp
                  </a>
                ) : <span />;
              })()}
              <button type="button" className="btn-primary" onClick={() => setSelectedClient(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Admin;
