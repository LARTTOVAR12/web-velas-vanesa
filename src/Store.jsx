import { useState, useEffect, useMemo, useRef } from 'react';
import { collection, getDocs, addDoc, query, where, updateDoc, doc, getDoc, setDoc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { db, auth, googleProvider } from './firebase';
import { uploadImageToCloudinary } from './cloudinary';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { motion, AnimatePresence } from 'framer-motion';

// SVG Icons
const SearchIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
);

const UserIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
);

const CartIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
);

const ArrowRightIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
);

const GoogleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12c0-.84-.08-1.66-.23-2.45H12v4.64h5.6c-.24 1.5-1.12 2.77-2.38 3.63v3.02h3.85C21.32 18.78 22 15.68 22 12z"></path><path d="M12 22c2.81 0 5.17-.93 6.9-2.52l-3.85-3.02c-.93.63-2.12 1.01-3.05 1.01-2.35 0-4.34-1.58-5.05-3.71H3v3.13C4.73 20.35 8.08 22 12 22z"></path><path d="M6.95 13.76A5.95 5.95 0 0 1 6.55 12c0-.62.11-1.22.31-1.78V7.09H3a9.97 9.97 0 0 0-.15 9.8L6.95 13.76z"></path><path d="M12 6.47c1.53 0 2.91.53 3.99 1.56l2.99-2.99C17.17 3.32 14.81 2.37 12 2.37 8.08 2.37 4.73 4.02 3 7.09l3.95 3.13C7.66 8.05 9.65 6.47 12 6.47z"></path></svg>
)

const CloseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
);

const StarIcon = ({ filled = true, size = 16 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill={filled ? "#fbbf24" : "none"} stroke={filled ? "#fbbf24" : "#d1d5db"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
);

const MenuIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
);

const HeartIcon = ({ filled = false, size = 20 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill={filled ? "#e11d48" : "none"} stroke={filled ? "#e11d48" : "currentColor"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
);

const ShareIcon = ({ size = 18 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
);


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

const parseFiniteNumber = (val, fallback) => {
  if (val === '' || val === null || val === undefined) return fallback;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const formatCOP = (val) => {
  const num = Number(val);
  return Number.isFinite(num) ? Math.round(num).toLocaleString('es-CO') : '0';
};

const toDateSafe = (val) => {
  if (!val) return null;
  if (typeof val.toDate === 'function') return val.toDate();
  if (typeof val.seconds === 'number') return new Date(val.seconds * 1000);
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
};

const normalizeWhatsAppNumber = (raw) => {
  const digits = String(raw || '+573228575725').replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('3')) return `57${digits}`;
  return digits || '573228575725';
};

const stripVariantSuffix = (name) =>
  String(name || '').replace(/\s*\((Aroma|Tamaño):[^)]*\)\s*$/i, '').trim();

const isVerifiedAdminUser = (u) =>
  Boolean(u && u.emailVerified && (u.email === 'velitasvans@gmail.com' || u.email === 'erp-sync@velasvanesa.com'));

const PLACEHOLDER_PRODUCTS = [
  { id: 1, nombre: 'Vela Vainilla', precio: '35000', promocion: '-20%', categoria: 'Dulces', rating: 4.8, numReviews: 24, image: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=800' },
  { id: 2, nombre: 'Vela Canela', precio: '35000', categoria: 'Especiadas', rating: 4.5, numReviews: 18, image: 'https://images.unsplash.com/photo-1602928321679-560bb453f190?auto=format&fit=crop&q=80&w=800' },
  { id: 3, nombre: 'Vela Lavanda', precio: '35000', promocion: '-15%', categoria: 'Relajantes', rating: 4.9, numReviews: 45, image: 'https://images.unsplash.com/photo-1572620703889-b883011400e9?auto=format&fit=crop&q=80&w=800' }
];

const isTrackedStock = (item) =>
  Boolean(item && item.tipoEntrega !== 'bajo_pedido' && typeof item.stock === 'number');

const isOutOfStock = (item) => isTrackedStock(item) && item.stock <= 0;

const hasProductVariants = (item) =>
  Boolean(item && ((Array.isArray(item.aromas) && item.aromas.length > 0) || (Array.isArray(item.tamanos) && item.tamanos.length > 0)));

const getCartItemKey = (item) => item.cartKey || String(item.id);

const getCompareAtPrice = (item) => {
  const current = parseFloat(item?.precio) || 0;
  const previous = parseFloat(item?.precioAnterior) || 0;
  return previous > current ? previous : null;
};

const getPromoBadgeLabel = (item) => {
  if (item?.promocion || item?.discount) return item.promocion || item.discount;
  const prev = getCompareAtPrice(item);
  const curr = parseFloat(item?.precio) || 0;
  if (prev && curr > 0) {
    const pct = Math.round(((prev - curr) / prev) * 100);
    if (pct >= 1) return `-${pct}%`;
  }
  return '';
};

const getProductGallery = (product) => {
  if (!product) return [];
  const main = product.image || product.imageUrl;
  const extras = Array.isArray(product.imagenes) ? product.imagenes.filter(Boolean) : [];
  const list = [main, ...extras].filter(Boolean);
  if (list.length === 0) {
    return [`https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=600&sig=${product.id}`];
  }
  return Array.from(new Set(list));
};

function Store() {
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('velas_cart');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed.filter(item => item && typeof item === 'object' && item.id) : [];
    } catch {
      return [];
    }
  });
  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem('velas_favorites');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  });
  const [showFavorites, setShowFavorites] = useState(false);

  useEffect(() => {
    localStorage.setItem('velas_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('velas_favorites', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    if (cart.length > 0 && !sessionStorage.getItem('cart_reminder_shown')) {
      Swal.fire({
        title: '¡Tienes productos guardados!',
        text: 'Dejaste algunas velas en tu carrito. ¿Quieres continuar con tu compra?',
        icon: 'info',
        showCancelButton: true,
        confirmButtonColor: '#f97316',
        cancelButtonColor: '#6c757d',
        confirmButtonText: 'Sí, ir al carrito',
        cancelButtonText: 'Seguir comprando'
      }).then((result) => {
        if (result.isConfirmed) {
          setShowCart(true);
        }
      });
      sessionStorage.setItem('cart_reminder_shown', 'true');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [showCart, setShowCart] = useState(false);
  const [checkoutData, setCheckoutData] = useState(() => {
    const defaults = { nombre: '', telefono: '', direccion: '', ubicacion: 'bogota', metodoPago: 'Nequi', notaPedido: '' };
    try {
      const saved = JSON.parse(localStorage.getItem('velas_checkout_profile') || 'null');
      if (saved && typeof saved === 'object') {
        return {
          ...defaults,
          nombre: saved.nombre || '',
          telefono: saved.telefono || '',
          direccion: saved.direccion || '',
          ubicacion: saved.ubicacion === 'nacional' ? 'nacional' : 'bogota',
          metodoPago: ['Nequi', 'Daviplata', 'Transferencia', 'Contra Entrega'].includes(saved.metodoPago) ? saved.metodoPago : 'Nequi',
        };
      }
    } catch {
      // ignore storage parse error
    }
    return defaults;
  });
  const [recentlyViewedIds, setRecentlyViewedIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('velas_recently_viewed') || '[]');
      return Array.isArray(saved) ? saved.map(String) : [];
    } catch {
      return [];
    }
  });
  const [installPromptEvent, setInstallPromptEvent] = useState(null);
  const [isAppInstalled, setIsAppInstalled] = useState(() =>
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator?.standalone === true)
  );
  const [installBannerDismissed, setInstallBannerDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('pwa_install_dismissed') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    const handleAppInstalled = () => {
      setIsAppInstalled(true);
      setInstallPromptEvent(null);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPromptEvent) return;
    try {
      installPromptEvent.prompt();
      const { outcome } = await installPromptEvent.userChoice;
      setInstallPromptEvent(null);
      if (outcome === 'accepted') {
        setIsAppInstalled(true);
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: '¡App instalada! Encuéntranos en tu pantalla de inicio.',
          showConfirmButton: false,
          timer: 3000,
        });
      }
    } catch (error) {
      console.warn('Error al iniciar la instalación PWA:', error);
    }
  };

  const handleDismissInstallBanner = () => {
    setInstallBannerDismissed(true);
    try {
      sessionStorage.setItem('pwa_install_dismissed', 'true');
    } catch {
      // ignore storage errors
    }
  };
  const [paymentProofFile, setPaymentProofFile] = useState(null);
  const paymentProofInputRef = useRef(null);
  const uploadedProofCacheRef = useRef({ file: null, url: '' });
  const [uploadingProofOrderId, setUploadingProofOrderId] = useState(null);
  const [cancellingOrderId, setCancellingOrderId] = useState(null);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [showOrdersModal, setShowOrdersModal] = useState(false);
  const [userOrders, setUserOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [showTrackModal, setShowTrackModal] = useState(false);
  const [trackId, setTrackId] = useState('');
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedGalleryIndex, setSelectedGalleryIndex] = useState(0);
  const [selectedAroma, setSelectedAroma] = useState('');
  const [selectedTamano, setSelectedTamano] = useState('');
  const [currentHeroImage, setCurrentHeroImage] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [sortBy, setSortBy] = useState('featured'); // 'featured' | 'price_asc' | 'price_desc'
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [onlyOffers, setOnlyOffers] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  
  const [productReviews, setProductReviews] = useState([]);
  const [reviewsSummary, setReviewsSummary] = useState({});
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [submittingReview, setSubmittingReview] = useState(false);
  
  // Custom Quote State
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [quoteData, setQuoteData] = useState({ nombre: '', email: '', telefono: '', tipoEvento: 'Boda', fechaEvento: '', cantidad: '', detalles: '' });
  const [isSubmittingQuote, setIsSubmittingQuote] = useState(false);
  
  const [storeConfig, setStoreConfig] = useState({
    topBannerText: 'Envío gratis en pedidos superiores a $50.000',
    whatsappNumber: '+573228575725',
    instagramUrl: 'https://instagram.com/velitas_vans',
    contactEmail: 'velitasvans@gmail.com',
    vacationMode: false,
    shippingBogota: 7000,
    shippingFreeThreshold: 50000,
    nequiNumber: '',
    daviplataNumber: '',
    bankAccountInfo: ''
  });
  
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  
  const navigate = useNavigate();
  const { productId: routeProductId } = useParams();

  const openProductModal = (product) => {
    setSelectedProduct(product);
    if (product?.id) {
      navigate(`/producto/${product.id}`);
    }
  };

  const closeProductModal = () => {
    setSelectedProduct(null);
    if (routeProductId) {
      navigate('/', { replace: true });
    }
  };

  const handleShareProduct = async (product) => {
    const shareUrl = `${window.location.origin}/producto/${product.id}`;
    const shareText = `Mira esta vela de Velitas Vanesa: ${product.nombre} ($${parseFloat(product.precio).toLocaleString('es-CO')})`;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.nombre, text: shareText, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      Swal.fire({
        icon: 'success',
        title: 'Enlace copiado',
        text: 'Ya puedes pegarlo en WhatsApp o Instagram.',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 2200
      });
    } catch (err) {
      if (err?.name !== 'AbortError') {
        window.prompt('Copia el enlace del producto:', shareUrl);
      }
    }
  };

  useEffect(() => {
    if (!routeProductId || loading) return;
    const match = productos.find(p => String(p.id) === String(routeProductId));
    if (match) {
      setSelectedProduct(prev => (prev && String(prev.id) === String(match.id) ? match : match));
    } else if (productos.length > 0) {
      Swal.fire({
        icon: 'info',
        title: 'Producto no disponible',
        text: 'Esta vela no se encuentra disponible actualmente.',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000
      });
      navigate('/', { replace: true });
    }
  }, [routeProductId, productos, loading, navigate]);

  const selectedProductId = selectedProduct?.id ? String(selectedProduct.id) : null;

  useEffect(() => {
    setSelectedGalleryIndex(0);
    setSelectedAroma(Array.isArray(selectedProduct?.aromas) && selectedProduct.aromas.length > 0 ? selectedProduct.aromas[0] : '');
    setSelectedTamano(Array.isArray(selectedProduct?.tamanos) && selectedProduct.tamanos.length > 0 ? selectedProduct.tamanos[0] : '');
    document.title = selectedProduct?.nombre
      ? `${selectedProduct.nombre} | Velitas Vanesa`
      : 'Velitas Vanesa — Velas Aromáticas Artesanales';

    if (selectedProductId) {
      setRecentlyViewedIds(prev => {
        const next = [selectedProductId, ...prev.filter(id => id !== selectedProductId)].slice(0, 6);
        try {
          localStorage.setItem('velas_recently_viewed', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProductId]);

  const [heroImages, setHeroImages] = useState([
    "https://images.unsplash.com/photo-1605814515220-41cb76bb1cb8?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1602874801007-bd458cb6c975?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1572975945377-f273012920c7?auto=format&fit=crop&q=80&w=1200"
  ]);

  const productsById = useMemo(() => {
    const map = new Map();
    for (const p of productos) {
      map.set(String(p.id), p);
    }
    return map;
  }, [productos]);

  const cartSubtotal = useMemo(() => {
    return Math.round(cart.reduce((sum, item) => {
      const live = productsById.get(String(item.id));
      const unitPrice = parseFiniteNumber(live?.precio, parseFiniteNumber(item.precio, 0));
      return sum + Math.max(0, unitPrice) * (Number(item.quantity) || 0);
    }, 0));
  }, [cart, productsById]);

  const cartShipping = useMemo(() => {
    if (checkoutData.ubicacion === 'nacional') return 0;

    const freeThreshold = parseFiniteNumber(storeConfig.shippingFreeThreshold, 50000);
    if (freeThreshold > 0 && cartSubtotal >= freeThreshold) return 0;

    const baseShipping = parseFiniteNumber(storeConfig.shippingBogota, 7000);
    return Math.max(0, Math.round(baseShipping));
  }, [cartSubtotal, checkoutData.ubicacion, storeConfig]);

  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;
    const minPurchase = parseFiniteNumber(appliedCoupon.minPurchase, 0);
    if (minPurchase > 0 && cartSubtotal < minPurchase) {
      return 0;
    }
    const rawValue = parseFiniteNumber(appliedCoupon.value, 0);
    if (rawValue <= 0) return 0;
    let discount = 0;
    if (appliedCoupon.type === 'percentage') {
      discount = Math.round(cartSubtotal * (Math.min(100, rawValue) / 100));
    } else {
      discount = Math.round(rawValue);
    }
    return Math.max(0, Math.min(discount, cartSubtotal));
  }, [cartSubtotal, appliedCoupon]);

  const cartTotal = Math.max(0, Math.round(cartSubtotal + cartShipping - discountAmount));
  const whatsappClean = normalizeWhatsAppNumber(storeConfig.whatsappNumber);

  useEffect(() => {
    if (heroImages.length === 0) return;
    const interval = setInterval(() => {
      setCurrentHeroImage((prev) => (prev + 1) % heroImages.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [heroImages.length]);

  useEffect(() => {
    // Escuchar cambios de autenticación
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    const unsubscribeProductos = onSnapshot(collection(db, "productos"), (prodSnapshot) => {
      const productosData = prodSnapshot.docs
        .map(docSnap => ({
          id: docSnap.id,
          ...docSnap.data()
        }))
        .filter(p => p.publicado !== false);
      setProductos(productosData);
      setLoading(false);
    }, (error) => {
      console.error("Error obteniendo productos:", error);
      setLoading(false);
    });

    const fetchReviewsSummary = async () => {
      try {
        const reviewsSnapshot = await getDocs(collection(db, "resenas"));
        const summary = {};
        reviewsSnapshot.docs.forEach(reviewDoc => {
          const data = reviewDoc.data();
          const pid = data.productId ? String(data.productId) : null;
          const ratingVal = Number(data.rating);
          if (!pid || Number.isNaN(ratingVal)) return;
          if (!summary[pid]) {
            summary[pid] = { sum: 0, count: 0, average: 0 };
          }
          summary[pid].sum += ratingVal;
          summary[pid].count += 1;
          summary[pid].average = Number((summary[pid].sum / summary[pid].count).toFixed(1));
        });
        setReviewsSummary(summary);
      } catch (err) {
        console.error("Error obteniendo resumen de reseñas:", err);
      }
    };

    fetchReviewsSummary();

    // Fetch dynamic banners
    const unsubscribeBanners = onSnapshot(collection(db, "banners"), (snapshot) => {
      const bannersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      // Sort by order or just use them
      bannersData.sort((a, b) => (a.order || 0) - (b.order || 0));
      
      if (bannersData.length > 0) {
        const urls = bannersData.map(b => b.url).filter(Boolean);
        if (urls.length > 0) {
          setHeroImages(urls);
          setCurrentHeroImage(prev => (prev >= urls.length ? 0 : prev));
        }
      }
    }, (error) => {
      console.error("Error fetching banners:", error);
    });

    // Fetch store config
    const unsubscribeConfig = onSnapshot(doc(db, "storeConfig", "general"), (docSnap) => {
      if (docSnap.exists()) {
        setStoreConfig(prev => ({ ...prev, ...docSnap.data() }));
      }
    }, (error) => {
      console.error("Error fetching storeConfig:", error);
    });

    return () => {
      unsubscribe();
      unsubscribeProductos();
      unsubscribeBanners();
      unsubscribeConfig();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (selectedProductId) {
      const fetchReviews = async () => {
        try {
          const q = query(collection(db, "resenas"), where("productId", "==", selectedProductId));
          const querySnapshot = await getDocs(q);
          const reviews = querySnapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
          reviews.sort((a, b) => {
            const timeA = toDateSafe(a.fecha)?.getTime() || 0;
            const timeB = toDateSafe(b.fecha)?.getTime() || 0;
            return timeB - timeA;
          });
          if (!cancelled) {
            setProductReviews(reviews);
          }
        } catch (error) {
          console.error("Error fetching reviews", error);
        }
      };
      fetchReviews();
    } else {
      setProductReviews([]);
      setReviewText('');
      setReviewRating(5);
    }
    return () => { cancelled = true; };
  }, [selectedProductId]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      Swal.fire('Inicia sesión', 'Debes iniciar sesión para dejar una reseña.', 'warning');
      setShowLoginModal(true);
      return;
    }
    if (!selectedProduct?.id) return;
    const trimmedReview = reviewText.trim().slice(0, 1000);
    if (!trimmedReview) return;

    setSubmittingReview(true);
    try {
      const safeRating = Math.min(5, Math.max(1, Math.round(Number(reviewRating) || 5)));
      const safePhoto = (user.photoURL && /^https:\/\/lh3\.googleusercontent\.com\/[^\s"<>]+$/.test(user.photoURL))
        ? user.photoURL
        : null;
      const firestoreReview = {
        productId: String(selectedProduct.id),
        userId: user.uid,
        userName: String(user.displayName || 'Usuario').slice(0, 100),
        userPhoto: safePhoto,
        rating: safeRating,
        text: trimmedReview,
        fecha: serverTimestamp()
      };
      const docRef = await addDoc(collection(db, "resenas"), firestoreReview);
      setProductReviews(prev => [{ id: docRef.id, ...firestoreReview, fecha: new Date() }, ...prev]);
      setReviewsSummary(prev => {
        const pid = String(selectedProduct.id);
        const existing = prev[pid] || { sum: 0, count: 0, average: 0 };
        const nextSum = existing.sum + safeRating;
        const nextCount = existing.count + 1;
        return {
          ...prev,
          [pid]: { sum: nextSum, count: nextCount, average: Number((nextSum / nextCount).toFixed(1)) }
        };
      });
      setReviewText('');
      setReviewRating(5);
      Swal.fire('¡Gracias!', 'Tu reseña ha sido publicada.', 'success');
    } catch (error) {
      console.error("Error adding review", error);
      Swal.fire('Error', 'No pudimos publicar tu reseña.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleLoginClick = () => {
    if (user) {
      setShowUserMenu(!showUserMenu);
    } else {
      setShowLoginModal(true);
    }
  };

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      setShowLoginModal(false);
    } catch (error) {
      console.error("Error iniciando sesión:", error);
      Swal.fire('Error', 'Hubo un error al iniciar sesión', 'error');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setShowUserMenu(false);
      setUserOrders([]);
      setFavorites([]);
      setCheckoutData({ nombre: '', telefono: '', direccion: '', ubicacion: 'bogota', metodoPago: 'Nequi', notaPedido: '' });
      setPaymentProofFile(null);
      uploadedProofCacheRef.current = { file: null, url: '' };
      if (paymentProofInputRef.current) paymentProofInputRef.current.value = '';
      try {
        localStorage.removeItem('velas_checkout_profile');
        localStorage.removeItem('velas_favorites');
        localStorage.removeItem('velas_favorites_uid');
      } catch {
        // ignore storage errors
      }
    } catch (error) {
      console.error("Error cerrando sesión:", error);
    }
  };

  // Sincronizar favoritos con Firestore al iniciar sesión
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const syncFavorites = async () => {
      try {
        const userRef = doc(db, "usuarios", user.uid);
        const userSnap = await getDoc(userRef);
        const remoteFavs = userSnap.exists() && Array.isArray(userSnap.data().favoritos)
          ? userSnap.data().favoritos.map(String)
          : [];
        const prevFavUid = (() => {
          try {
            return localStorage.getItem('velas_favorites_uid') || '';
          } catch {
            return '';
          }
        })();
        const localSaved = (() => {
          if (prevFavUid && prevFavUid !== user.uid) return [];
          try {
            const raw = JSON.parse(localStorage.getItem('velas_favorites') || '[]');
            return Array.isArray(raw) ? raw.map(String) : [];
          } catch {
            return [];
          }
        })();
        const merged = Array.from(new Set([...remoteFavs, ...localSaved])).slice(0, 100);
        const remoteProfile = userSnap.exists() && userSnap.data().checkoutProfile && typeof userSnap.data().checkoutProfile === 'object'
          ? userSnap.data().checkoutProfile
          : null;
        if (!cancelled) {
          setFavorites(merged);
          try {
            localStorage.setItem('velas_favorites_uid', user.uid);
          } catch {
            // ignore
          }
          if (remoteProfile) {
            setCheckoutData(prev => ({
              ...prev,
              telefono: remoteProfile.telefono || prev.telefono || '',
              direccion: remoteProfile.direccion || prev.direccion || '',
              ubicacion: (remoteProfile.ubicacion === 'bogota' || remoteProfile.ubicacion === 'nacional')
                ? remoteProfile.ubicacion
                : (prev.ubicacion || 'bogota'),
              metodoPago: ['Nequi', 'Daviplata', 'Transferencia', 'Contra Entrega'].includes(remoteProfile.metodoPago) ? remoteProfile.metodoPago : prev.metodoPago,
            }));
          }
        }
        if (merged.length !== remoteFavs.length || !userSnap.exists()) {
          await setDoc(userRef, { favoritos: merged, updatedAt: new Date().toISOString() }, { merge: true });
        }
      } catch (error) {
        console.error("Error sincronizando favoritos:", error);
      }
    };
    syncFavorites();
    return () => { cancelled = true; };
  }, [user]);

  const isFavorite = (productId) => favorites.includes(String(productId));

  const toggleFavorite = async (product) => {
    const pid = String(product.id);
    const alreadyFav = favorites.includes(pid);
    const nextFavorites = alreadyFav
      ? favorites.filter(id => id !== pid)
      : [pid, ...favorites].slice(0, 100);

    setFavorites(nextFavorites);

    Swal.fire({
      icon: 'success',
      title: alreadyFav ? 'Quitada de favoritos' : `${product.nombre} guardada en favoritos`,
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 1800
    });

    if (user) {
      try {
        await setDoc(
          doc(db, "usuarios", user.uid),
          { favoritos: nextFavorites, updatedAt: new Date().toISOString() },
          { merge: true }
        );
      } catch (error) {
        console.error("Error guardando favoritos:", error);
      }
    }
  };

  const findLiveProduct = (productOrId) => {
    const id = typeof productOrId === 'object' && productOrId !== null ? productOrId.id : productOrId;
    return productsById.get(String(id)) || null;
  };

  const getLiveProduct = (productOrId) => {
    const live = findLiveProduct(productOrId);
    if (live) return live;
    return typeof productOrId === 'object' ? productOrId : null;
  };

  const addToCart = (product, options = {}) => {
    if (storeConfig.vacationMode) {
      Swal.fire({
        icon: 'warning',
        title: 'Tienda en pausa',
        text: 'Por el momento no estamos recibiendo pedidos.',
        confirmButtonColor: '#f97316'
      });
      return;
    }

    const liveProduct = getLiveProduct(product) || product;
    if (isOutOfStock(liveProduct)) {
      Swal.fire({
        icon: 'info',
        title: 'Producto agotado',
        text: `${liveProduct.nombre} no tiene unidades disponibles en este momento.`,
        confirmButtonColor: '#f97316'
      });
      return;
    }

    const aromaChoice = options.aroma ?? (Array.isArray(liveProduct.aromas) && liveProduct.aromas.length > 0 ? liveProduct.aromas[0] : '');
    const tamanoChoice = options.tamano ?? (Array.isArray(liveProduct.tamanos) && liveProduct.tamanos.length > 0 ? liveProduct.tamanos[0] : '');
    const itemKey = (aromaChoice || tamanoChoice)
      ? `${liveProduct.id}::${aromaChoice}::${tamanoChoice}`
      : String(liveProduct.id);

    const totalProductInCart = cart
      .filter(item => String(item.id) === String(liveProduct.id))
      .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    if (isTrackedStock(liveProduct) && totalProductInCart + 1 > liveProduct.stock) {
      Swal.fire({
        icon: 'warning',
        title: 'Stock máximo alcanzado',
        text: `Solo hay ${liveProduct.stock} ${liveProduct.stock === 1 ? 'unidad disponible' : 'unidades disponibles'} de ${liveProduct.nombre}.`,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 2800
      });
      return;
    }
    
    setCart(prev => {
      const found = prev.find(item => getCartItemKey(item) === itemKey);
      if (found) {
        return prev.map(item =>
          getCartItemKey(item) === itemKey
            ? { ...item, ...liveProduct, cartKey: itemKey, selectedAroma: aromaChoice, selectedTamano: tamanoChoice, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { ...liveProduct, cartKey: itemKey, selectedAroma: aromaChoice, selectedTamano: tamanoChoice, quantity: 1 }];
    });

    Swal.fire({
      icon: 'success',
      title: `${liveProduct.nombre} añadida al carrito`,
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 1800
    });
  };

  const updateQuantity = (itemKey, newQuantity) => {
    if (newQuantity <= 0) {
      setCart(prev => prev.filter(item => getCartItemKey(item) !== String(itemKey)));
      return;
    }
    const targetItem = cart.find(item => getCartItemKey(item) === String(itemKey));
    const liveProduct = targetItem ? findLiveProduct(targetItem.id) : findLiveProduct(itemKey);
    if (targetItem && productos.length > 0 && !liveProduct) {
      Swal.fire({
        icon: 'warning',
        title: 'Producto no disponible',
        text: `"${targetItem.nombre}" ya no está disponible en el catálogo. Quítalo del carrito para continuar.`,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000
      });
      return;
    }
    if (targetItem && isTrackedStock(liveProduct)) {
      const otherVariantsQty = cart
        .filter(item => String(item.id) === String(targetItem.id) && getCartItemKey(item) !== String(itemKey))
        .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
      if (otherVariantsQty + newQuantity > 50) {
        Swal.fire({
          icon: 'info',
          title: 'Límite por pedido',
          text: 'Máximo 50 unidades por producto en un pedido web. Para mayor cantidad usa "Cotizar Evento".',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000
        });
        return;
      }
      if (otherVariantsQty + newQuantity > liveProduct.stock) {
        Swal.fire({
          icon: 'warning',
          title: 'Stock limitado',
          text: `Solo quedan ${liveProduct.stock} unidades de ${liveProduct.nombre}.`,
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 2500
        });
        return;
      }
    }
    setCart(prev => prev.map(item => getCartItemKey(item) === String(itemKey) ? { ...item, quantity: newQuantity } : item));
  };

  const getTodayISO = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  };

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    
    setValidatingCoupon(true);
    setCouponError('');
    
    try {
      const q = query(collection(db, "coupons"), where("code", "==", code));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        setCouponError('Cupón inválido o no existe.');
        setAppliedCoupon(null);
      } else {
        const couponDoc = snapshot.docs[0];
        const couponData = { id: couponDoc.id, ...couponDoc.data() };
        const today = getTodayISO();
        const usedCount = Number(couponData.usedCount || 0);

        if (!couponData.active) {
          setCouponError('Este cupón ya no está activo.');
          setAppliedCoupon(null);
        } else if (couponData.expiresAt && couponData.expiresAt < today) {
          setCouponError('Este cupón ya expiró.');
          setAppliedCoupon(null);
        } else if (couponData.maxUses && usedCount >= Number(couponData.maxUses)) {
          setCouponError('Este cupón ya alcanzó el límite de usos.');
          setAppliedCoupon(null);
        } else if (couponData.minPurchase && cartSubtotal < Number(couponData.minPurchase)) {
          setCouponError(`Compra mínima de $${Number(couponData.minPurchase).toLocaleString('es-CO')} para usar este cupón.`);
          setAppliedCoupon(null);
        } else {
          setAppliedCoupon(couponData);
          setCouponInput('');
          setCouponError('');
        }
      }
    } catch (error) {
      console.error("Error validating coupon:", error);
      setCouponError('Error al validar el cupón.');
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError('');
  };

  const handleCheckout = async () => {
    if (isCheckingOut) return;
    if (loading || productos.length === 0) {
      Swal.fire('Cargando catálogo', 'Espera un momento a que cargue el catálogo actualizado antes de confirmar tu pedido.', 'info');
      return;
    }
    if (storeConfig.vacationMode) {
      Swal.fire({
        icon: 'warning',
        title: 'Tienda en pausa',
        text: 'No estamos recibiendo pedidos por el momento.',
        confirmButtonColor: '#f97316'
      });
      return;
    }
    if (cart.length === 0) return;
    if (cart.length > 50) {
      Swal.fire('Carrito muy grande', 'Puedes incluir hasta 50 líneas de producto por pedido web.', 'warning');
      return;
    }
    if (!user && !checkoutData.nombre.trim()) {
      Swal.fire('Atención', 'Por favor ingresa tu nombre para el pedido.', 'warning');
      return;
    }
    if (!checkoutData.telefono.trim() || !checkoutData.direccion.trim()) {
      Swal.fire('Atención', 'Por favor ingresa tu teléfono y dirección para la entrega.', 'warning');
      return;
    }

    const clienteNombre = (user ? (user.displayName || 'Usuario') : checkoutData.nombre.trim()).slice(0, 150);
    const clienteEmail = user ? user.email : 'sin-email@velitas.com';
    const ubicacionFinal = checkoutData.ubicacion === 'nacional' ? 'nacional' : 'bogota';
    const validPaymentMethods = ['Nequi', 'Daviplata', 'Transferencia', 'Contra Entrega'];
    const metodoPagoFinal = validPaymentMethods.includes(checkoutData.metodoPago) ? checkoutData.metodoPago : 'Nequi';

    // Pre-validar disponibilidad local antes de subir comprobante para evitar archivos huérfanos
    const preMissing = cart.find(item => !findLiveProduct(item.id));
    if (preMissing) {
      Swal.fire('Producto no disponible', `"${preMissing.nombre}" ya no está disponible en el catálogo. Quítalo del carrito para continuar.`, 'warning');
      return;
    }

    setIsCheckingOut(true);
    try {
      let comprobanteUrl = '';
      if (paymentProofFile && metodoPagoFinal !== 'Contra Entrega') {
        if (uploadedProofCacheRef.current.file === paymentProofFile && uploadedProofCacheRef.current.url) {
          comprobanteUrl = uploadedProofCacheRef.current.url;
        } else {
          const uploadedProof = await uploadImageToCloudinary(paymentProofFile, 'comprobantes');
          comprobanteUrl = uploadedProof.url;
          uploadedProofCacheRef.current = { file: paymentProofFile, url: comprobanteUrl };
        }
      }

      const baseItemsDraft = cart.map(item => {
        const variantLabels = [];
        if (item.selectedAroma) variantLabels.push(`Aroma: ${item.selectedAroma}`);
        if (item.selectedTamano) variantLabels.push(`Tamaño: ${item.selectedTamano}`);
        const baseName = stripVariantSuffix(item.nombre || 'Producto');
        const displayName = variantLabels.length > 0 ? `${baseName} (${variantLabels.join(', ')})` : baseName;
        const cleanItem = {
          id: String(item.id || ''),
          baseNombre: baseName,
          nombre: displayName,
          precio: Math.max(0, Math.round(parseFiniteNumber(item.precio, 0))),
          quantity: Math.max(1, parseInt(item.quantity, 10) || 1),
        };
        if (item.selectedAroma) cleanItem.aroma = item.selectedAroma;
        if (item.selectedTamano) cleanItem.tamano = item.selectedTamano;
        if (item.image) cleanItem.image = item.image;
        if (item.imageUrl) cleanItem.imageUrl = item.imageUrl;
        return cleanItem;
      });

      const docRef = doc(collection(db, "pedidos"));
      let finalOrderSummary = null;

      await runTransaction(db, async (transaction) => {
        const stockUpdates = [];
        let couponUpdate = null;

        const qtyByProductId = {};
        const nameByProductId = {};
        for (const item of baseItemsDraft) {
          if (!item.id) {
            throw new Error(`El producto "${item.nombre}" no tiene un identificador válido.`);
          }
          const pid = String(item.id);
          qtyByProductId[pid] = (qtyByProductId[pid] || 0) + item.quantity;
          if (!nameByProductId[pid]) nameByProductId[pid] = item.nombre;
        }

        const liveProductsMap = {};
        for (const [pid, totalQty] of Object.entries(qtyByProductId)) {
          const prodRef = doc(db, "productos", pid);
          const prodSnap = await transaction.get(prodRef);
          if (!prodSnap.exists()) {
            throw new Error(`"${nameByProductId[pid]}" ya no existe en el catálogo. Quítala del carrito para continuar.`);
          }

          const prodData = prodSnap.data();
          if (prodData.publicado === false) {
            throw new Error(`"${prodData.nombre || nameByProductId[pid]}" no está disponible actualmente. Quítala del carrito para continuar.`);
          }
          liveProductsMap[pid] = prodData;

          if (prodData.tipoEntrega !== 'bajo_pedido' && typeof prodData.stock === 'number') {
            if (totalQty > 50) {
              throw new Error(`El máximo por pedido para "${prodData.nombre || nameByProductId[pid]}" es de 50 unidades. Para más unidades usa "Cotizar Evento".`);
            }
            if (prodData.stock < totalQty) {
              throw new Error(
                prodData.stock <= 0
                  ? `"${prodData.nombre || nameByProductId[pid]}" se acaba de agotar. Quítala del carrito para continuar.`
                  : `Stock insuficiente para "${prodData.nombre || nameByProductId[pid]}". Solo quedan ${prodData.stock} unidades disponibles.`
              );
            }
            stockUpdates.push({ ref: prodRef, nextStock: Math.floor(prodData.stock - totalQty) });
          }
        }

        // Recalcular precios y nombres base autoritativos desde Firestore
        const sanitizedItems = baseItemsDraft.map(item => {
          const prodData = liveProductsMap[item.id];
          const livePrice = Math.max(0, Math.round(parseFiniteNumber(prodData?.precio, item.precio)));
          const liveBaseName = String(prodData?.nombre || item.baseNombre || 'Producto');
          const variantLabels = [];
          if (item.aroma) variantLabels.push(`Aroma: ${item.aroma}`);
          if (item.tamano) variantLabels.push(`Tamaño: ${item.tamano}`);
          return {
            ...item,
            baseNombre: liveBaseName,
            nombre: variantLabels.length > 0 ? `${liveBaseName} (${variantLabels.join(', ')})` : liveBaseName,
            precio: livePrice
          };
        });

        const liveSubtotal = Math.round(sanitizedItems.reduce((sum, it) => sum + it.precio * it.quantity, 0));
        const freeThreshold = parseFiniteNumber(storeConfig.shippingFreeThreshold, 50000);
        const baseShipping = Math.max(0, Math.round(parseFiniteNumber(storeConfig.shippingBogota, 7000)));
        const liveShipping = ubicacionFinal === 'nacional'
          ? 0
          : (freeThreshold > 0 && liveSubtotal >= freeThreshold ? 0 : baseShipping);

        let liveDiscount = 0;
        let appliedCodeFinal = '';

        if (appliedCoupon && appliedCoupon.id) {
          const couponRef = doc(db, "coupons", appliedCoupon.id);
          const couponSnap = await transaction.get(couponRef);
          if (!couponSnap.exists() || !couponSnap.data().active) {
            throw new Error(`El cupón "${appliedCoupon.code}" ya no está activo.`);
          }
          const liveCoupon = couponSnap.data();
          const today = getTodayISO();
          const currentUsed = Math.floor(Number(liveCoupon.usedCount || 0));
          if (liveCoupon.expiresAt && liveCoupon.expiresAt < today) {
            throw new Error(`El cupón "${appliedCoupon.code}" ha expirado.`);
          }
          if (liveCoupon.maxUses && currentUsed >= Number(liveCoupon.maxUses)) {
            throw new Error(`El cupón "${appliedCoupon.code}" ya alcanzó su límite de usos.`);
          }
          const minPurchase = parseFiniteNumber(liveCoupon.minPurchase, 0);
          if (minPurchase > 0 && liveSubtotal < minPurchase) {
            throw new Error(`El cupón "${appliedCoupon.code}" requiere una compra mínima de $${formatCOP(minPurchase)}.`);
          }
          const couponVal = parseFiniteNumber(liveCoupon.value, 0);
          if (couponVal > 0) {
            const rawDiscount = liveCoupon.type === 'percentage'
              ? Math.round(liveSubtotal * (Math.min(100, couponVal) / 100))
              : Math.round(couponVal);
            liveDiscount = Math.max(0, Math.min(rawDiscount, liveSubtotal));
          }
          if (liveDiscount > 0) {
            appliedCodeFinal = String(liveCoupon.code || appliedCoupon.code || '').slice(0, 50);
            couponUpdate = { ref: couponRef, nextUsedCount: currentUsed + 1 };
          }
        }

        const liveTotal = Math.max(0, Math.round(liveSubtotal + liveShipping - liveDiscount));

        const pedidoData = {
          clienteNombre,
          clienteEmail,
          clienteTelefono: checkoutData.telefono.trim().slice(0, 40),
          clienteDireccion: checkoutData.direccion.trim().slice(0, 300),
          ubicacion: ubicacionFinal,
          metodoPago: metodoPagoFinal,
          userId: user ? user.uid : 'guest',
          items: sanitizedItems,
          subtotal: liveSubtotal,
          costoEnvio: liveShipping,
          descuento: liveDiscount,
          total: liveTotal,
          fecha: new Date().toISOString(),
          estado: 'Pendiente'
        };

        if (appliedCodeFinal && liveDiscount > 0) {
          pedidoData.cupon = appliedCodeFinal;
        }
        if (checkoutData.notaPedido && checkoutData.notaPedido.trim()) {
          pedidoData.notaPedido = checkoutData.notaPedido.trim().slice(0, 500);
        }
        if (comprobanteUrl) {
          pedidoData.comprobanteUrl = comprobanteUrl;
        }

        for (const update of stockUpdates) {
          transaction.update(update.ref, { stock: update.nextStock });
        }
        if (couponUpdate) {
          transaction.update(couponUpdate.ref, { usedCount: couponUpdate.nextUsedCount });
        }
        transaction.set(docRef, pedidoData);

        finalOrderSummary = { pedidoData, sanitizedItems, subtotal: liveSubtotal, costoEnvio: liveShipping, descuento: liveDiscount, total: liveTotal };
      });

      const { pedidoData, sanitizedItems, subtotal, costoEnvio, descuento, total } = finalOrderSummary;
      const safeSubjectName = clienteNombre.replace(/[\r\n]+/g, ' ').trim();
      const maxEmailItems = 25;
      const emailItemsHtml = sanitizedItems.slice(0, maxEmailItems).map(item => `
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>${item.quantity}x</strong> ${escapeHtml(item.nombre)}</td>
          <td style="padding: 8px 0; border-bottom: 1px solid #eee; text-align: right;">$${formatCOP(item.precio * item.quantity)}</td>
        </tr>
      `).join('') + (sanitizedItems.length > maxEmailItems
        ? `<tr><td colspan="2" style="padding: 8px 0; color: #666; font-style: italic;">+ ${sanitizedItems.length - maxEmailItems} productos adicionales en tu pedido</td></tr>`
        : '');

      // Enviar correo de confirmación (Requiere Firebase Extension: Trigger Email)
      if (clienteEmail && clienteEmail !== 'sin-email@velitas.com') {
        try {
          const customerHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333; background-color: #fcfcfc; padding: 20px; border-radius: 8px; border: 1px solid #eaeaea;">
              <h2 style="color: #f97316; margin-bottom: 5px;">¡Gracias por tu compra, ${escapeHtml(clienteNombre)}! 🕯️</h2>
              <p style="font-size: 15px;">Hemos recibido tu pedido correctamente. Estamos alistando todo con mucho detalle.</p>
              <div style="background-color: #fff; padding: 15px; border-radius: 6px; border-left: 4px solid #f97316; margin: 20px 0;">
                <p style="margin: 5px 0;">📌 <strong>Estado actual:</strong> Pendiente</p>
                <p style="margin: 5px 0;">💳 <strong>Método de pago:</strong> ${escapeHtml(metodoPagoFinal)}</p>
                <p style="margin: 5px 0;">🔎 <strong>Código de seguimiento:</strong> <code>${escapeHtml(docRef.id)}</code></p>
              </div>
              <h3 style="border-bottom: 1px solid #ddd; padding-bottom: 10px;">Resumen de tu pedido</h3>
              <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
                <tbody>${emailItemsHtml}</tbody>
              </table>
              <table style="width: 100%; border-collapse: collapse; font-size: 15px; margin-bottom: 25px;">
                <tr><td style="padding: 4px 0;">Subtotal:</td><td style="text-align: right;">$${formatCOP(subtotal)}</td></tr>
                <tr><td style="padding: 4px 0;">Costo de envío:</td><td style="text-align: right;">$${formatCOP(costoEnvio)}</td></tr>
                ${descuento > 0 ? `<tr><td style="padding: 4px 0; color: #059669;">Descuento aplicado:</td><td style="text-align: right; color: #059669;">-$${formatCOP(descuento)}</td></tr>` : ''}
                <tr><td style="padding: 10px 0; font-size: 18px; font-weight: bold; border-top: 2px solid #333;">TOTAL:</td><td style="padding: 10px 0; font-size: 18px; font-weight: bold; border-top: 2px solid #333; text-align: right;">$${formatCOP(total)}</td></tr>
              </table>
              <div style="text-align: center; margin: 30px 0;">
                <a href="https://wa.me/${whatsappClean}?text=${encodeURIComponent(`Hola, quiero saber el estado de mi pedido ${docRef.id}`)}" style="background-color: #f97316; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Consultar por WhatsApp</a>
              </div>
              <p style="font-size: 14px; color: #666; text-align: center;">Usa tu código de seguimiento completo en nuestra tienda para consultar el estado en cualquier momento.</p>
            </div>
          `.slice(0, 14800);

          await addDoc(collection(db, "mail"), {
            to: clienteEmail,
            from: 'velitasvans@gmail.com',
            message: {
              subject: `Confirmación de Pedido #${docRef.id.slice(0, 6)} - Velitas Vanesa`.slice(0, 200),
              html: customerHtml
            }
          });
        } catch (mailError) {
          console.error("Error al programar el correo:", mailError);
        }
      }

      // Enviar correo de notificación al administrador
      try {
        await addDoc(collection(db, "mail"), {
          to: 'velitasvans@gmail.com',
          from: 'velitasvans@gmail.com',
          message: {
            subject: `🚨 NUEVO PEDIDO RECIBIDO #${docRef.id.slice(0, 6)} - ${safeSubjectName}`.slice(0, 200),
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333; background-color: #fcfcfc; padding: 20px; border-radius: 8px; border: 1px solid #eaeaea;">
                <h2 style="color: #16a34a; margin-bottom: 5px;">¡Has recibido un nuevo pedido! 💰</h2>
                <p style="font-size: 15px;">El cliente <strong>${escapeHtml(clienteNombre)}</strong> acaba de realizar una compra por <strong>$${formatCOP(total)}</strong>.</p>
                <div style="background-color: #fff; padding: 15px; border-radius: 6px; border-left: 4px solid #16a34a; margin: 20px 0;">
                  <p style="margin: 5px 0;">👤 <strong>Cliente:</strong> ${escapeHtml(clienteNombre)}</p>
                  <p style="margin: 5px 0;">📞 <strong>Teléfono:</strong> ${escapeHtml(pedidoData.clienteTelefono || 'N/A')}</p>
                  <p style="margin: 5px 0;">📍 <strong>Dirección:</strong> ${escapeHtml(pedidoData.clienteDireccion || 'N/A')}</p>
                  <p style="margin: 5px 0;">💳 <strong>Método de pago:</strong> ${escapeHtml(metodoPagoFinal)}</p>
                  ${pedidoData.notaPedido ? `<p style="margin: 5px 0;">🎁 <strong>Nota / Dedicatoria:</strong> ${escapeHtml(pedidoData.notaPedido)}</p>` : ''}
                  ${comprobanteUrl ? `<p style="margin: 5px 0;">🧾 <strong>Comprobante:</strong> <a href="${escapeHtml(comprobanteUrl)}">Ver comprobante adjunto</a></p>` : ''}
                  <p style="margin: 5px 0;">🔎 <strong>ID Pedido:</strong> ${escapeHtml(docRef.id)}</p>
                </div>
                <div style="text-align: center; margin: 30px 0;">
                  <a href="${escapeHtml(window.location.origin)}/admin" style="background-color: #16a34a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Ir al Panel Admin de la Tienda</a>
                </div>
              </div>
            `.slice(0, 14800)
          }
        });
      } catch (adminMailError) {
        console.error("Error al notificar al admin:", adminMailError);
      }

      const resumenItemsWs = sanitizedItems
        .map(item => `• ${item.quantity}x ${item.nombre} ($${formatCOP(item.precio * item.quantity)})`)
        .join('\n');
      const mensajeWhatsApp = encodeURIComponent(
        `¡Hola Velitas Vanesa! Acabo de realizar mi pedido (${docRef.id})\n\n` +
        `👤 Nombre: ${clienteNombre}\n` +
        `📍 Dirección: ${pedidoData.clienteDireccion} (${ubicacionFinal === 'bogota' ? 'Bogotá y Sabana' : 'Nacional'})\n` +
        `💳 Método de pago: ${metodoPagoFinal}\n` +
        (pedidoData.notaPedido ? `🎁 Nota: ${pedidoData.notaPedido}\n` : '') +
        (comprobanteUrl ? `🧾 Comprobante adjunto: ${comprobanteUrl}\n` : '') +
        `\n🕯️ Productos:\n${resumenItemsWs}\n\n` +
        `💰 Total: $${formatCOP(total)}` +
        (metodoPagoFinal !== 'Contra Entrega' && !comprobanteUrl ? '\n\nAdjunto mi comprobante de pago por aquí:' : '')
      );
      const whatsappOrderUrl = `https://wa.me/${whatsappClean}?text=${mensajeWhatsApp}`;

      Swal.fire({
        title: '¡Pedido realizado!',
        html: `Tu pedido ha sido procesado con éxito.<br/><br/>
        Tu código de seguimiento es: <strong>${escapeHtml(docRef.id)}</strong><br/>
        Método de pago: <strong>${escapeHtml(metodoPagoFinal)}</strong><br/><br/>
        <div style="background: #faf8f6; padding: 10px; border-radius: 8px; font-size: 0.9em; color: #555;">
          <strong>Tiempos de entrega:</strong><br/>
          📍 Bogotá y la Sabana: 2 a 10 días hábiles.<br/>
          🚚 Nacional: 2 a 10 días hábiles a transportadora.
        </div><br/>
        <a href="${whatsappOrderUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: #25D366; color: white; font-weight: bold; padding: 10px 18px; border-radius: 8px; text-decoration: none; margin-bottom: 8px;">
          💬 ${(metodoPagoFinal === 'Contra Entrega' || comprobanteUrl) ? 'Confirmar pedido por WhatsApp' : 'Enviar comprobante por WhatsApp'}
        </a><br/>
        <small>Guarda este código completo para rastrear el estado de tu pedido.</small>`,
        icon: 'success',
        confirmButtonColor: '#f97316',
        confirmButtonText: 'Entendido'
      });
      const savedCheckoutProfile = {
        telefono: pedidoData.clienteTelefono,
        direccion: pedidoData.clienteDireccion,
        ubicacion: ubicacionFinal,
        metodoPago: metodoPagoFinal,
      };
      try {
        localStorage.setItem('velas_checkout_profile', JSON.stringify({
          nombre: user ? '' : clienteNombre,
          ...savedCheckoutProfile
        }));
      } catch {
        // ignore
      }
      if (user) {
        setDoc(
          doc(db, "usuarios", user.uid),
          { checkoutProfile: savedCheckoutProfile, updatedAt: new Date().toISOString() },
          { merge: true }
        ).catch(err => console.warn("No se pudo guardar perfil de envío:", err));
      }

      setCart([]);
      setShowCart(false);
      setCheckoutData(prev => ({
        ...prev,
        ...savedCheckoutProfile,
        notaPedido: ''
      }));
      setPaymentProofFile(null);
      uploadedProofCacheRef.current = { file: null, url: '' };
      if (paymentProofInputRef.current) paymentProofInputRef.current.value = '';
      setAppliedCoupon(null);
      setCouponInput('');
      setCouponError('');
      if (user) {
        fetchMyOrders();
      }
    } catch (error) {
      console.error("Error al crear pedido:", error);
      Swal.fire('Error', 'Hubo un error al procesar el pedido: ' + (error.message || 'Intenta nuevamente.'), 'error');
    } finally {
      setIsCheckingOut(false);
    }
  };

  const fetchMyOrders = async () => {
    if (!user) {
      setUserOrders([]);
      return;
    }
    setLoadingOrders(true);
    try {
      const q = query(collection(db, "pedidos"), where("userId", "==", user.uid));
      const querySnapshot = await getDocs(q);
      const orders = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Ordenar por fecha descendente localmente de forma segura
      orders.sort((a, b) => {
        const timeA = a.fecha ? (a.fecha.seconds || new Date(a.fecha).getTime() / 1000 || 0) : 0;
        const timeB = b.fecha ? (b.fecha.seconds || new Date(b.fecha).getTime() / 1000 || 0) : 0;
        return timeB - timeA;
      });
      setUserOrders(orders);
    } catch (error) {
      console.error("Error obteniendo pedidos:", error);
      Swal.fire('Error', 'No pudimos cargar tus pedidos.', 'error');
    } finally {
      setLoadingOrders(false);
    }
  };

  // Efecto para sincronizar pedidos cuando el usuario se loguea o desloguea
  useEffect(() => {
    fetchMyOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleUploadOrderProof = async (orderId, file) => {
    if (!file || !user) return;
    setUploadingProofOrderId(orderId);
    try {
      const uploaded = await uploadImageToCloudinary(file, 'comprobantes');
      await updateDoc(doc(db, "pedidos", orderId), { comprobanteUrl: uploaded.url });
      setUserOrders(prev => prev.map(o => o.id === orderId ? { ...o, comprobanteUrl: uploaded.url } : o));
      Swal.fire({
        icon: 'success',
        title: 'Comprobante subido',
        text: 'Hemos adjuntado tu comprobante de pago al pedido.',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 2800
      });
    } catch (error) {
      console.error("Error subiendo comprobante:", error);
      Swal.fire('Error', error.message || 'No se pudo subir el comprobante.', 'error');
    } finally {
      setUploadingProofOrderId(null);
    }
  };

  const handleReorder = (order) => {
    if (storeConfig.vacationMode) {
      Swal.fire('Tienda en pausa', 'No estamos recibiendo pedidos por el momento.', 'warning');
      return;
    }
    if (productos.length === 0) {
      Swal.fire('Cargando catálogo', 'Espera un momento a que cargue el catálogo actualizado.', 'info');
      return;
    }
    const orderItems = Array.isArray(order.items) ? order.items : [];
    let addedCount = 0;
    const unavailable = [];
    const nextCart = [...cart];

    const getUsedQty = (pid) =>
      nextCart
        .filter(c => String(c.id) === String(pid))
        .reduce((sum, c) => sum + (Number(c.quantity) || 0), 0);

    for (const item of orderItems) {
      if (!item || typeof item !== 'object') continue;
      const fallbackName = stripVariantSuffix(item.baseNombre || item.nombre).toLowerCase();
      const liveProd = findLiveProduct(item.id) ||
        productos.find(p => String(p.nombre || '').trim().toLowerCase() === fallbackName);
      if (!liveProd || isOutOfStock(liveProd)) {
        unavailable.push(item.nombre || 'Producto');
        continue;
      }

      const desiredQty = Math.max(1, parseInt(item.quantity || item.cantidad || 1, 10));
      let qtyToAdd = desiredQty;
      if (isTrackedStock(liveProd)) {
        const remainingStock = Math.max(0, Math.min(liveProd.stock, 50) - getUsedQty(liveProd.id));
        qtyToAdd = Math.min(desiredQty, remainingStock);
      }
      if (qtyToAdd <= 0) {
        unavailable.push(liveProd.nombre);
        continue;
      }

      const aromasList = Array.isArray(liveProd.aromas) ? liveProd.aromas : [];
      const tamanosList = Array.isArray(liveProd.tamanos) ? liveProd.tamanos : [];
      const aromaChoice = aromasList.length > 0
        ? (item.aroma && aromasList.includes(item.aroma) ? item.aroma : aromasList[0])
        : '';
      const tamanoChoice = tamanosList.length > 0
        ? (item.tamano && tamanosList.includes(item.tamano) ? item.tamano : tamanosList[0])
        : '';
      const itemKey = (aromaChoice || tamanoChoice)
        ? `${liveProd.id}::${aromaChoice}::${tamanoChoice}`
        : String(liveProd.id);

      const existingIdx = nextCart.findIndex(c => getCartItemKey(c) === itemKey);
      if (existingIdx >= 0) {
        nextCart[existingIdx] = {
          ...nextCart[existingIdx],
          ...liveProd,
          cartKey: itemKey,
          selectedAroma: aromaChoice,
          selectedTamano: tamanoChoice,
          quantity: (Number(nextCart[existingIdx].quantity) || 0) + qtyToAdd
        };
      } else {
        nextCart.push({
          ...liveProd,
          cartKey: itemKey,
          selectedAroma: aromaChoice,
          selectedTamano: tamanoChoice,
          quantity: qtyToAdd
        });
      }
      addedCount += 1;
    }

    if (addedCount > 0) {
      setCart(nextCart);
    }

    setShowOrdersModal(false);
    if (addedCount > 0) {
      setShowCart(true);
      Swal.fire({
        icon: unavailable.length > 0 ? 'info' : 'success',
        title: unavailable.length > 0 ? 'Productos disponibles agregados' : '¡Pedido cargado al carrito!',
        text: unavailable.length > 0 ? `Algunos productos ya no están disponibles o superan el stock: ${unavailable.join(', ')}.` : undefined,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000
      });
    } else {
      Swal.fire('Sin disponibilidad', 'Los productos de este pedido no están disponibles actualmente.', 'info');
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (cancellingOrderId) return;
    const result = await Swal.fire({
      title: '¿Cancelar pedido?',
      text: "Si cancelas este pedido ya no lo procesaremos.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#000',
      confirmButtonText: 'Sí, cancelar pedido',
      cancelButtonText: 'Mantener'
    });

    if (result.isConfirmed) {
      setCancellingOrderId(orderId);
      try {
        const orderRef = doc(db, "pedidos", orderId);
        await updateDoc(orderRef, { estado: 'Cancelado' });
        Swal.fire('Cancelado', 'Tu pedido ha sido cancelado con éxito.', 'success');
        fetchMyOrders();
      } catch (error) {
        console.error("Error al cancelar:", error);
        Swal.fire('Error', 'No pudimos cancelar tu pedido.', 'error');
      } finally {
        setCancellingOrderId(null);
      }
    }
  };

  const handleQuoteSubmit = async (e) => {
    e.preventDefault();
    setIsSubmittingQuote(true);
    try {
      await addDoc(collection(db, "cotizaciones"), {
        nombre: quoteData.nombre.trim(),
        email: quoteData.email.trim(),
        telefono: quoteData.telefono.trim(),
        tipoEvento: quoteData.tipoEvento,
        fechaEvento: quoteData.fechaEvento,
        cantidad: parseInt(quoteData.cantidad, 10) || 10,
        detalles: quoteData.detalles.trim(),
        fechaSolicitud: new Date(),
        estado: 'Pendiente'
      });
      Swal.fire('¡Solicitud enviada!', 'Hemos recibido tu solicitud. Nos pondremos en contacto contigo por WhatsApp muy pronto para detallar tu cotización.', 'success');
      setShowQuoteModal(false);
      setQuoteData({ nombre: '', email: '', telefono: '', tipoEvento: 'Boda', fechaEvento: '', cantidad: '', detalles: '' });
    } catch (error) {
      console.error("Error al enviar cotización:", error);
      Swal.fire('Error', 'Hubo un error al enviar tu solicitud.', 'error');
    } finally {
      setIsSubmittingQuote(false);
    }
  };

  const handleTrackOrder = async (e) => {
    e.preventDefault();
    const cleanId = trackId.trim().replace(/^#/, '');
    if (!cleanId) return;
    if (!/^[a-zA-Z0-9_-]{4,128}$/.test(cleanId)) {
      Swal.fire('Código inválido', 'Ingresa el código de seguimiento completo sin símbolos ni espacios.', 'warning');
      return;
    }
    setTrackingLoading(true);
    setTrackedOrder(null);
    try {
      const orderRef = doc(db, "pedidos", cleanId);
      const orderSnap = await getDoc(orderRef);
      if (orderSnap.exists()) {
        setTrackedOrder({ id: orderSnap.id, ...orderSnap.data() });
      } else {
        Swal.fire('No encontrado', 'No encontramos ningún pedido con ese código. Verifica haber copiado el código completo.', 'error');
      }
    } catch (error) {
      console.error("Error al rastrear pedido:", error);
      Swal.fire('Error', 'Hubo un error al buscar el pedido.', 'error');
    } finally {
      setTrackingLoading(false);
    }
  };

  const baseItems = productos.length > 0 ? productos : PLACEHOLDER_PRODUCTS;

  const searchResults = useMemo(() => {
    const normalizeText = (text) => String(text || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const searchTerms = normalizeText(searchQuery).split(' ').filter(t => t.trim());
    if (searchTerms.length === 0) return [];
    return baseItems.filter(item => {
      const aromasText = Array.isArray(item.aromas) ? item.aromas.join(' ') : '';
      const textToSearch = normalizeText(`${item.nombre || ''} ${item.descripcion || ''} ${item.categoria || ''} ${aromasText}`);
      return searchTerms.every(term => textToSearch.includes(term));
    });
  }, [baseItems, searchQuery]);

  const favoriteProducts = useMemo(() => {
    return baseItems.filter(item => favorites.includes(String(item.id)));
  }, [baseItems, favorites]);

  const recentlyViewedProducts = useMemo(() => {
    return recentlyViewedIds
      .map(id => baseItems.find(item => String(item.id) === String(id)))
      .filter(Boolean)
      .slice(0, 4);
  }, [baseItems, recentlyViewedIds]);

  const categories = useMemo(() => {
    const uniqueCats = new Set(baseItems.map(item => item.categoria || 'Sin Categoría'));
    return ['Todas', ...Array.from(uniqueCats)];
  }, [baseItems]);

  const itemsToDisplay = useMemo(() => {
    const normalizeText = (text) => String(text || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const searchTerms = normalizeText(searchQuery).split(' ').filter(t => t.trim());
    const filtered = baseItems.filter(item => {
      const itemCat = item.categoria || 'Sin Categoría';
      if (selectedCategory !== 'Todas' && itemCat !== selectedCategory) {
        return false;
      }
      if (onlyAvailable && isOutOfStock(item)) {
        return false;
      }
      if (onlyOffers && !getPromoBadgeLabel(item)) {
        return false;
      }
      if (onlyFavorites && !favorites.includes(String(item.id))) {
        return false;
      }
      const textToSearch = normalizeText(item.nombre) + ' ' + normalizeText(item.descripcion);
      if (searchTerms.length === 0) return true;
      return searchTerms.every(term => textToSearch.includes(term));
    });

    if (sortBy === 'price_asc') {
      return [...filtered].sort((a, b) => (parseFloat(a.precio) || 0) - (parseFloat(b.precio) || 0));
    }
    if (sortBy === 'price_desc') {
      return [...filtered].sort((a, b) => (parseFloat(b.precio) || 0) - (parseFloat(a.precio) || 0));
    }
    return filtered;
  }, [baseItems, searchQuery, selectedCategory, onlyAvailable, onlyOffers, onlyFavorites, favorites, sortBy]);

  return (
    <div className="store-layout">
      {storeConfig.topBannerText && (
        <div className="top-banner">
          {storeConfig.topBannerText}
        </div>
      )}

      <header className="header">
        <Link to="/" className="logo-container">
          <img src="/logo.jpg" alt="Velitas Vanesa" className="logo-img" />
          <span>Velitas Vanesa</span>
        </Link>
        
        <nav className={`nav-links ${isMobileMenuOpen ? 'mobile-open' : ''}`}>
          <a href="#" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); setIsMobileMenuOpen(false); }}>Tienda</a>
          <a href="#products-section" onClick={(e) => { e.preventDefault(); document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' }); setIsMobileMenuOpen(false); }}>Catálogo</a>
          <a href="#" onClick={(e) => { e.preventDefault(); setShowQuoteModal(true); setIsMobileMenuOpen(false); }} style={{ color: '#8b5cf6', fontWeight: 'bold' }}>Cotizar Evento</a>
          <a href="#nosotros-section" onClick={(e) => { e.preventDefault(); document.getElementById('nosotros-section')?.scrollIntoView({ behavior: 'smooth' }); setIsMobileMenuOpen(false); }}>Nosotros</a>
          <a href="#" onClick={(e) => { e.preventDefault(); setShowTrackModal(true); setIsMobileMenuOpen(false); }} style={{ color: 'var(--primary-color)', fontWeight: 'bold' }}>Rastrear Pedido</a>
        </nav>

        <div className="header-actions">
          <div className="header-icons">
          {showSearch ? (
            <div style={{ position: 'relative' }}>
              <div style={{ display: 'flex', alignItems: 'center', backgroundColor: '#f3f4f6', borderRadius: '20px', padding: '0.2rem 0.5rem', marginRight: '0.5rem' }}>
                <input 
                  type="text" 
                  placeholder="Buscar velas..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ border: 'none', background: 'transparent', outline: 'none', padding: '0.3rem', width: '130px', fontSize: '0.9rem' }}
                  autoFocus
                />
                <button onClick={() => { setShowSearch(false); setSearchQuery(''); }} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: '0.2rem', display: 'flex', alignItems: 'center', color: '#666' }}><CloseIcon /></button>
              </div>
              
              {searchQuery.trim().length > 0 && (
                <div style={{ position: 'absolute', top: '100%', right: '0.5rem', marginTop: '0.5rem', width: 'min(320px, calc(100vw - 2rem))', backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.15)', zIndex: 100, maxHeight: '400px', overflowY: 'auto' }}>
                  {searchResults.length > 0 ? (
                    <div style={{ padding: '0.5rem' }}>
                      {searchResults.map(item => {
                        const outOfStock = isOutOfStock(item);
                        const hasVariants = hasProductVariants(item);
                        return (
                          <div
                            key={item.id}
                            style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem', borderBottom: '1px solid #f3f4f6', cursor: 'pointer', opacity: outOfStock ? 0.65 : 1, transition: 'background-color 0.2s' }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                            onClick={() => {
                              openProductModal(item);
                              setSearchQuery('');
                              setShowSearch(false);
                            }}
                          >
                            <img src={item.image || item.imageUrl || `https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=100`} alt={item.nombre} style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '8px' }} />
                            <div style={{ flex: 1 }}>
                              <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '0.9rem', color: '#1f2937' }}>{item.nombre}</h4>
                              <p style={{ margin: 0, fontSize: '0.85rem', color: outOfStock ? '#dc2626' : '#6b7280', fontWeight: 'bold' }}>
                                {outOfStock ? 'Agotado' : `$${formatCOP(item.precio)}`}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={outOfStock}
                              aria-label={hasVariants ? `Elegir opciones de ${item.nombre}` : `Agregar ${item.nombre} al carrito`}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (outOfStock) return;
                                if (hasVariants) {
                                  openProductModal(item);
                                } else {
                                  addToCart(item);
                                }
                                setSearchQuery('');
                                setShowSearch(false);
                              }}
                              style={{ backgroundColor: outOfStock ? '#9ca3af' : 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '50%', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: outOfStock ? 'not-allowed' : 'pointer' }}
                            >
                              +
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ padding: '2rem 1rem', textAlign: 'center', color: '#6b7280', fontSize: '0.9rem' }}>
                      No encontramos velas con ese nombre.
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <button className="icon-btn" aria-label="Buscar productos" onClick={() => setShowSearch(true)}><SearchIcon /></button>
          )}
          
          {/* USER ICON / LOGIN LOGIC */}
          <div style={{ position: 'relative' }}>
            <button className="icon-btn" aria-label="Cuenta de usuario" onClick={handleLoginClick}>
              {user && user.photoURL ? (
                 <img src={user.photoURL} alt={user.displayName || 'Usuario'} className="user-avatar" />
              ) : (
                 <UserIcon />
              )}
            </button>
            
            {showUserMenu && user && (
              <div className="user-dropdown">
                <div className="user-dropdown-header">
                  <p className="user-name">{user.displayName || 'Usuario'}</p>
                  <p className="user-email">{user.email}</p>
                </div>
                <div className="user-dropdown-links">
                  {isVerifiedAdminUser(user) && (
                    <button onClick={() => navigate('/admin')} className="dropdown-btn admin-link-btn">Panel Admin</button>
                  )}
                  <button onClick={() => { setShowUserMenu(false); setShowFavorites(true); }} className="dropdown-btn">Mis Favoritos ({favoriteProducts.length})</button>
                  <button onClick={() => { setShowUserMenu(false); fetchMyOrders(); setShowOrdersModal(true); }} className="dropdown-btn">Mis Pedidos</button>
                  <button onClick={handleLogout} className="dropdown-btn logout-btn">Cerrar Sesión</button>
                </div>
              </div>
            )}
          </div>

          <button className="icon-btn" style={{ position: 'relative' }} aria-label="Favoritos" onClick={() => setShowFavorites(true)}>
            <HeartIcon filled={favoriteProducts.length > 0} size={22} />
            {favoriteProducts.length > 0 && (
              <span style={{
                position: 'absolute',
                top: '-5px',
                right: '-5px',
                backgroundColor: '#e11d48',
                color: 'white',
                fontSize: '0.7rem',
                fontWeight: 'bold',
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {favoriteProducts.length}
              </span>
            )}
          </button>

          <button className="icon-btn cart-btn" style={{ position: 'relative' }} aria-label="Cart" onClick={() => setShowCart(true)}>
            <CartIcon />
            {cart.length > 0 && (
              <span style={{
                position: 'absolute',
                top: '-5px',
                right: '-5px',
                backgroundColor: 'var(--primary-color)',
                color: 'white',
                fontSize: '0.7rem',
                fontWeight: 'bold',
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {cart.reduce((a, b) => a + b.quantity, 0)}
              </span>
            )}
          </button>
        </div>
        <button className="mobile-menu-btn icon-btn" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          {isMobileMenuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>
    </header>

      {storeConfig.vacationMode && (
        <div style={{ backgroundColor: '#fee2e2', color: '#991b1b', padding: '1rem', textAlign: 'center', fontWeight: 'bold', borderBottom: '1px solid #f87171' }}>
          ⚠️ La tienda se encuentra en modo mantenimiento/vacaciones. No estamos recibiendo pedidos por el momento.
        </div>
      )}

      {/* QUOTE MODAL */}
      <AnimatePresence>
      {showQuoteModal && (
        <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="modal-content auth-modal" initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}>
            <div className="modal-header">
              <h2>Cotizar Evento Especial</h2>
              <button className="btn-close" onClick={() => setShowQuoteModal(false)}>
                <CloseIcon />
              </button>
            </div>
            <div className="modal-body" style={{ padding: '1.5rem', overflowY: 'auto', maxHeight: '70vh' }}>
              <p style={{ marginBottom: '1.5rem', color: '#6b7280', fontSize: '0.9rem', lineHeight: '1.5' }}>
                ¿Tienes una boda, cumpleaños o evento corporativo? Personalizamos tus velas con aromas, colores y etiquetas únicas.
              </p>
              <form onSubmit={handleQuoteSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: '0.85rem' }}>Nombre Completo *</label>
                  <input type="text" required maxLength={150} value={quoteData.nombre} onChange={(e) => setQuoteData({...quoteData, nombre: e.target.value})} style={{ padding: '0.6rem' }} />
                </div>
                <div className="form-row">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.85rem' }}>Email *</label>
                    <input type="email" required maxLength={254} value={quoteData.email} onChange={(e) => setQuoteData({...quoteData, email: e.target.value})} style={{ padding: '0.6rem' }} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.85rem' }}>WhatsApp *</label>
                    <input type="tel" required maxLength={40} value={quoteData.telefono} onChange={(e) => setQuoteData({...quoteData, telefono: e.target.value})} style={{ padding: '0.6rem' }} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.85rem' }}>Tipo de Evento *</label>
                    <select required value={quoteData.tipoEvento} onChange={(e) => setQuoteData({...quoteData, tipoEvento: e.target.value})} style={{ padding: '0.6rem' }}>
                      <option value="Boda">Boda</option>
                      <option value="Cumpleaños">Cumpleaños</option>
                      <option value="Bautizo/Comunión">Bautizo / Comunión</option>
                      <option value="Corporativo">Regalo Corporativo</option>
                      <option value="Otro">Otro</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.85rem' }}>Fecha del Evento *</label>
                    <input type="date" required min={getTodayISO()} value={quoteData.fechaEvento} onChange={(e) => setQuoteData({...quoteData, fechaEvento: e.target.value})} style={{ padding: '0.6rem' }} />
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: '0.85rem' }}>Cantidad Estimada *</label>
                  <input type="number" min="10" max="100000" required placeholder="Mínimo 10 unidades" value={quoteData.cantidad} onChange={(e) => setQuoteData({...quoteData, cantidad: e.target.value})} style={{ padding: '0.6rem' }} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: '0.85rem' }}>Detalles Adicionales (Aroma, color, personalización)</label>
                  <textarea rows="3" maxLength={2000} value={quoteData.detalles} onChange={(e) => setQuoteData({...quoteData, detalles: e.target.value})} style={{ padding: '0.6rem' }}></textarea>
                </div>
                <button type="submit" className="btn-primary" disabled={isSubmittingQuote} style={{ marginTop: '0.5rem' }}>
                  {isSubmittingQuote ? 'Enviando...' : 'Enviar Solicitud'}
                </button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* LOGIN MODAL */}
      <AnimatePresence>
      {showLoginModal && (
        <motion.div className="modal-overlay" style={{ zIndex: 130 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="modal-content auth-modal" initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}>
            <div className="modal-header">
              <h2>Iniciar Sesión</h2>
              <button className="btn-close" onClick={() => setShowLoginModal(false)}>
                <CloseIcon />
              </button>
            </div>
            <div className="auth-body">
              <p className="auth-subtitle">Inicia sesión para guardar tus favoritos y gestionar tus pedidos.</p>
              
              <button onClick={signInWithGoogle} className="btn-google">
                <GoogleIcon />
                Continuar con Google
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* FAVORITES MODAL */}
      <AnimatePresence>
        {showFavorites && (
          <motion.div
            className="modal-overlay"
            style={{ zIndex: 100 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowFavorites(false)}
          >
            <motion.div
              className="modal-content cart-modal"
              style={{ marginLeft: 'auto', marginRight: 0, height: '100vh', borderRadius: '20px 0 0 20px', maxWidth: '400px' }}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h2>Mis Favoritos ({favoriteProducts.length})</h2>
                <button className="btn-close" onClick={() => setShowFavorites(false)}>
                  <CloseIcon />
                </button>
              </div>
              <div className="cart-body" style={{ padding: '1.5rem', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {!user && (
                  <div style={{ backgroundColor: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '10px', padding: '0.85rem 1rem', fontSize: '0.84rem', color: '#9f1239' }}>
                    <p style={{ margin: '0 0 0.5rem 0' }}>Inicia sesión con Google para guardar tus favoritos en todos tus dispositivos.</p>
                    <button
                      type="button"
                      onClick={() => { setShowFavorites(false); setShowLoginModal(true); }}
                      style={{ background: '#e11d48', color: 'white', border: 'none', borderRadius: '6px', padding: '0.4rem 0.8rem', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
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
                    <button className="btn-secondary" style={{ marginTop: '1rem' }} onClick={() => setShowFavorites(false)}>
                      Explorar Catálogo
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {favoriteProducts.map(item => {
                      const out = isOutOfStock(item);
                      return (
                        <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                          <img
                            src={item.image || item.imageUrl || `https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=100&sig=${item.id}`}
                            alt={item.nombre}
                            onClick={() => { setShowFavorites(false); openProductModal(item); }}
                            style={{ width: '64px', height: '64px', borderRadius: '12px', objectFit: 'cover', cursor: 'pointer' }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <h4
                              onClick={() => { setShowFavorites(false); openProductModal(item); }}
                              style={{ margin: '0 0 0.25rem 0', fontSize: '0.95rem', fontWeight: 600, cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                            >
                              {item.nombre}
                            </h4>
                            <p style={{ margin: '0 0 0.4rem 0', fontSize: '0.9rem', color: 'var(--primary-color)', fontWeight: 600 }}>
                              ${parseFloat(item.precio).toLocaleString('es-CO')}
                            </p>
                            <button
                              type="button"
                              disabled={out || storeConfig.vacationMode}
                              onClick={() => {
                                if (hasProductVariants(item)) {
                                  setShowFavorites(false);
                                  openProductModal(item);
                                } else {
                                  addToCart(item);
                                }
                              }}
                              className="btn-primary"
                              style={{ padding: '0.3rem 0.75rem', fontSize: '0.78rem', opacity: (out || storeConfig.vacationMode) ? 0.5 : 1, cursor: (out || storeConfig.vacationMode) ? 'not-allowed' : 'pointer' }}
                            >
                              {out ? 'Agotado' : (hasProductVariants(item) ? 'Elegir opciones' : 'Añadir al carrito')}
                            </button>
                          </div>
                          <button
                            type="button"
                            aria-label={`Quitar ${item.nombre} de favoritos`}
                            onClick={() => toggleFavorite(item)}
                            style={{ border: 'none', background: '#fff1f2', borderRadius: '50%', width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
                          >
                            <HeartIcon filled={true} size={18} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CART MODAL */}
      <AnimatePresence>
        {showCart && (
          <motion.div 
            className="modal-overlay" 
            style={{ zIndex: 100 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCart(false)}
          >
            <motion.div 
              className="modal-content cart-modal" 
              style={{ marginLeft: 'auto', marginRight: 0, height: '100vh', borderRadius: '20px 0 0 20px', maxWidth: '400px' }}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              onClick={(e) => e.stopPropagation()}
            >
            <div className="modal-header">
              <h2>Tu Carrito</h2>
              <button className="btn-close" onClick={() => setShowCart(false)}>
                <CloseIcon />
              </button>
            </div>
            <div className="cart-body" style={{ padding: '1.5rem', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column' }}>
              {cart.length === 0 ? (
                <div style={{ textAlign: 'center', margin: 'auto', color: 'var(--text-muted)' }}>
                  <CartIcon />
                  <p style={{ marginTop: '1rem' }}>Tu carrito está vacío.</p>
                  <button className="btn-secondary" style={{ marginTop: '1rem' }} onClick={() => setShowCart(false)}>Seguir Comprando</button>
                </div>
              ) : (
                <div className="cart-items" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                  {checkoutData.ubicacion === 'bogota' && Number(storeConfig.shippingFreeThreshold) > 0 && (() => {
                    const threshold = Number(storeConfig.shippingFreeThreshold) || 50000;
                    const remaining = Math.max(0, threshold - cartSubtotal);
                    const progress = Math.min(100, Math.round((cartSubtotal / threshold) * 100));
                    return (
                      <div style={{ backgroundColor: remaining === 0 ? '#ecfdf5' : '#fff7ed', border: `1px solid ${remaining === 0 ? '#a7f3d0' : '#fed7aa'}`, borderRadius: '10px', padding: '0.75rem 1rem', marginBottom: '1.25rem' }}>
                        <p style={{ margin: '0 0 0.45rem 0', fontSize: '0.82rem', fontWeight: 600, color: remaining === 0 ? '#047857' : '#9a3412' }}>
                          {remaining === 0
                            ? '🎉 ¡Felicidades! Desbloqueaste envío gratis en Bogotá y Sabana.'
                            : `🚚 Te faltan $${remaining.toLocaleString('es-CO')} para envío gratis en Bogotá.`}
                        </p>
                        <div
                          role="progressbar"
                          aria-valuenow={progress}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label="Progreso para envío gratis"
                          style={{ width: '100%', height: '6px', backgroundColor: '#e5e7eb', borderRadius: '99px', overflow: 'hidden' }}
                        >
                          <div style={{ width: `${progress}%`, height: '100%', backgroundColor: remaining === 0 ? '#10b981' : '#f97316', transition: 'width 0.3s ease' }} />
                        </div>
                      </div>
                    );
                  })()}
                  <div style={{ flex: 1 }}>
                    {cart.map(item => {
                      const itemKey = getCartItemKey(item);
                      const live = getLiveProduct(item) || item;
                      const tracked = isTrackedStock(live);
                      const totalForProd = cart
                        .filter(c => String(c.id) === String(item.id))
                        .reduce((sum, c) => sum + (Number(c.quantity) || 0), 0);
                      const atLimit = tracked && totalForProd >= live.stock;
                      return (
                        <div key={itemKey} style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', paddingBottom: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
                          <img src={item.image || item.imageUrl || `https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=100&sig=${item.id}`} alt={item.nombre} style={{ width: '70px', height: '70px', borderRadius: '12px', objectFit: 'cover' }} />
                          <div style={{ flex: 1 }}>
                            <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '1rem', fontWeight: 600 }}>{item.nombre}</h4>
                            {(item.selectedAroma || item.selectedTamano) && (
                              <div style={{ fontSize: '0.78rem', color: '#6b7280', marginBottom: '0.2rem' }}>
                                {[item.selectedAroma && `Aroma: ${item.selectedAroma}`, item.selectedTamano && `Tamaño: ${item.selectedTamano}`].filter(Boolean).join(' · ')}
                              </div>
                            )}
                            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--primary-color)', fontWeight: 600 }}>${parseFloat(item.precio).toLocaleString('es-CO')}</p>
                            {tracked && (
                              <small style={{ color: live.stock <= 0 ? '#dc2626' : '#6b7280', fontSize: '0.75rem' }}>
                                {live.stock <= 0 ? 'Agotado' : `Disponibles: ${live.stock}`}
                              </small>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#faf8f6', borderRadius: '99px', padding: '0.2rem', border: '1px solid var(--border-color)' }}>
                            <button onClick={() => updateQuantity(itemKey, item.quantity - 1)} style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '0.2rem 0.6rem', color: 'var(--text-main)' }}>-</button>
                            <span style={{ fontSize: '0.9rem', fontWeight: 600, minWidth: '1.5rem', textAlign: 'center' }}>{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(itemKey, item.quantity + 1)}
                              disabled={atLimit}
                              style={{ border: 'none', background: 'none', cursor: atLimit ? 'not-allowed' : 'pointer', opacity: atLimit ? 0.35 : 1, padding: '0.2rem 0.6rem', color: 'var(--text-main)' }}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
                    
                    <div style={{ padding: '0 0 1.5rem 0' }}>
                      {!user && (
                        <div style={{ marginBottom: '1rem' }}>
                          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-main)' }}>Nombre completo *</label>
                          <input 
                            type="text" 
                            required
                            value={checkoutData.nombre}
                            onChange={(e) => setCheckoutData({...checkoutData, nombre: e.target.value})}
                            style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', fontSize: '0.9rem' }} 
                            placeholder="Ej: Juan Pérez" 
                          />
                        </div>
                      )}
                      <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-main)' }}>Teléfono de contacto *</label>
                        <input 
                          type="tel" 
                          required
                          value={checkoutData.telefono}
                          onChange={(e) => setCheckoutData({...checkoutData, telefono: e.target.value})}
                          style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', fontSize: '0.9rem' }} 
                          placeholder="Ej: 3228575725" 
                        />
                      </div>
                      <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-main)' }}>Zona de envío *</label>
                        <select 
                          value={checkoutData.ubicacion}
                          onChange={(e) => setCheckoutData({...checkoutData, ubicacion: e.target.value})}
                          style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', fontSize: '0.9rem', backgroundColor: '#fff' }} 
                        >
                          <option value="bogota">Bogotá y Sabana</option>
                          <option value="nacional">Resto del país (Nacional)</option>
                        </select>
                      </div>
                      <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-main)' }}>Dirección de entrega {checkoutData.ubicacion === 'nacional' ? '(Incluye tu Ciudad) ' : ''}*</label>
                        <input 
                          type="text" 
                          required
                          value={checkoutData.direccion}
                          onChange={(e) => setCheckoutData({...checkoutData, direccion: e.target.value})}
                          style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', fontSize: '0.9rem' }} 
                          placeholder={checkoutData.ubicacion === 'bogota' ? "Ej: Calle 123 # 45-67" : "Ej: Medellín, Calle 123 # 45-67"}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-main)' }}>Método de pago *</label>
                        <select
                          value={checkoutData.metodoPago}
                          onChange={(e) => setCheckoutData({ ...checkoutData, metodoPago: e.target.value })}
                          style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', fontSize: '0.9rem', backgroundColor: '#fff' }}
                        >
                          <option value="Nequi">Nequi</option>
                          <option value="Daviplata">Daviplata</option>
                          <option value="Transferencia">Transferencia Bancaria / Bre-B</option>
                          <option value="Contra Entrega">Contra Entrega {checkoutData.ubicacion === 'nacional' ? '(solo flete / consultar)' : '(Bogotá y Sabana)'}</option>
                        </select>
                        {checkoutData.metodoPago === 'Nequi' && storeConfig.nequiNumber && (
                          <div style={{ marginTop: '0.5rem', padding: '0.6rem 0.75rem', backgroundColor: '#faf5ff', border: '1px solid #e9d5ff', borderRadius: '8px', fontSize: '0.8rem', color: '#6b21a8' }}>
                            <strong>Nequi:</strong> {storeConfig.nequiNumber} — Envía el comprobante por WhatsApp al finalizar.
                          </div>
                        )}
                        {checkoutData.metodoPago === 'Daviplata' && storeConfig.daviplataNumber && (
                          <div style={{ marginTop: '0.5rem', padding: '0.6rem 0.75rem', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', fontSize: '0.8rem', color: '#991b1b' }}>
                            <strong>Daviplata:</strong> {storeConfig.daviplataNumber} — Envía el comprobante por WhatsApp al finalizar.
                          </div>
                        )}
                        {checkoutData.metodoPago === 'Transferencia' && storeConfig.bankAccountInfo && (
                          <div style={{ marginTop: '0.5rem', padding: '0.6rem 0.75rem', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', fontSize: '0.8rem', color: '#1e40af' }}>
                            <strong>Datos bancarios:</strong> {storeConfig.bankAccountInfo}
                          </div>
                        )}
                        {checkoutData.metodoPago !== 'Contra Entrega' && (
                          <div style={{ marginTop: '0.75rem' }}>
                            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem', color: 'var(--text-main)' }}>
                              Adjuntar comprobante de pago (opcional)
                            </label>
                            <input
                              ref={paymentProofInputRef}
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                if (!file.type.startsWith('image/')) {
                                  Swal.fire('Archivo inválido', 'Solo se permiten imágenes.', 'warning');
                                  e.target.value = '';
                                  return;
                                }
                                if (file.size >= 10 * 1024 * 1024) {
                                  Swal.fire('Archivo muy grande', 'El comprobante debe pesar menos de 10 MB.', 'warning');
                                  e.target.value = '';
                                  return;
                                }
                                uploadedProofCacheRef.current = { file: null, url: '' };
                                setPaymentProofFile(file);
                              }}
                              style={{ width: '100%', padding: '0.45rem', borderRadius: '8px', border: '1px dashed var(--border-color)', fontSize: '0.8rem', backgroundColor: '#faf8f6' }}
                            />
                            {paymentProofFile && (
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.35rem', fontSize: '0.78rem', color: '#047857' }}>
                                <span>✓ {paymentProofFile.name}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPaymentProofFile(null);
                                    uploadedProofCacheRef.current = { file: null, url: '' };
                                    if (paymentProofInputRef.current) paymentProofInputRef.current.value = '';
                                  }}
                                  style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontWeight: 600 }}
                                >
                                  Quitar
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <div style={{ marginTop: '1rem' }}>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-main)' }}>
                          🎁 Nota o dedicatoria de regalo (opcional)
                        </label>
                        <textarea
                          rows="2"
                          maxLength={500}
                          value={checkoutData.notaPedido}
                          onChange={(e) => setCheckoutData({ ...checkoutData, notaPedido: e.target.value })}
                          style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', fontSize: '0.88rem', resize: 'vertical', fontFamily: 'inherit' }}
                          placeholder="Ej: ¡Feliz cumpleaños! / Entregar en portería..."
                        />
                      </div>
                    </div>
                    
                    {/* Cupones de descuento */}
                    <div style={{ marginBottom: '1.5rem' }}>
                      <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.5rem' }}>¿Tienes un cupón?</label>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <input 
                          type="text" 
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                          disabled={!!appliedCoupon || validatingCoupon}
                          placeholder="Ej: VELITAS10" 
                          style={{ flex: 1, padding: '0.6rem', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', textTransform: 'uppercase' }}
                        />
                        {!appliedCoupon ? (
                          <button 
                            type="button"
                            onClick={handleApplyCoupon}
                            disabled={!couponInput.trim() || validatingCoupon}
                            style={{ padding: '0.6rem 1rem', backgroundColor: 'var(--brand-black)', color: 'white', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 500, opacity: (!couponInput.trim() || validatingCoupon) ? 0.6 : 1 }}
                          >
                            {validatingCoupon ? '...' : 'Aplicar'}
                          </button>
                        ) : (
                          <button 
                            type="button"
                            onClick={handleRemoveCoupon}
                            style={{ padding: '0.6rem 1rem', backgroundColor: '#fee2e2', color: '#dc2626', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 500 }}
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                      {couponError && <p style={{ color: '#dc2626', fontSize: '0.8rem', marginTop: '0.25rem' }}>{couponError}</p>}
                      {appliedCoupon && (
                        appliedCoupon.minPurchase && cartSubtotal < Number(appliedCoupon.minPurchase) ? (
                          <p style={{ color: '#d97706', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                            Agrega ${(Number(appliedCoupon.minPurchase) - cartSubtotal).toLocaleString('es-CO')} más para activar el cupón {appliedCoupon.code}.
                          </p>
                        ) : (
                          <p style={{ color: '#059669', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                            Cupón aplicado ({appliedCoupon.code}): {appliedCoupon.type === 'percentage' ? `${appliedCoupon.value}%` : `$${parseFloat(appliedCoupon.value).toLocaleString('es-CO')}`} de descuento.
                          </p>
                        )
                      )}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '1rem', color: 'var(--text-main)' }}>
                      <span>Subtotal:</span>
                      <span>${cartSubtotal.toLocaleString('es-CO')}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '1rem', color: '#059669' }}>
                        <span>Descuento:</span>
                        <span>-${discountAmount.toLocaleString('es-CO')}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontSize: '1rem', color: 'var(--text-main)' }}>
                      <span>Envío:</span>
                      <span>
                        {checkoutData.ubicacion === 'nacional' 
                          ? <span style={{color: '#ea580c', fontWeight: 'bold'}}>Contra Entrega</span> 
                          : (cartShipping === 0 
                              ? <span style={{color: 'var(--primary-color)', fontWeight: 'bold'}}>¡Gratis!</span> 
                              : `$${cartShipping.toLocaleString('es-CO')}`)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-main)' }}>
                      <span>Total:</span>
                      <span>${cartTotal.toLocaleString('es-CO')}</span>
                    </div>

                    <div style={{ backgroundColor: '#fff7ed', padding: '0.8rem', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.85rem', color: '#c2410c', border: '1px solid #ffedd5' }}>
                      {checkoutData.ubicacion === 'nacional' ? (
                        <><strong>🚚 Envío Nacional:</strong> Pagas el flete a la transportadora al recibir (2 a 10 días hábiles).</>
                      ) : (
                        <><strong>🚚 Entrega estimada:</strong> 2 a 10 días hábiles (Bogotá y Sabana).</>
                      )}
                    </div>

                    <button 
                      className="btn-primary" 
                      style={{ width: '100%', justifyContent: 'center', padding: '1rem', opacity: (storeConfig.vacationMode || isCheckingOut) ? 0.5 : 1 }} 
                      onClick={handleCheckout}
                      disabled={storeConfig.vacationMode || isCheckingOut}
                    >
                      {storeConfig.vacationMode ? 'Pausado' : (isCheckingOut ? 'Procesando...' : 'Procesar Pedido')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* ORDERS MODAL */}
      <AnimatePresence>
      {showOrdersModal && (
        <motion.div className="modal-overlay" style={{ zIndex: 100 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="modal-content auth-modal" style={{ maxWidth: '600px' }} initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}>
            <div className="modal-header">
              <h2>Mis Pedidos</h2>
              <button className="btn-close" onClick={() => setShowOrdersModal(false)}>
                <CloseIcon />
              </button>
            </div>
            <div className="auth-body" style={{ padding: '1.5rem', maxHeight: '70vh', overflowY: 'auto' }}>
              {loadingOrders ? (
                <div style={{ textAlign: 'center', padding: '2rem' }}>Cargando pedidos...</div>
              ) : userOrders.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  <CartIcon />
                  <p style={{ marginTop: '1rem' }}>No tienes pedidos registrados.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {userOrders.map(order => (
                    <div key={order.id} style={{ border: '1px solid var(--border-color)', borderRadius: '12px', padding: '1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                          <strong>Pedido #{order.id.slice(0, 8)}</strong>
                          <button
                            type="button"
                            title="Copiar código completo de seguimiento"
                            onClick={() => {
                              navigator.clipboard?.writeText(order.id).then(() => {
                                Swal.fire({ icon: 'success', title: 'Código copiado', text: order.id, toast: true, position: 'top-end', showConfirmButton: false, timer: 2000 });
                              }).catch(() => window.prompt('Código completo de seguimiento:', order.id));
                            }}
                            style={{ background: '#f3f4f6', border: '1px solid #e5e7eb', borderRadius: '6px', padding: '0.15rem 0.45rem', fontSize: '0.72rem', color: '#4b5563', cursor: 'pointer' }}
                          >
                            📋 Copiar ID
                          </button>
                        </div>
                        <span className={`status-badge status-${(order.estado || 'pendiente').toLowerCase()}`} style={{ padding: '0.2rem 0.5rem', borderRadius: '99px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                          {order.estado || 'Pendiente'}
                        </span>
                      </div>
                      <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                        Fecha: {order.fecha ? new Date(order.fecha.toDate ? order.fecha.toDate() : (order.fecha.seconds ? order.fecha.seconds * 1000 : order.fecha)).toLocaleString() : 'N/A'}
                      </p>
                      {order.clienteDireccion && (
                        <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                          <strong>Entregar en:</strong> {order.clienteDireccion} {order.clienteTelefono ? `(Tel: ${order.clienteTelefono})` : ''}
                        </p>
                      )}
                      {(order.transportadora || order.guiaEnvio || order.guia || isSafeHttpUrl(order.linkRastreo)) && (
                        <div style={{ margin: '0 0 0.75rem 0', padding: '0.6rem 0.75rem', backgroundColor: '#faf8f6', borderRadius: '8px', border: '1px dashed #d1d5db', fontSize: '0.85rem' }}>
                          {order.transportadora && <div><strong>🚚 Transportadora:</strong> {order.transportadora}</div>}
                          {(order.guiaEnvio || order.guia) && <div><strong>📍 Guía:</strong> {order.guiaEnvio || order.guia}</div>}
                          {isSafeHttpUrl(order.linkRastreo) && (
                            <a href={order.linkRastreo} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary-color)', fontWeight: 'bold', display: 'inline-block', marginTop: '0.25rem' }}>
                              Rastrear envío &rarr;
                            </a>
                          )}
                        </div>
                      )}
                      <ul style={{ margin: '0 0 0.5rem 0', paddingLeft: '1.5rem', fontSize: '0.9rem' }}>
                        {(order.items || []).map((item, idx) => (
                          <li key={idx}>
                            {item.nombre} (x{item.quantity || item.cantidad || 1})
                          </li>
                        ))}
                      </ul>
                      {order.notaPedido && (
                        <p style={{ margin: '0.5rem 0', padding: '0.5rem 0.75rem', backgroundColor: '#fff7ed', borderRadius: '8px', fontSize: '0.84rem', color: '#9a3412' }}>
                          <strong>🎁 Nota:</strong> {order.notaPedido}
                        </p>
                      )}
                      {isSafeHttpUrl(order.comprobanteUrl) && (
                        <div style={{ margin: '0.5rem 0', fontSize: '0.84rem' }}>
                          <a href={order.comprobanteUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#059669', fontWeight: 600 }}>
                            🧾 Ver comprobante de pago adjunto &rarr;
                          </a>
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                          Total: ${parseFloat(order.total).toLocaleString('es-CO')}
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                          <button
                            type="button"
                            onClick={() => handleReorder(order)}
                            style={{ padding: '0.4rem 0.8rem', backgroundColor: '#fff7ed', color: '#c2410c', border: '1px solid #fed7aa', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.82rem' }}
                          >
                            🔄 Volver a pedir
                          </button>
                          {order.estado === 'Pendiente' && order.metodoPago !== 'Contra Entrega' && !isSafeHttpUrl(order.comprobanteUrl) && (
                            <label style={{ padding: '0.4rem 0.8rem', backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', borderRadius: '6px', cursor: uploadingProofOrderId === order.id ? 'wait' : 'pointer', fontWeight: 'bold', fontSize: '0.82rem' }}>
                              {uploadingProofOrderId === order.id ? 'Subiendo...' : '🧾 Subir comprobante'}
                              <input
                                type="file"
                                accept="image/*"
                                style={{ display: 'none' }}
                                disabled={uploadingProofOrderId === order.id}
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleUploadOrderProof(order.id, f);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          )}
                          {order.estado === 'Pendiente' && (
                            <button 
                              type="button"
                              disabled={cancellingOrderId === order.id}
                              onClick={() => handleCancelOrder(order.id)}
                              style={{ padding: '0.4rem 0.8rem', backgroundColor: '#fee2e2', color: '#dc2626', border: '1px solid #fca5a5', borderRadius: '6px', cursor: cancellingOrderId === order.id ? 'wait' : 'pointer', fontWeight: 'bold', fontSize: '0.85rem', opacity: cancellingOrderId === order.id ? 0.6 : 1 }}
                            >
                              {cancellingOrderId === order.id ? 'Cancelando...' : 'Cancelar Pedido'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* TRACK ORDER MODAL */}
      <AnimatePresence>
      {showTrackModal && (
        <motion.div className="modal-overlay" style={{ zIndex: 100 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="modal-content auth-modal" style={{ maxWidth: '500px' }} initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}>
            <div className="modal-header">
              <h2>Rastrear Pedido</h2>
              <button className="btn-close" onClick={() => { setShowTrackModal(false); setTrackedOrder(null); setTrackId(''); }}>
                <CloseIcon />
              </button>
            </div>
            <div className="auth-body" style={{ padding: '1.5rem' }}>
              <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                Ingresa el código de seguimiento que te dimos al finalizar tu compra para conocer el estado de tu pedido.
              </p>
              
              <form onSubmit={handleTrackOrder} style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem' }}>
                <input 
                  type="text" 
                  placeholder="Ej: 3f8a9b2c..." 
                  value={trackId}
                  onChange={(e) => setTrackId(e.target.value)}
                  style={{ flex: 1, padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none' }}
                  required
                />
                <button type="submit" className="btn-primary" disabled={trackingLoading} style={{ padding: '0 1.5rem' }}>
                  {trackingLoading ? 'Buscando...' : 'Buscar'}
                </button>
              </form>

              {trackedOrder && (
                <div style={{ border: '1px solid var(--border-color)', borderRadius: '12px', padding: '1.5rem', backgroundColor: '#faf8f6' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Estado actual</h3>
                    <span className={`status-badge status-${(trackedOrder.estado || 'pendiente').toLowerCase()}`} style={{ padding: '0.3rem 0.8rem', borderRadius: '99px', fontSize: '0.85rem', fontWeight: 'bold' }}>
                      {trackedOrder.estado || 'Pendiente'}
                    </span>
                  </div>
                  <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    <strong>A nombre de:</strong> {trackedOrder.clienteNombre}
                  </p>
                  <p style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    <strong>Fecha:</strong> {trackedOrder.fecha ? new Date(trackedOrder.fecha.toDate ? trackedOrder.fecha.toDate() : (trackedOrder.fecha.seconds ? trackedOrder.fecha.seconds * 1000 : trackedOrder.fecha)).toLocaleString() : 'N/A'}
                  </p>
                  {trackedOrder.clienteDireccion && (
                    <p style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                      <strong>Entregar en:</strong> {trackedOrder.clienteDireccion} {trackedOrder.clienteTelefono ? `(Tel: ${trackedOrder.clienteTelefono})` : ''}
                    </p>
                  )}
                  {(trackedOrder.transportadora || trackedOrder.guiaEnvio || trackedOrder.guia || isSafeHttpUrl(trackedOrder.linkRastreo)) && (
                    <div style={{ margin: '0 0 1rem 0', padding: '0.75rem', backgroundColor: '#fff', borderRadius: '8px', border: '1px dashed #d1d5db' }}>
                      <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.9rem', color: 'var(--text-main)' }}>
                        <strong>🚚 Transportadora:</strong> {trackedOrder.transportadora || 'No especificada'}
                      </p>
                      <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-main)' }}>
                        <strong>📍 Guía:</strong> {trackedOrder.guiaEnvio || trackedOrder.guia || 'No especificada'}
                      </p>
                      {isSafeHttpUrl(trackedOrder.linkRastreo) && (
                        <a
                          href={trackedOrder.linkRastreo}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ display: 'inline-block', marginTop: '0.5rem', color: 'var(--primary-color)', fontWeight: 'bold', fontSize: '0.9rem' }}
                        >
                          Abrir enlace de rastreo &rarr;
                        </a>
                      )}
                    </div>
                  )}
                  <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                    <strong style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Productos:</strong>
                    <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.9rem', color: 'var(--text-main)' }}>
                      {(trackedOrder.items || []).map((item, idx) => (
                        <li key={idx} style={{ marginBottom: '0.25rem' }}>
                          {item.nombre} (x{item.quantity || item.cantidad || 1})
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                    <strong style={{ fontSize: '1.1rem' }}>Total:</strong>
                    <strong style={{ fontSize: '1.1rem', color: 'var(--primary-color)' }}>
                      ${parseFloat(trackedOrder.total).toLocaleString('es-CO')}
                    </strong>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      <AnimatePresence>
      {selectedProduct && (() => {
        const liveSelected = getLiveProduct(selectedProduct) || selectedProduct;
        const galleryImages = getProductGallery(liveSelected);
        const activeImg = galleryImages[selectedGalleryIndex] || galleryImages[0];
        const aromasList = Array.isArray(liveSelected.aromas) ? liveSelected.aromas : [];
        const tamanosList = Array.isArray(liveSelected.tamanos) ? liveSelected.tamanos : [];
        const out = isOutOfStock(liveSelected);
        const disabledBtn = storeConfig.vacationMode || out;
        const fav = isFavorite(liveSelected.id);
        return (
        <motion.div className="modal-overlay" onClick={closeProductModal} style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '8px', maxWidth: '660px', width: '92%', maxHeight: '90vh', overflowY: 'auto', position: 'relative', display: 'flex', flexDirection: 'column', gap: '1.5rem' }} initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}>
            <button 
              onClick={closeProductModal}
              style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#6b7280' }}
            >
              &times;
            </button>
            <div style={{ display: 'flex', flexDirection: 'row', gap: '2rem', flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 250px' }}>
                <img 
                  src={activeImg} 
                  alt={liveSelected.nombre} 
                  style={{ width: '100%', height: 'auto', maxHeight: '340px', borderRadius: '8px', objectFit: 'cover' }}
                />
                {galleryImages.length > 1 && (
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.65rem', flexWrap: 'wrap' }}>
                    {galleryImages.map((imgUrl, idx) => (
                      <button
                        type="button"
                        key={imgUrl + idx}
                        onClick={() => setSelectedGalleryIndex(idx)}
                        style={{
                          padding: 0,
                          width: '54px',
                          height: '54px',
                          borderRadius: '8px',
                          overflow: 'hidden',
                          border: idx === selectedGalleryIndex ? '2px solid var(--primary-color)' : '1px solid #e5e7eb',
                          cursor: 'pointer',
                          background: 'none'
                        }}
                      >
                        <img src={imgUrl} alt={`Vista ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ flex: '2 1 300px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h2 style={{ fontSize: '2rem', margin: 0, color: '#1f2937' }}>{liveSelected.nombre}</h2>
                {(() => {
                  const realCount = productReviews.length;
                  const realAvg = realCount > 0
                    ? Number((productReviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0) / realCount).toFixed(1))
                    : (reviewsSummary[String(liveSelected.id)]?.average || liveSelected.rating || 0);
                  const displayCount = realCount > 0
                    ? realCount
                    : (reviewsSummary[String(liveSelected.id)]?.count || liveSelected.numReviews || 0);
                  return (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <StarIcon key={star} size={18} filled={displayCount > 0 && star <= Math.round(realAvg)} />
                      ))}
                      <span style={{ fontSize: '0.9rem', color: '#6b7280', marginLeft: '0.5rem' }}>
                        {displayCount > 0 ? `${realAvg} (${displayCount} ${displayCount === 1 ? 'reseña' : 'reseñas'})` : 'Sin reseñas aún'}
                      </span>
                    </div>
                  );
                })()}
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <p style={{ fontSize: '1.35rem', fontWeight: 700, color: '#1f2937', margin: 0 }}>
                    ${parseFloat(liveSelected.precio).toLocaleString('es-CO')}
                  </p>
                  {getCompareAtPrice(liveSelected) && (
                    <span style={{ fontSize: '1rem', color: '#9ca3af', textDecoration: 'line-through' }}>
                      ${getCompareAtPrice(liveSelected).toLocaleString('es-CO')}
                    </span>
                  )}
                  {getPromoBadgeLabel(liveSelected) && (
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, backgroundColor: '#fee2e2', color: '#dc2626', padding: '0.15rem 0.5rem', borderRadius: '99px' }}>
                      {getPromoBadgeLabel(liveSelected)}
                    </span>
                  )}
                </div>
                <div style={{ padding: '1rem', backgroundColor: '#f9fafb', borderRadius: '8px', color: '#4b5563', lineHeight: '1.6' }}>
                  <h4 style={{ margin: '0 0 0.5rem 0', color: '#374151' }}>Descripción</h4>
                  <p style={{ margin: 0 }}>{liveSelected.descripcion || 'Sin descripción disponible.'}</p>
                </div>

                {aromasList.length > 0 && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '0.45rem' }}>
                      Aroma: <span style={{ color: 'var(--primary-color)' }}>{selectedAroma}</span>
                    </label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                      {aromasList.map(aroma => (
                        <button
                          type="button"
                          key={aroma}
                          onClick={() => setSelectedAroma(aroma)}
                          style={{
                            padding: '0.35rem 0.85rem',
                            borderRadius: '99px',
                            border: `1px solid ${selectedAroma === aroma ? 'var(--primary-color)' : '#d1d5db'}`,
                            backgroundColor: selectedAroma === aroma ? '#fff7ed' : 'white',
                            color: selectedAroma === aroma ? '#c2410c' : '#374151',
                            fontWeight: selectedAroma === aroma ? 600 : 400,
                            fontSize: '0.84rem',
                            cursor: 'pointer'
                          }}
                        >
                          {aroma}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {tamanosList.length > 0 && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '0.45rem' }}>
                      Tamaño / Presentación: <span style={{ color: 'var(--primary-color)' }}>{selectedTamano}</span>
                    </label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                      {tamanosList.map(tamano => (
                        <button
                          type="button"
                          key={tamano}
                          onClick={() => setSelectedTamano(tamano)}
                          style={{
                            padding: '0.35rem 0.85rem',
                            borderRadius: '99px',
                            border: `1px solid ${selectedTamano === tamano ? 'var(--primary-color)' : '#d1d5db'}`,
                            backgroundColor: selectedTamano === tamano ? '#fff7ed' : 'white',
                            color: selectedTamano === tamano ? '#c2410c' : '#374151',
                            fontWeight: selectedTamano === tamano ? 600 : 400,
                            fontSize: '0.84rem',
                            cursor: 'pointer'
                          }}
                        >
                          {tamano}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {liveSelected.tipoEntrega === 'bajo_pedido' ? (
                  <div style={{ padding: '1rem', backgroundColor: '#f3f4f6', borderRadius: '8px', borderLeft: '4px solid #8b5cf6', marginTop: '0.5rem' }}>
                    <p style={{ margin: 0, color: '#4b5563', fontSize: '0.9rem' }}>
                      <strong>⏱️ Producto bajo pedido:</strong> Este artículo se fabrica especialmente para ti o para eventos. 
                      El tiempo estimado de preparación es de <strong>{liveSelected.diasFabricacion || 10} días hábiles</strong>.
                    </p>
                  </div>
                ) : isTrackedStock(liveSelected) ? (
                  <div style={{ padding: '0.75rem 1rem', backgroundColor: out ? '#fee2e2' : (liveSelected.stock <= 5 ? '#fef3c7' : '#ecfdf5'), borderRadius: '8px', color: out ? '#991b1b' : (liveSelected.stock <= 5 ? '#92400e' : '#065f46'), fontSize: '0.9rem', fontWeight: 600 }}>
                    {out
                      ? '❌ Agotado temporalmente'
                      : liveSelected.stock <= 5
                        ? `🔥 ¡Últimas ${liveSelected.stock} ${liveSelected.stock === 1 ? 'unidad disponible' : 'unidades disponibles'}!`
                        : `✅ En stock (${liveSelected.stock} unidades disponibles)`}
                  </div>
                ) : null}

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: 'auto', flexWrap: 'wrap' }}>
                  <button 
                    className="btn-primary" 
                    onClick={() => {
                      if (!disabledBtn) {
                        addToCart(liveSelected, { aroma: selectedAroma, tamano: selectedTamano });
                        closeProductModal();
                      }
                    }} 
                    style={{ padding: '0.75rem 1.4rem', fontSize: '0.95rem', opacity: disabledBtn ? 0.5 : 1, cursor: disabledBtn ? 'not-allowed' : 'pointer' }}
                    disabled={disabledBtn}
                  >
                    {storeConfig.vacationMode ? 'Pausado' : (out ? 'Agotado' : 'Añadir al carrito')}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(liveSelected)}
                    aria-label={fav ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.7rem 1rem',
                      borderRadius: '99px',
                      border: `1px solid ${fav ? '#fda4af' : '#e5e7eb'}`,
                      backgroundColor: fav ? '#fff1f2' : 'white',
                      color: fav ? '#e11d48' : '#374151',
                      fontWeight: 600,
                      fontSize: '0.88rem',
                      cursor: 'pointer'
                    }}
                  >
                    <HeartIcon filled={fav} size={18} />
                    {fav ? 'Guardada' : 'Favorito'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareProduct(liveSelected)}
                    aria-label="Compartir producto"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.7rem 1rem',
                      borderRadius: '99px',
                      border: '1px solid #e5e7eb',
                      backgroundColor: 'white',
                      color: '#374151',
                      fontWeight: 600,
                      fontSize: '0.88rem',
                      cursor: 'pointer'
                    }}
                  >
                    <ShareIcon size={16} />
                    Compartir
                  </button>
                </div>
              </div>
            </div>
            
            {/* Related Products ("También te puede gustar") */}
            {(() => {
              const related = baseItems
                .filter(p => String(p.id) !== String(liveSelected.id) && !isOutOfStock(p))
                .sort((a, b) => {
                  const aSame = (a.categoria || '') === (liveSelected.categoria || '') ? 1 : 0;
                  const bSame = (b.categoria || '') === (liveSelected.categoria || '') ? 1 : 0;
                  return bSame - aSame;
                })
                .slice(0, 3);
              if (related.length === 0) return null;
              return (
                <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: '1.25rem', width: '100%' }}>
                  <h3 style={{ fontSize: '1.15rem', color: '#1f2937', margin: '0 0 0.85rem 0' }}>También te puede gustar</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
                    {related.map(rel => (
                      <div
                        key={rel.id}
                        onClick={() => openProductModal(rel)}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.5rem', border: '1px solid #f3f4f6', borderRadius: '10px', cursor: 'pointer', backgroundColor: '#faf8f6' }}
                      >
                        <img
                          src={rel.image || rel.imageUrl || `https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=100&sig=${rel.id}`}
                          alt={rel.nombre}
                          style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1f2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{rel.nombre}</div>
                          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary-color)' }}>${parseFloat(rel.precio).toLocaleString('es-CO')}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Reviews Section */}
            <div style={{ marginTop: '2rem', borderTop: '1px solid #e5e7eb', paddingTop: '1.5rem', width: '100%' }}>
              <h3 style={{ fontSize: '1.5rem', color: '#1f2937', marginBottom: '1rem' }}>Reseñas de Clientes</h3>
              
              {/* Form to submit review */}
              <form onSubmit={handleSubmitReview} style={{ backgroundColor: '#f9fafb', padding: '1.5rem', borderRadius: '12px', marginBottom: '2rem' }}>
                <h4 style={{ margin: '0 0 1rem 0', color: '#374151' }}>{user ? 'Deja tu reseña' : 'Inicia sesión para dejar una reseña'}</h4>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                  <span style={{ fontSize: '0.9rem', color: '#6b7280', fontWeight: 'bold' }}>Tu calificación:</span>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button type="button" key={star} onClick={() => setReviewRating(star)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                      <StarIcon size={24} filled={star <= reviewRating} />
                    </button>
                  ))}
                </div>
                <textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  maxLength={1000}
                  placeholder="¿Qué te pareció esta vela? Cuéntanos sobre su aroma, duración..."
                  style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #d1d5db', minHeight: '100px', resize: 'vertical', marginBottom: '1rem', fontFamily: 'inherit', fontSize: '0.9rem' }}
                  required
                ></textarea>
                <button type="submit" className="btn-primary" disabled={submittingReview} style={{ padding: '0.75rem 1.5rem', opacity: submittingReview ? 0.7 : 1 }}>
                  {submittingReview ? 'Publicando...' : 'Publicar Reseña'}
                </button>
              </form>

              {/* List of reviews */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {productReviews.length === 0 ? (
                  <p style={{ color: '#6b7280', fontStyle: 'italic', margin: 0 }}>Aún no hay reseñas para este producto. ¡Sé el primero en opinar!</p>
                ) : (
                  productReviews.map(review => (
                    <div key={review.id} style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                        {review.userPhoto ? (
                          <img src={review.userPhoto} alt={review.userName} style={{ width: '40px', height: '40px', borderRadius: '50%' }} />
                        ) : (
                          <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', fontWeight: 'bold' }}>
                            {(review.userName || 'U').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p style={{ margin: 0, fontWeight: 'bold', color: '#374151' }}>{review.userName || 'Usuario'}</p>
                          <div style={{ display: 'flex', gap: '2px', marginTop: '2px' }}>
                            {[1, 2, 3, 4, 5].map(star => (
                              <StarIcon key={star} size={12} filled={star <= review.rating} />
                            ))}
                          </div>
                        </div>
                      </div>
                      <p style={{ margin: '0.5rem 0 0 0', color: '#4b5563', fontSize: '0.95rem', lineHeight: '1.5' }}>{review.text}</p>
                      <small style={{ color: '#9ca3af', fontSize: '0.8rem', marginTop: '0.5rem', display: 'block' }}>
                        {toDateSafe(review.fecha)?.toLocaleDateString('es-CO') || ''}
                      </small>
                    </div>
                  ))
                )}
              </div>
            </div>

          </motion.div>
        </motion.div>
        );
      })()}
      </AnimatePresence>

      <main>
        <div className="hero-wrapper">
          <section className="hero">
            <div className="hero-content">
              <h1>Ambientes Cálidos,<br/>Naturalmente<br/>Radiantes.</h1>
              <p>Velas aromáticas formuladas cuidadosamente con ingredientes limpios y cera de soja para nutrir, iluminar y restaurar tu espacio, todos los días.</p>
              <button 
                className="hero-btn"
                onClick={() => document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Explorar Productos <ArrowRightIcon />
              </button>
            </div>
            <div className="hero-image-container">
              <img 
                src={heroImages[currentHeroImage]} 
                alt="Aesthetic interior with candle light" 
                className="hero-image"
                style={{ transition: 'all 0.5s ease-in-out' }}
              />
            </div>
            <div className="carousel-indicators">
              {heroImages.map((_, index) => (
                <div 
                  key={index} 
                  className={`indicator ${currentHeroImage === index ? 'active' : ''}`}
                  onClick={() => setCurrentHeroImage(index)}
                  style={{ cursor: 'pointer' }}
                ></div>
              ))}
            </div>
          </section>
        </div>

        <section id="products-section" className="products-section">
          <div className="section-header">
            <h2>Creaciones</h2>
            <div className="subtitle">Esenciales</div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem', padding: '0 1rem' }}>
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: '0.5rem 1.25rem',
                  borderRadius: '99px',
                  border: cat === selectedCategory ? 'none' : '1px solid var(--border-color)',
                  backgroundColor: cat === selectedCategory ? 'var(--primary-color)' : 'white',
                  color: cat === selectedCategory ? 'white' : 'var(--text-main)',
                  fontWeight: cat === selectedCategory ? 'bold' : 'normal',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  boxShadow: cat === selectedCategory ? '0 4px 6px rgba(0,0,0,0.1)' : 'none'
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '2rem', padding: '0 1rem' }}>
            <select
              aria-label="Ordenar productos"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{ padding: '0.45rem 0.9rem', borderRadius: '99px', border: '1px solid var(--border-color)', backgroundColor: 'white', color: 'var(--text-main)', fontSize: '0.85rem', cursor: 'pointer' }}
            >
              <option value="featured">Ordenar: Destacados</option>
              <option value="price_asc">Precio: Menor a mayor</option>
              <option value="price_desc">Precio: Mayor a menor</option>
            </select>
            <button
              type="button"
              onClick={() => setOnlyAvailable(prev => !prev)}
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: '99px',
                border: `1px solid ${onlyAvailable ? '#10b981' : 'var(--border-color)'}`,
                backgroundColor: onlyAvailable ? '#ecfdf5' : 'white',
                color: onlyAvailable ? '#047857' : 'var(--text-main)',
                fontSize: '0.85rem',
                fontWeight: onlyAvailable ? 600 : 400,
                cursor: 'pointer'
              }}
            >
              {onlyAvailable ? '✓ Solo disponibles' : 'Solo disponibles'}
            </button>
            <button
              type="button"
              onClick={() => setOnlyOffers(prev => !prev)}
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: '99px',
                border: `1px solid ${onlyOffers ? '#f97316' : 'var(--border-color)'}`,
                backgroundColor: onlyOffers ? '#fff7ed' : 'white',
                color: onlyOffers ? '#c2410c' : 'var(--text-main)',
                fontSize: '0.85rem',
                fontWeight: onlyOffers ? 600 : 400,
                cursor: 'pointer'
              }}
            >
              {onlyOffers ? '✓ En oferta' : 'En oferta'}
            </button>
            {(favoriteProducts.length > 0 || onlyFavorites) && (
              <button
                type="button"
                onClick={() => setOnlyFavorites(prev => !prev)}
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: '99px',
                  border: `1px solid ${onlyFavorites ? '#e11d48' : 'var(--border-color)'}`,
                  backgroundColor: onlyFavorites ? '#fff1f2' : 'white',
                  color: onlyFavorites ? '#e11d48' : 'var(--text-main)',
                  fontSize: '0.85rem',
                  fontWeight: onlyFavorites ? 600 : 400,
                  cursor: 'pointer'
                }}
              >
                {onlyFavorites ? `♥ Favoritos (${favoriteProducts.length})` : `♡ Favoritos (${favoriteProducts.length})`}
              </button>
            )}
          </div>
          
          {loading ? (
            <div style={{textAlign: 'center', padding: '2rem'}}>Cargando...</div>
          ) : itemsToDisplay.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#6b7280' }}>
              <p style={{ marginBottom: '1rem' }}>No hay velas que coincidan con los filtros seleccionados.</p>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setSelectedCategory('Todas');
                  setOnlyAvailable(false);
                  setOnlyOffers(false);
                  setOnlyFavorites(false);
                  setSortBy('featured');
                  setSearchQuery('');
                }}
              >
                Limpiar filtros
              </button>
            </div>
          ) : (
            <motion.div 
              className="products-grid"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: "some" }}
              variants={{
                hidden: { opacity: 0 },
                visible: {
                  opacity: 1,
                  transition: {
                    staggerChildren: 0.04
                  }
                }
              }}
            >
              {itemsToDisplay.map((item, index) => {
                const outOfStock = isOutOfStock(item);
                const lowStock = isTrackedStock(item) && item.stock > 0 && item.stock <= 5;
                return (
                <motion.div 
                  key={item.id || index} 
                  className="product-card"
                  style={{ opacity: outOfStock ? 0.78 : 1 }}
                  variants={{
                    hidden: { y: 20, opacity: 0 },
                    visible: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 100 } }
                  }}
                  whileHover={{ y: -5, boxShadow: "0 10px 20px rgba(0,0,0,0.1)" }}
                >
                  <div className="product-image-wrapper" onClick={() => openProductModal(item)} style={{cursor: 'pointer', position: 'relative'}}>
                    <button
                      type="button"
                      aria-label={isFavorite(item.id) ? `Quitar ${item.nombre} de favoritos` : `Guardar ${item.nombre} en favoritos`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(item);
                      }}
                      style={{
                        position: 'absolute',
                        top: '12px',
                        right: '12px',
                        zIndex: 5,
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        border: 'none',
                        backgroundColor: 'rgba(255, 255, 255, 0.92)',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: '#4b5563'
                      }}
                    >
                      <HeartIcon filled={isFavorite(item.id)} size={18} />
                    </button>
                    <div className="badges">
                      {outOfStock ? (
                        <span className="badge" style={{ backgroundColor: '#dc2626', color: 'white' }}>Agotado</span>
                      ) : lowStock ? (
                        <span className="badge" style={{ backgroundColor: '#f59e0b', color: 'white' }}>¡Últimas {item.stock}!</span>
                      ) : (
                        <span className="badge">Más vendido</span>
                      )}
                      {getPromoBadgeLabel(item) && (
                        <span className="badge badge-discount">{getPromoBadgeLabel(item)}</span>
                      )}
                      {item.tipoEntrega === 'bajo_pedido' && (
                        <span className="badge" style={{ backgroundColor: '#8b5cf6', color: 'white' }}>Bajo Pedido ({item.diasFabricacion || 10} días)</span>
                      )}
                    </div>
                    <motion.img 
                      whileHover={{ scale: 1.05 }}
                      transition={{ duration: 0.3 }}
                      src={item.image || item.imageUrl || `https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=600&sig=${item.id}`} 
                      alt={item.nombre} 
                      style={{ filter: outOfStock ? 'grayscale(40%)' : 'none' }}
                    />
                  </div>
                  <div className="product-info">
                    <h3 className="product-title">{item.nombre}</h3>
                    {(() => {
                      const summary = reviewsSummary[String(item.id)];
                      const count = summary ? summary.count : (item.numReviews || 0);
                      const avg = summary ? summary.average : (item.rating || 0);
                      return (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', marginTop: '0.25rem', marginBottom: '0.5rem' }}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <StarIcon key={star} size={14} filled={count > 0 && star <= Math.round(avg)} />
                          ))}
                          <span style={{ fontSize: '0.8rem', color: '#6b7280', marginLeft: '0.25rem' }}>
                            {count > 0 ? `${avg} (${count})` : 'Sin reseñas'}
                          </span>
                        </div>
                      );
                    })()}
                    <p className="product-desc">{item.descripcion}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem' }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <p className="product-price" style={{ margin: 0 }}>${parseFloat(item.precio).toLocaleString('es-CO')}</p>
                        {getCompareAtPrice(item) && (
                          <span style={{ fontSize: '0.82rem', color: '#9ca3af', textDecoration: 'line-through' }}>
                            ${getCompareAtPrice(item).toLocaleString('es-CO')}
                          </span>
                        )}
                      </div>
                      <motion.button 
                        whileHover={outOfStock ? undefined : { scale: 1.05 }}
                        whileTap={outOfStock ? undefined : { scale: 0.95 }}
                        disabled={outOfStock || storeConfig.vacationMode}
                        className="btn-primary"
                        onClick={() => hasProductVariants(item) ? openProductModal(item) : addToCart(item)}
                        style={{ padding: '0.4rem 1rem', fontSize: '0.85rem', opacity: (outOfStock || storeConfig.vacationMode) ? 0.5 : 1, cursor: (outOfStock || storeConfig.vacationMode) ? 'not-allowed' : 'pointer' }}
                      >
                        {outOfStock ? 'Agotado' : (hasProductVariants(item) ? 'Elegir' : 'Añadir')}
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              );
              })}
            </motion.div>
          )}
        </section>

        {recentlyViewedProducts.length > 0 && (
          <section style={{ maxWidth: '1200px', margin: '3rem auto 0 auto', padding: '0 2rem' }}>
            <h3 style={{ fontSize: '1.5rem', fontFamily: 'serif', color: '#1f2937', marginBottom: '1.25rem', textAlign: 'center' }}>
              Vistos Recientemente
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
              {recentlyViewedProducts.map(item => (
                <div
                  key={item.id}
                  onClick={() => openProductModal(item)}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', padding: '0.75rem', backgroundColor: 'white', border: '1px solid var(--border-color)', borderRadius: '12px', cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}
                >
                  <img
                    src={item.image || item.imageUrl || `https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=120&sig=${item.id}`}
                    alt={item.nombre}
                    style={{ width: '58px', height: '58px', borderRadius: '10px', objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem', color: '#1f2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.nombre}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--primary-color)', marginTop: '0.2rem' }}>
                      ${parseFloat(item.precio).toLocaleString('es-CO')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section id="faq-section" style={{ maxWidth: '820px', margin: '4rem auto 0 auto', padding: '0 1.5rem' }}>
          <h2 style={{ fontSize: '2.1rem', fontFamily: 'serif', color: '#1f2937', textAlign: 'center', marginBottom: '0.5rem' }}>
            Cuidado de tus Velas y Preguntas Frecuentes
          </h2>
          <p style={{ textAlign: 'center', color: '#6b7280', marginBottom: '2rem', fontSize: '0.95rem' }}>
            Consejos para aprovechar al máximo cada vela y respuestas rápidas sobre envíos y pagos.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {[
              {
                q: '🕯️ ¿Cómo hacer que mi vela de cera de soja dure más tiempo?',
                a: 'En el primer encendido, deja que la cera se derrita por completo hasta los bordes del envase (aprox. 2 a 3 horas) para evitar el efecto túnel. Recorta la mecha a 5 mm antes de cada uso y evita corrientes de aire.'
              },
              {
                q: '🚚 ¿Cuánto tarda mi pedido y cuánto cuesta el envío?',
                a: (() => {
                  const shipCost = Math.max(0, Math.round(parseFiniteNumber(storeConfig.shippingBogota, 7000)));
                  const freeAt = Math.max(0, Math.round(parseFiniteNumber(storeConfig.shippingFreeThreshold, 50000)));
                  const bogotaCopy = shipCost === 0
                    ? 'En Bogotá y la Sabana el envío es GRATIS'
                    : (freeAt > 0
                      ? `En Bogotá y la Sabana el envío cuesta $${formatCOP(shipCost)} y es GRATIS en compras desde $${formatCOP(freeAt)}`
                      : `En Bogotá y la Sabana el envío cuesta $${formatCOP(shipCost)}`);
                  return `${bogotaCopy}. Para el resto del país enviamos por transportadora con flete contra entrega (2 a 10 días hábiles).`;
                })()
              },
              {
                q: '💳 ¿Qué métodos de pago aceptan?',
                a: 'Aceptamos Nequi, Daviplata, Transferencia Bancaria / Bre-B y Contra Entrega en Bogotá y Sabana. Puedes adjuntar tu comprobante directamente al hacer el pedido o desde la sección "Mis Pedidos".'
              },
              {
                q: '🎉 ¿Hacen velas personalizadas para bodas, cumpleaños o empresas?',
                a: '¡Sí! Personalizamos aromas, colores y etiquetas desde 10 unidades. Usa el botón "Cotizar Evento" en el menú superior y te enviaremos una propuesta a tu WhatsApp.'
              }
            ].map((item, idx) => (
              <details key={idx} style={{ backgroundColor: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '1rem 1.25rem' }}>
                <summary style={{ fontWeight: 600, color: '#1f2937', cursor: 'pointer', listStyle: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>{item.q}</span>
                  <span style={{ color: 'var(--primary-color)', fontWeight: 700, marginLeft: '0.5rem' }}>+</span>
                </summary>
                <p style={{ margin: '0.75rem 0 0 0', color: '#4b5563', fontSize: '0.92rem', lineHeight: 1.65 }}>
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        <section id="nosotros-section" style={{ padding: '4rem 2rem', backgroundColor: '#f9fafb', textAlign: 'center', marginTop: '4rem' }}>
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '2.5rem', fontFamily: 'serif', color: '#1f2937', marginBottom: '1.5rem' }}>Nuestra Historia</h2>
            <p style={{ fontSize: '1.1rem', color: '#4b5563', lineHeight: '1.8', marginBottom: '2rem' }}>
              En <strong>Velitas Vanesa</strong>, creemos en el poder transformador de los aromas y la luz cálida. Nuestras velas son creadas a mano con cera de soja 100% natural y fragancias exclusivas, pensando en brindarte momentos de paz, calidez y bienestar en tu hogar.
            </p>
            
            <h3 style={{ fontSize: '1.8rem', fontFamily: 'serif', color: '#1f2937', margin: '3rem 0 1.5rem 0' }}>Contáctanos</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem' }}>
              <div style={{ padding: '1.5rem', backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                <h4 style={{ color: 'var(--primary-color)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>📍 Dirección</h4>
                <p style={{ fontSize: '0.95rem', color: '#6b7280', margin: 0 }}>Transversal 73 G Bis A #73 B Sur-23<br/>Bogotá, Colombia</p>
              </div>
              <div style={{ padding: '1.5rem', backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                <h4 style={{ color: 'var(--primary-color)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>📞 Contacto</h4>
                <p style={{ fontSize: '0.95rem', color: '#6b7280', margin: 0 }}>
                  <a href={`https://wa.me/${whatsappClean}`} target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>{storeConfig.whatsappNumber}</a><br/>
                  <a href={`mailto:${storeConfig.contactEmail}`} style={{ color: 'inherit', textDecoration: 'none' }}>{storeConfig.contactEmail}</a>
                </p>
              </div>
              <div style={{ padding: '1.5rem', backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                <h4 style={{ color: 'var(--primary-color)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>✨ Redes Sociales</h4>
                <p style={{ fontSize: '0.95rem', color: '#6b7280', margin: 0 }}>
                  <a href={storeConfig.instagramUrl} target="_blank" rel="noreferrer" style={{ color: '#4b5563', textDecoration: 'none', display: 'block', marginBottom: '0.2rem' }}>Instagram</a>
                </p>
              </div>
            </div>
          </div>
        </section>

        <footer style={{ backgroundColor: '#1f2937', color: 'white', padding: '3rem 2rem', textAlign: 'center' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <h3 style={{ fontFamily: 'serif', fontSize: '1.5rem', marginBottom: '1rem' }}>Velitas Vanesa</h3>
            <p style={{ color: '#9ca3af', fontSize: '0.9rem', marginBottom: '1.5rem' }}>Iluminando tus momentos más especiales.</p>
            {installPromptEvent && !isAppInstalled && (
              <div style={{ marginBottom: '1.75rem' }}>
                <button
                  type="button"
                  onClick={handleInstallApp}
                  style={{
                    backgroundColor: '#f97316',
                    color: 'white',
                    border: 'none',
                    borderRadius: '9999px',
                    padding: '0.65rem 1.4rem',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 4px 14px rgba(249, 115, 22, 0.35)'
                  }}
                >
                  📲 Instalar App de Velitas Vanesa
                </button>
              </div>
            )}
            <div style={{ borderTop: '1px solid #374151', paddingTop: '1.5rem', color: '#6b7280', fontSize: '0.85rem' }}>
              &copy; {new Date().getFullYear()} Velitas Vanesa. Todos los derechos reservados.
            </div>
          </div>
        </footer>

      </main>

      {/* Subtle Floating PWA Install Pill */}
      {installPromptEvent && !isAppInstalled && !installBannerDismissed && (
        <div
          style={{
            position: 'fixed',
            bottom: '22px',
            left: '20px',
            zIndex: 999,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: '#ffffff',
            border: '1px solid #fed7aa',
            borderRadius: '9999px',
            padding: '6px 10px 6px 14px',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.14)',
          }}
        >
          <button
            type="button"
            onClick={handleInstallApp}
            style={{
              background: 'none',
              border: 'none',
              color: '#c2410c',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              padding: '4px 2px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>📲</span>
            <span>Instalar App</span>
          </button>
          <button
            type="button"
            onClick={handleDismissInstallBanner}
            aria-label="Cerrar aviso de instalación"
            style={{
              background: '#f3f4f6',
              border: 'none',
              color: '#6b7280',
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.8rem',
              fontWeight: 700,
            }}
          >
            ✕
          </button>
        </div>
      )}
      
      {/* Floating WhatsApp Button */}
      <a 
        href={`https://wa.me/${whatsappClean}?text=Hola%20Velitas%20Vanesa,%20me%20gustar%C3%ADa%20hacer%20una%20consulta.`}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          backgroundColor: '#25D366',
          color: 'white',
          borderRadius: '50%',
          width: '60px',
          height: '60px',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
          zIndex: 1000,
          cursor: 'pointer',
          textDecoration: 'none'
        }}
        aria-label="Chat en WhatsApp"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="35" height="35" fill="currentColor" viewBox="0 0 16 16">
          <path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c-.003 1.396.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232z"/>
        </svg>
      </a>
    </div>
  );
}

export default Store;
