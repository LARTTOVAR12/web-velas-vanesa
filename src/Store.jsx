import { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { collection, getDocs, addDoc, query, where, orderBy, limit, updateDoc, doc, getDoc, setDoc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { db, auth, googleProvider } from './firebase';
import { uploadImageToCloudinary, getResponsiveCloudinaryUrl } from './cloudinary';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { motion } from 'framer-motion';
import {
  SearchIcon,
  UserIcon,
  CartIcon,
  CloseIcon,
  StarIcon,
  MenuIcon,
  HeartIcon,
  ShareIcon
} from './components/StoreIcons';
import AccessibleModal from './components/AccessibleModal';
import HeroCarousel from './components/HeroCarousel';
import SeasonalEffects from './components/SeasonalEffects';
import SeasonalGiftsSection from './components/SeasonalGiftsSection';
import GiftCardEditor from './components/GiftCardEditor';
import CartUpsellBar from './components/CartUpsellBar';
import WhatsAppWidget from './components/WhatsAppWidget';
import AbandonedCartBanner from './components/AbandonedCartBanner';
import { resolveActiveSeasonTheme } from './utils/seasonThemes';

const LoginModal = lazy(() => import('./components/LoginModal'));
const FavoritesDrawer = lazy(() => import('./components/FavoritesDrawer'));
const CandleCareSection = lazy(() => import('./components/CandleCareSection'));
const ClubSignupSection = lazy(() => import('./components/ClubSignupSection'));
const FeaturedReviewsSection = lazy(() => import('./components/FeaturedReviewsSection'));
const QuoteModal = lazy(() => import('./components/QuoteModal'));
const OrdersModal = lazy(() => import('./components/OrdersModal'));
const TrackOrderModal = lazy(() => import('./components/TrackOrderModal'));
const LegalModal = lazy(() => import('./components/LegalModal'));
const GiftKitModal = lazy(() => import('./components/GiftKitModal'));
const CandleQuizModal = lazy(() => import('./components/CandleQuizModal'));
import {
  AROMA_FAMILIES,
  extractUniqueAromas,
  normalizeSearchText,
  productMatchesAromaFamily
} from './utils/aromaFamilies';
import {
  escapeHtml,
  parseFiniteNumber,
  formatCOP,
  toDateSafe,
  toIsoDateString,
  normalizeWhatsAppNumber,
  stripVariantSuffix,
  isVerifiedAdminUser,
  isTrackedStock,
  isOutOfStock,
  hasProductVariants,
  getCartItemKey,
  getProductVariantPrice,
  getProductPriceBounds,
  getVolumeDiscountInfo,
  getCompareAtPrice,
  getPromoBadgeLabel,
  getProductGallery,
  getTodayISO,
  PLACEHOLDER_PRODUCTS,
  updateDocumentSeo,
  syncFreeShippingInBanner
} from './utils/storeHelpers';
import {
  initAnalytics,
  trackViewItem,
  trackAddToCart,
  trackBeginCheckout,
  trackPurchase,
  trackLead
} from './utils/analytics';
import {
  isEmailJsConfigured,
  isValidRecipientEmail,
  sendOrderConfirmationEmail,
  sendAdminNewOrderEmail
} from './utils/emailService';
import { updateStoreJsonLd, updateProductJsonLd } from './utils/seo';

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
    try {
      localStorage.setItem('velas_cart', JSON.stringify(cart));
    } catch {
      // ignore storage quota/privacy errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('velas_favorites', JSON.stringify(favorites));
    } catch {
      // ignore storage quota/privacy errors
    }
  }, [favorites]);

  useEffect(() => {
    let alreadyShown = false;
    try {
      alreadyShown = Boolean(sessionStorage.getItem('cart_reminder_shown'));
    } catch {
      alreadyShown = true;
    }
    if (cart.length > 0 && !alreadyShown) {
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
      try {
        sessionStorage.setItem('cart_reminder_shown', 'true');
      } catch {
        // ignore storage errors
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [showCart, setShowCart] = useState(false);
  const [checkoutData, setCheckoutData] = useState(() => {
    const defaults = { nombre: '', email: '', telefono: '', direccion: '', ubicacion: 'bogota', metodoPago: 'Nequi', notaPedido: '' };
    try {
      const saved = JSON.parse(localStorage.getItem('velas_checkout_profile') || 'null');
      if (saved && typeof saved === 'object') {
        return {
          ...defaults,
          nombre: saved.nombre || '',
          email: saved.email || '',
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
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const userMenuRef = useRef(null);
  const searchBoxRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setShowSearch(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setShowUserMenu(false);
        setShowSearch(false);
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);
  const [sortBy, setSortBy] = useState('featured'); // 'featured' | 'price_asc' | 'price_desc'
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [onlyOffers, setOnlyOffers] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selectedAromaFamily, setSelectedAromaFamily] = useState('todas');
  const [selectedAromaFilter, setSelectedAromaFilter] = useState('todos');
  
  const [productReviews, setProductReviews] = useState([]);
  const [reviewsSummary, setReviewsSummary] = useState({});
  const [featuredReviewsData, setFeaturedReviewsData] = useState({ items: [], totalCount: 0, overallAverage: 0 });
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [submittingReview, setSubmittingReview] = useState(false);
  
  // Custom Quote State
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [quoteData, setQuoteData] = useState({ nombre: '', email: '', telefono: '', tipoEvento: 'Boda', fechaEvento: '', cantidad: '', detalles: '' });
  const [isSubmittingQuote, setIsSubmittingQuote] = useState(false);

  // Gift Kit Builder State
  const [showKitModal, setShowKitModal] = useState(false);
  const [kitInitialSize, setKitInitialSize] = useState(3);
  const [showQuizModal, setShowQuizModal] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('velas_dark_mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('velas_dark_mode', darkMode ? 'true' : 'false');
    } catch {
      // ignore storage errors
    }
    document.body.classList.toggle('store-dark-body', darkMode);
    return () => {
      document.body.classList.remove('store-dark-body');
    };
  }, [darkMode]);
  const [giftCardEnabled, setGiftCardEnabled] = useState(false);
  const [giftCardData, setGiftCardData] = useState({
    estilo: 'clasica',
    para: '',
    de: '',
    mensaje: ''
  });
  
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
    nequiQrUrl: '',
    daviplataQrUrl: '',
    bankAccountInfo: '',
    specialNoticeEnabled: false,
    specialNoticeText: '',
    specialNoticeType: 'info',
    volumeDiscountEnabled: false,
    volumeTiers: [],
    gaMeasurementId: '',
    metaPixelId: '',
    emailjsEnabled: false,
    emailjsServiceId: '',
    emailjsPublicKey: '',
    emailjsOrderTemplateId: '',
    emailjsShippingTemplateId: '',
    emailjsNotifyAdmin: true,
    clubEnabled: true,
    clubTitle: 'Únete al Club Velitas Vanesa',
    clubSubtitle: 'Recibe lanzamientos exclusivos, fechas especiales y beneficios en tus próximas compras.',
    clubWelcomeCoupon: '',
    seasonTheme: 'clasica',
    seasonEffectsEnabled: true,
    seasonStartDate: '',
    seasonEndDate: '',
    seasonCountdownEnabled: false,
    seasonCountdownDate: '',
    seasonCountdownLabel: ''
  });

  const [legalModalSection, setLegalModalSection] = useState(null);
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [restockForm, setRestockForm] = useState({ nombre: '', contacto: '' });
  const [submittingRestock, setSubmittingRestock] = useState(false);
  const [restockSentProductId, setRestockSentProductId] = useState(null);
  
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
    const initialAroma = Array.isArray(selectedProduct?.aromas) && selectedProduct.aromas.length > 0 ? selectedProduct.aromas[0] : '';
    const initialTamano = Array.isArray(selectedProduct?.tamanos) && selectedProduct.tamanos.length > 0 ? selectedProduct.tamanos[0] : '';
    setSelectedAroma(initialAroma);
    setSelectedTamano(initialTamano);
    setRestockSentProductId(null);
    updateDocumentSeo(selectedProduct);

    if (selectedProduct && selectedProductId) {
      trackViewItem(selectedProduct, getProductVariantPrice(selectedProduct, initialTamano));
    }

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

  // Mantener JSON-LD de producto sincronizado cuando llegan los ratings (acceso directo /producto/:id)
  useEffect(() => {
    if (selectedProduct && selectedProductId) {
      const summary = reviewsSummary[selectedProductId];
      updateProductJsonLd(
        selectedProduct,
        summary ? { avg: summary.average, count: summary.count } : null
      );
    } else {
      updateProductJsonLd(null);
    }
  }, [selectedProduct, selectedProductId, reviewsSummary]);

  const [heroImages, setHeroImages] = useState([]);
  const [bannersLoaded, setBannersLoaded] = useState(false);

  const productsById = useMemo(() => {
    const map = new Map();
    for (const p of productos) {
      map.set(String(p.id), p);
    }
    return map;
  }, [productos]);

  const cartTotalUnits = useMemo(
    () => cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    [cart]
  );

  const cartSubtotal = useMemo(() => {
    return Math.round(cart.reduce((sum, item) => {
      const live = productsById.get(String(item.id));
      const unitPrice = getProductVariantPrice(live || item, item.selectedTamano);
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

  const volumeDiscountInfo = useMemo(
    () => getVolumeDiscountInfo(cartTotalUnits, cartSubtotal, storeConfig),
    [cartTotalUnits, cartSubtotal, storeConfig]
  );

  const couponDiscountAmount = useMemo(() => {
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

  const discountAmount = Math.min(cartSubtotal, volumeDiscountInfo.discountAmount + couponDiscountAmount);
  const cartTotal = Math.max(0, Math.round(cartSubtotal + cartShipping - discountAmount));
  const whatsappClean = normalizeWhatsAppNumber(storeConfig.whatsappNumber);

  const faqItems = useMemo(() => {
    const shipCost = Math.max(0, Math.round(parseFiniteNumber(storeConfig.shippingBogota, 7000)));
    const freeAt = Math.max(0, Math.round(parseFiniteNumber(storeConfig.shippingFreeThreshold, 50000)));
    const bogotaCopy = shipCost === 0
      ? 'En Bogotá y la Sabana el envío es GRATIS'
      : (freeAt > 0
        ? `En Bogotá y la Sabana el envío cuesta $${formatCOP(shipCost)} y es GRATIS en compras desde $${formatCOP(freeAt)}`
        : `En Bogotá y la Sabana el envío cuesta $${formatCOP(shipCost)}`);
    return [
      {
        q: '🕯️ ¿Cómo hacer que mi vela de cera de soja dure más tiempo?',
        a: 'En el primer encendido, deja que la cera se derrita por completo hasta los bordes del envase (aprox. 2 a 3 horas) para evitar el efecto túnel. Recorta la mecha a 5 mm antes de cada uso y evita corrientes de aire.'
      },
      {
        q: '🚚 ¿Cuánto tarda mi pedido y cuánto cuesta el envío?',
        a: `${bogotaCopy}. Para el resto del país enviamos por transportadora con flete contra entrega (2 a 10 días hábiles).`
      },
      {
        q: '💳 ¿Qué métodos de pago aceptan?',
        a: 'Aceptamos Nequi, Daviplata, Transferencia Bancaria / Bre-B y Contra Entrega en Bogotá y Sabana. Puedes adjuntar tu comprobante directamente al hacer el pedido o desde la sección "Mis Pedidos".'
      },
      {
        q: '🎉 ¿Hacen velas personalizadas para bodas, cumpleaños o empresas?',
        a: '¡Sí! Personalizamos aromas, colores y etiquetas desde 10 unidades. Usa el botón "Cotizar Evento" en el menú superior y te enviaremos una propuesta a tu WhatsApp.'
      }
    ];
  }, [storeConfig.shippingBogota, storeConfig.shippingFreeThreshold]);

  useEffect(() => {
    initAnalytics({
      gaMeasurementId: storeConfig.gaMeasurementId,
      metaPixelId: storeConfig.metaPixelId
    });
  }, [storeConfig.gaMeasurementId, storeConfig.metaPixelId]);

  useEffect(() => {
    updateStoreJsonLd({ storeSettings: storeConfig, faqItems });
  }, [storeConfig, faqItems]);

  useEffect(() => {
    if (showCart && cart.length > 0) {
      trackBeginCheckout(cartTotal, cartTotalUnits);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCart]);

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
        // Limitar lecturas en carga inicial para proteger cuota Spark y rendimiento móvil
        const reviewsQuery = query(collection(db, "resenas"), orderBy("fecha", "desc"), limit(120));
        const reviewsSnapshot = await getDocs(reviewsQuery);
        const summary = {};
        const allReviews = [];
        let totalSum = 0;
        let totalCount = 0;
        reviewsSnapshot.docs.forEach(reviewDoc => {
          const data = reviewDoc.data();
          const pid = data.productId ? String(data.productId) : null;
          const ratingVal = Number(data.rating);
          if (!pid || Number.isNaN(ratingVal)) return;
          totalSum += ratingVal;
          totalCount += 1;
          if (!summary[pid]) {
            summary[pid] = { sum: 0, count: 0, average: 0 };
          }
          summary[pid].sum += ratingVal;
          summary[pid].count += 1;
          summary[pid].average = Number((summary[pid].sum / summary[pid].count).toFixed(1));

          const cleanText = String(data.text || '').trim();
          if (ratingVal >= 4 && cleanText.length >= 6) {
            allReviews.push({
              id: reviewDoc.id,
              productId: pid,
              rating: ratingVal,
              text: cleanText,
              userName: data.userName || 'Cliente',
              userPhoto: data.userPhoto || '',
              fecha: data.fecha || null
            });
          }
        });
        allReviews.sort((a, b) => {
          if (b.rating !== a.rating) return b.rating - a.rating;
          return (toDateSafe(b.fecha)?.getTime() || 0) - (toDateSafe(a.fecha)?.getTime() || 0);
        });
        setReviewsSummary(summary);
        setFeaturedReviewsData({
          items: allReviews.slice(0, 6),
          totalCount,
          overallAverage: totalCount > 0 ? Number((totalSum / totalCount).toFixed(1)) : 0
        });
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
      
      const urls = bannersData.map(b => b.url).filter(Boolean);
      setHeroImages(urls);
      setBannersLoaded(true);
    }, (error) => {
      console.error("Error fetching banners:", error);
      setBannersLoaded(true);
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
    const variantPrice = getProductVariantPrice(liveProduct, tamanoChoice);
    const itemKey = (aromaChoice || tamanoChoice)
      ? `${liveProduct.id}::${aromaChoice}::${tamanoChoice}`
      : String(liveProduct.id);

    const totalProductInCart = cart
      .filter(item => String(item.id) === String(liveProduct.id))
      .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    const maxAllowed = isTrackedStock(liveProduct) ? Math.min(liveProduct.stock, 50) : 50;
    if (totalProductInCart + 1 > maxAllowed) {
      Swal.fire({
        icon: 'warning',
        title: maxAllowed === 50 && (!isTrackedStock(liveProduct) || liveProduct.stock > 50) ? 'Límite por pedido alcanzado' : 'Stock máximo alcanzado',
        text: maxAllowed === 50 && (!isTrackedStock(liveProduct) || liveProduct.stock > 50)
          ? 'El máximo por pedido web es de 50 unidades por producto. Para pedidos mayores usa "Cotizar Evento".'
          : `Solo hay ${liveProduct.stock} ${liveProduct.stock === 1 ? 'unidad disponible' : 'unidades disponibles'} de ${liveProduct.nombre}.`,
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
            ? { ...item, ...liveProduct, precio: variantPrice, cartKey: itemKey, selectedAroma: aromaChoice, selectedTamano: tamanoChoice, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { ...liveProduct, precio: variantPrice, cartKey: itemKey, selectedAroma: aromaChoice, selectedTamano: tamanoChoice, quantity: 1 }];
    });

    trackAddToCart(liveProduct, variantPrice, 1);

    Swal.fire({
      icon: 'success',
      title: `${liveProduct.nombre} añadida al carrito`,
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 1800
    });
  };

  const openKitBuilder = (size = 3) => {
    if (storeConfig.vacationMode) {
      Swal.fire({
        icon: 'warning',
        title: 'Tienda en pausa',
        text: 'Por el momento no estamos recibiendo pedidos.',
        confirmButtonColor: '#f97316'
      });
      return;
    }
    setKitInitialSize(size);
    setShowKitModal(true);
  };

  const handleAddKitToCart = ({ items = [], kitLabel = 'Kit de Regalo', packaging = '', dedication = '' }) => {
    if (!Array.isArray(items) || items.length === 0) return;

    const nextCart = cart.map((item) => ({ ...item }));
    let addedCount = 0;

    for (const entry of items) {
      const liveProduct = getLiveProduct(entry.product) || entry.product;
      if (!liveProduct || isOutOfStock(liveProduct)) continue;

      const aromaChoice = entry.aroma ?? (Array.isArray(liveProduct.aromas) && liveProduct.aromas.length > 0 ? liveProduct.aromas[0] : '');
      const tamanoChoice = entry.tamano ?? (Array.isArray(liveProduct.tamanos) && liveProduct.tamanos.length > 0 ? liveProduct.tamanos[0] : '');
      const variantPrice = getProductVariantPrice(liveProduct, tamanoChoice);
      const itemKey = (aromaChoice || tamanoChoice)
        ? `${liveProduct.id}::${aromaChoice}::${tamanoChoice}`
        : String(liveProduct.id);

      const totalProductInCart = nextCart
        .filter((item) => String(item.id) === String(liveProduct.id))
        .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
      if (isTrackedStock(liveProduct) && totalProductInCart + 1 > liveProduct.stock) {
        continue;
      }

      const existingIdx = nextCart.findIndex((item) => getCartItemKey(item) === itemKey);
      if (existingIdx >= 0) {
        nextCart[existingIdx] = {
          ...nextCart[existingIdx],
          ...liveProduct,
          precio: variantPrice,
          cartKey: itemKey,
          selectedAroma: aromaChoice,
          selectedTamano: tamanoChoice,
          quantity: (Number(nextCart[existingIdx].quantity) || 1) + 1
        };
      } else {
        nextCart.push({
          ...liveProduct,
          precio: variantPrice,
          cartKey: itemKey,
          selectedAroma: aromaChoice,
          selectedTamano: tamanoChoice,
          quantity: 1
        });
      }
      trackAddToCart(liveProduct, variantPrice, 1);
      addedCount += 1;
    }

    if (addedCount === 0) {
      Swal.fire('Sin stock disponible', 'Las velas seleccionadas ya alcanzaron su límite de stock en el carrito.', 'warning');
      return;
    }

    setCart(nextCart);

    const kitNoteParts = [`🎁 ${kitLabel}`];
    if (packaging) kitNoteParts.push(packaging);
    const formattedKitNote = dedication
      ? `${kitNoteParts.join(' · ')} — Dedicatoria: "${dedication}"`
      : kitNoteParts.join(' · ');

    setCheckoutData((prev) => {
      const existing = String(prev.notaPedido || '').trim();
      const merged = existing ? `${existing} | ${formattedKitNote}` : formattedKitNote;
      return { ...prev, notaPedido: merged.slice(0, 500) };
    });

    setShowKitModal(false);
    setShowCart(true);

    Swal.fire({
      icon: 'success',
      title: `🎁 ${kitLabel} agregado al carrito`,
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 2400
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
        const couponExpiresIso = toIsoDateString(couponData.expiresAt);
        const usedCount = Number(couponData.usedCount || 0);

        if (!couponData.active) {
          setCouponError('Este cupón ya no está activo.');
          setAppliedCoupon(null);
        } else if (couponExpiresIso && couponExpiresIso < today) {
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
    if (!acceptedPolicies) {
      Swal.fire('Acepta las políticas', 'Por favor marca la casilla de Política de Privacidad y Términos y Condiciones para confirmar tu pedido.', 'warning');
      return;
    }

    const guestEmailRaw = !user ? String(checkoutData.email || '').trim().toLowerCase() : '';
    if (guestEmailRaw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmailRaw)) {
      Swal.fire('Correo inválido', 'Por favor revisa el formato de tu correo electrónico o déjalo vacío.', 'warning');
      return;
    }

    const clienteNombre = (user ? (user.displayName || 'Usuario') : checkoutData.nombre.trim()).slice(0, 150);
    const clienteEmail = user ? user.email : (guestEmailRaw || 'sin-email@velitas.com');
    const ubicacionFinal = checkoutData.ubicacion === 'nacional' ? 'nacional' : 'bogota';
    const validPaymentMethods = ['Nequi', 'Daviplata', 'Transferencia', 'Contra Entrega'];
    const metodoPagoFinal = validPaymentMethods.includes(checkoutData.metodoPago) ? checkoutData.metodoPago : 'Nequi';

    // Pre-validar disponibilidad y stock local antes de subir comprobante para evitar archivos huérfanos
    const preQtyById = {};
    for (const item of cart) {
      const liveProd = findLiveProduct(item.id);
      if (!liveProd) {
        Swal.fire('Producto no disponible', `"${item.nombre}" ya no está disponible en el catálogo. Quítalo del carrito para continuar.`, 'warning');
        return;
      }
      const pid = String(item.id);
      preQtyById[pid] = (preQtyById[pid] || 0) + (Number(item.quantity) || 1);
      if (preQtyById[pid] > 50) {
        Swal.fire('Límite superado', `El máximo por pedido para "${liveProd.nombre}" es de 50 unidades.`, 'warning');
        return;
      }
      if (isTrackedStock(liveProd) && preQtyById[pid] > liveProd.stock) {
        Swal.fire('Stock insuficiente', `Solo quedan ${liveProd.stock} unidades disponibles de "${liveProd.nombre}".`, 'warning');
        return;
      }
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
          const livePrice = Math.max(0, Math.round(getProductVariantPrice(prodData, item.tamano) || parseFiniteNumber(prodData?.precio, item.precio)));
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

        // Leer configuración autoritativa de tienda dentro de la transacción (envío + volumen)
        const configSnap = await transaction.get(doc(db, "storeConfig", "general"));
        const liveStoreConfig = configSnap.exists() ? { ...storeConfig, ...configSnap.data() } : storeConfig;

        const liveSubtotal = Math.round(sanitizedItems.reduce((sum, it) => sum + it.precio * it.quantity, 0));
        const liveUnitsCount = sanitizedItems.reduce((sum, it) => sum + it.quantity, 0);
        const freeThreshold = parseFiniteNumber(liveStoreConfig.shippingFreeThreshold, 50000);
        const baseShipping = Math.max(0, Math.round(parseFiniteNumber(liveStoreConfig.shippingBogota, 7000)));
        const liveShipping = ubicacionFinal === 'nacional'
          ? 0
          : (freeThreshold > 0 && liveSubtotal >= freeThreshold ? 0 : baseShipping);

        const liveVolumeInfo = getVolumeDiscountInfo(liveUnitsCount, liveSubtotal, liveStoreConfig);
        const liveVolumeDiscount = liveVolumeInfo.discountAmount;
        let liveCouponDiscount = 0;
        let appliedCodeFinal = '';

        if (appliedCoupon && appliedCoupon.id) {
          const couponRef = doc(db, "coupons", appliedCoupon.id);
          const couponSnap = await transaction.get(couponRef);
          if (!couponSnap.exists() || !couponSnap.data().active) {
            throw new Error(`El cupón "${appliedCoupon.code}" ya no está activo.`);
          }
          const liveCoupon = couponSnap.data();
          const today = getTodayISO();
          const liveExpiresIso = toIsoDateString(liveCoupon.expiresAt);
          const currentUsed = Math.floor(Number(liveCoupon.usedCount || 0));
          if (liveExpiresIso && liveExpiresIso < today) {
            throw new Error(`El cupón "${appliedCoupon.code}" ha expirado.`);
          }
          if (liveCoupon.maxUses && currentUsed >= Number(liveCoupon.maxUses)) {
            throw new Error(`El cupón "${appliedCoupon.code}" ya alcanzó su límite de usos.`);
          }
          const minPurchase = parseFiniteNumber(liveCoupon.minPurchase, 0);
          // Si el cliente redujo el carrito por debajo del mínimo, continuar sin aplicar el cupón
          if (minPurchase <= 0 || liveSubtotal >= minPurchase) {
            const couponVal = parseFiniteNumber(liveCoupon.value, 0);
            if (couponVal > 0) {
              const rawDiscount = liveCoupon.type === 'percentage'
                ? Math.round(liveSubtotal * (Math.min(100, couponVal) / 100))
                : Math.round(couponVal);
              liveCouponDiscount = Math.max(0, Math.min(rawDiscount, liveSubtotal));
            }
            if (liveCouponDiscount > 0) {
              appliedCodeFinal = String(liveCoupon.code || appliedCoupon.code || '').slice(0, 50);
              couponUpdate = { ref: couponRef, nextUsedCount: currentUsed + 1 };
            }
          }
        }

        const liveDiscount = Math.max(0, Math.min(liveSubtotal, liveVolumeDiscount + liveCouponDiscount));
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
          estado: 'Pendiente',
          politicasAceptadas: true
        };

        if (liveVolumeDiscount > 0) {
          pedidoData.descuentoVolumen = liveVolumeDiscount;
        }
        if (appliedCodeFinal && liveCouponDiscount > 0) {
          pedidoData.cupon = appliedCodeFinal;
        }
        if (checkoutData.notaPedido && checkoutData.notaPedido.trim()) {
          pedidoData.notaPedido = checkoutData.notaPedido.trim().slice(0, 500);
        }
        if (giftCardEnabled) {
          const cleanPara = String(giftCardData.para || '').trim().slice(0, 80);
          const cleanDe = String(giftCardData.de || '').trim().slice(0, 80);
          const cleanMsg = String(giftCardData.mensaje || '').trim().slice(0, 300);
          if (cleanPara || cleanDe || cleanMsg) {
            pedidoData.dedicatoria = {
              estilo: String(giftCardData.estilo || 'clasica').trim().slice(0, 30),
              para: cleanPara,
              de: cleanDe,
              mensaje: cleanMsg
            };
          }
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
      trackPurchase({ transactionId: docRef.id, value: total, shipping: costoEnvio, items: sanitizedItems });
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

      let customerEmailSent = false;

      if (isEmailJsConfigured(storeConfig)) {
        const emailOrderPayload = { ...pedidoData, estado: 'Pendiente' };
        const [customerMailRes, adminMailRes] = await Promise.all([
          sendOrderConfirmationEmail({
            config: storeConfig,
            orderId: docRef.id,
            orderData: emailOrderPayload,
            whatsappClean
          }),
          sendAdminNewOrderEmail({
            config: storeConfig,
            orderId: docRef.id,
            orderData: emailOrderPayload
          })
        ]);
        customerEmailSent = Boolean(customerMailRes?.ok);
        if (!customerMailRes?.ok && !customerMailRes?.skipped) {
          console.warn("No se pudo enviar correo de confirmación (EmailJS):", customerMailRes?.error);
        }
        if (!adminMailRes?.ok && !adminMailRes?.skipped) {
          console.warn("No se pudo enviar alerta al admin (EmailJS):", adminMailRes?.error);
        }
      } else {
        // Respaldo legacy en colección mail (requiere plan Blaze + Firebase Trigger Email)
        if (isValidRecipientEmail(clienteEmail) && user?.emailVerified && user.email === clienteEmail) {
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
        Método de pago: <strong>${escapeHtml(metodoPagoFinal)}</strong><br/>
        ${customerEmailSent ? `<div style="margin: 8px 0 4px; color: #166534; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 6px 10px; border-radius: 6px; font-size: 0.86em;">📧 Te enviamos la confirmación a <strong>${escapeHtml(clienteEmail)}</strong></div>` : '<br/>'}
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

      const variantPrice = getProductVariantPrice(liveProd, tamanoChoice);
      const existingIdx = nextCart.findIndex(c => getCartItemKey(c) === itemKey);
      if (existingIdx >= 0) {
        nextCart[existingIdx] = {
          ...nextCart[existingIdx],
          ...liveProd,
          precio: variantPrice,
          cartKey: itemKey,
          selectedAroma: aromaChoice,
          selectedTamano: tamanoChoice,
          quantity: (Number(nextCart[existingIdx].quantity) || 0) + qtyToAdd
        };
      } else {
        nextCart.push({
          ...liveProd,
          precio: variantPrice,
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
        fechaSolicitud: serverTimestamp(),
        estado: 'Pendiente'
      });
      Swal.fire('¡Solicitud enviada!', 'Hemos recibido tu solicitud. Nos pondremos en contacto contigo por WhatsApp muy pronto para detallar tu cotización.', 'success');
      trackLead('cotizacion_evento');
      setShowQuoteModal(false);
      setQuoteData({ nombre: '', email: '', telefono: '', tipoEvento: 'Boda', fechaEvento: '', cantidad: '', detalles: '' });
    } catch (error) {
      console.error("Error al enviar cotización:", error);
      Swal.fire('Error', 'Hubo un error al enviar tu solicitud.', 'error');
    } finally {
      setIsSubmittingQuote(false);
    }
  };

  const handleRestockAlertSubmit = async (e, product) => {
    e.preventDefault();
    if (!product?.id || submittingRestock) return;
    const cleanContact = restockForm.contacto.trim();
    const cleanName = restockForm.nombre.trim().slice(0, 150);
    if (cleanContact.length < 5) {
      Swal.fire('Dato incompleto', 'Ingresa tu número de WhatsApp o correo electrónico.', 'warning');
      return;
    }
    setSubmittingRestock(true);
    try {
      await addDoc(collection(db, "alertas_stock"), {
        productId: String(product.id),
        productNombre: String(product.nombre || 'Vela').slice(0, 200),
        nombre: cleanName,
        contacto: cleanContact.slice(0, 254),
        fecha: serverTimestamp(),
        atendido: false
      });
      trackLead('alerta_stock');
      setRestockSentProductId(String(product.id));
      setRestockForm({ nombre: '', contacto: '' });
      Swal.fire({
        icon: 'success',
        title: '¡Te avisaremos!',
        text: `Guardamos tu contacto para avisarte apenas "${product.nombre}" vuelva a estar disponible.`,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3200
      });
    } catch (error) {
      console.error("Error guardando alerta de stock:", error);
      Swal.fire('Error', 'No pudimos registrar tu solicitud. Intenta nuevamente.', 'error');
    } finally {
      setSubmittingRestock(false);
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

  const availableAromas = useMemo(() => extractUniqueAromas(baseItems), [baseItems]);

  const availableAromaFamilies = useMemo(() => {
    return AROMA_FAMILIES.filter((family) =>
      baseItems.some((item) => productMatchesAromaFamily(item, family.id))
    );
  }, [baseItems]);

  const activeAromaFamilyMeta = useMemo(
    () => AROMA_FAMILIES.find((f) => f.id === selectedAromaFamily) || null,
    [selectedAromaFamily]
  );

  const itemsToDisplay = useMemo(() => {
    const searchTerms = normalizeSearchText(searchQuery).split(' ').filter(t => t.trim());
    const normalizedSelectedAroma = selectedAromaFilter === 'todos' ? '' : normalizeSearchText(selectedAromaFilter);
    const filtered = baseItems.filter(item => {
      const itemCat = item.categoria || 'Sin Categoría';
      if (selectedCategory !== 'Todas' && itemCat !== selectedCategory) {
        return false;
      }
      if (selectedAromaFamily !== 'todas' && !productMatchesAromaFamily(item, selectedAromaFamily)) {
        return false;
      }
      if (normalizedSelectedAroma) {
        const itemAromas = Array.isArray(item.aromas) ? item.aromas.map(normalizeSearchText) : [];
        if (!itemAromas.includes(normalizedSelectedAroma)) {
          return false;
        }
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
      const aromasText = Array.isArray(item.aromas) ? item.aromas.join(' ') : '';
      const textToSearch = normalizeSearchText(`${item.nombre || ''} ${item.descripcion || ''} ${item.categoria || ''} ${aromasText}`);
      if (searchTerms.length === 0) return true;
      return searchTerms.every(term => textToSearch.includes(term));
    });

    if (sortBy === 'price_asc') {
      return [...filtered].sort((a, b) => getProductPriceBounds(a).minPrice - getProductPriceBounds(b).minPrice);
    }
    if (sortBy === 'price_desc') {
      return [...filtered].sort((a, b) => getProductPriceBounds(b).minPrice - getProductPriceBounds(a).minPrice);
    }
    return filtered;
  }, [baseItems, searchQuery, selectedCategory, selectedAromaFamily, selectedAromaFilter, onlyAvailable, onlyOffers, onlyFavorites, favorites, sortBy]);

  const { theme: activeSeasonTheme } = useMemo(
    () => resolveActiveSeasonTheme(storeConfig),
    [storeConfig]
  );

  return (
    <div className={`store-layout season-${activeSeasonTheme.id}${darkMode ? ' store-dark' : ''}`}>
      <SeasonalEffects
        themeId={activeSeasonTheme.id}
        enabled={storeConfig.seasonEffectsEnabled !== false}
      />
      <a href="#main-content" className="skip-link">Saltar al contenido principal</a>
      {storeConfig.topBannerText && (
        <div className="top-banner">
          {syncFreeShippingInBanner(storeConfig.topBannerText, storeConfig.shippingFreeThreshold)}
        </div>
      )}

      <header className="header">
        <Link to="/" className="logo-container">
          <img src="/logo.jpg" alt="Velitas Vanesa" width={40} height={40} className="logo-img" />
          <span>Velitas Vanesa</span>
        </Link>

        <nav aria-label="Principal" className={`nav-links ${isMobileMenuOpen ? 'mobile-open' : ''}`}>
          <a href="#main-content" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); setIsMobileMenuOpen(false); }}>Tienda</a>
          <a href="#products-section" onClick={(e) => { e.preventDefault(); document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' }); setIsMobileMenuOpen(false); }}>Catálogo</a>
          <button type="button" className="nav-action-btn" onClick={() => { openKitBuilder(3); setIsMobileMenuOpen(false); }} style={{ color: '#9a6234', fontWeight: 700 }}>🎁 Armar Kit</button>
          <button type="button" className="nav-action-btn" onClick={() => { setShowQuoteModal(true); setIsMobileMenuOpen(false); }} style={{ color: '#7c3aed', fontWeight: 700 }}>Cotizar Evento</button>
          <a href="#nosotros-section" onClick={(e) => { e.preventDefault(); document.getElementById('nosotros-section')?.scrollIntoView({ behavior: 'smooth' }); setIsMobileMenuOpen(false); }}>Nosotros</a>
          <button type="button" className="nav-action-btn" onClick={() => { setShowTrackModal(true); setIsMobileMenuOpen(false); }} style={{ color: 'var(--primary-color)', fontWeight: 700 }}>Rastrear Pedido</button>
        </nav>

        <div className="header-actions">
          <div className="header-icons">
          {showSearch ? (
            <div ref={searchBoxRef} className="header-search-wrap">
              <div className="header-search-pill">
                <input
                  type="text"
                  aria-label="Buscar velas por nombre, aroma o categoría"
                  placeholder="Buscar velas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="header-search-input"
                  autoFocus
                />
                <button type="button" aria-label="Cerrar buscador" onClick={() => { setShowSearch(false); setSearchQuery(''); }} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: '0.25rem', display: 'flex', alignItems: 'center', color: '#4b5563', flexShrink: 0 }}><CloseIcon /></button>
              </div>
              
              {searchQuery.trim().length > 0 && (
                <div className="header-search-dropdown">
                  {searchResults.length > 0 ? (
                    <div style={{ padding: '0.5rem' }}>
                      {searchResults.map(item => {
                        const outOfStock = isOutOfStock(item);
                        const hasVariants = hasProductVariants(item);
                        return (
                          <div
                            key={item.id}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', padding: '0.7rem', borderBottom: '1px solid #f3f4f6', cursor: 'pointer', opacity: outOfStock ? 0.65 : 1, transition: 'background-color 0.2s' }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                            onClick={() => {
                              openProductModal(item);
                              setSearchQuery('');
                              setShowSearch(false);
                            }}
                          >
                            <img src={getResponsiveCloudinaryUrl(item.image || item.imageUrl, 160) || '/logo.jpg'} alt={item.nombre} width={50} height={50} loading="lazy" style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '8px', flexShrink: 0 }} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <h4 style={{ margin: '0 0 0.2rem 0', fontSize: '0.9rem', color: '#1f2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.nombre}</h4>
                              <p style={{ margin: 0, fontSize: '0.85rem', color: outOfStock ? '#dc2626' : '#51443b', fontWeight: 'bold' }}>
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
                              style={{ backgroundColor: outOfStock ? '#9ca3af' : 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '50%', width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: outOfStock ? 'not-allowed' : 'pointer', flexShrink: 0, fontSize: '1.1rem' }}
                            >
                              +
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ padding: '1.5rem 1rem', textAlign: 'center', color: '#6b7280', fontSize: '0.9rem' }}>
                      No encontramos velas con ese nombre.
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <button className="icon-btn" aria-label="Buscar productos" onClick={() => setShowSearch(true)}><SearchIcon /></button>
          )}

          <button
            type="button"
            className="icon-btn theme-toggle-btn"
            aria-label={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            aria-pressed={darkMode}
            title={darkMode ? 'Modo claro' : 'Modo oscuro'}
            onClick={() => setDarkMode((prev) => !prev)}
          >
            {darkMode ? '☀️' : '🌙'}
          </button>
          
          {/* USER ICON / LOGIN LOGIC */}
          <div ref={userMenuRef} style={{ position: 'relative' }}>
            <button
              type="button"
              className="icon-btn"
              aria-label="Cuenta de usuario"
              aria-expanded={showUserMenu}
              aria-haspopup="menu"
              onClick={handleLoginClick}
            >
              {user && user.photoURL ? (
                 <img src={user.photoURL} alt={user.displayName || 'Usuario'} width={28} height={28} className="user-avatar" />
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

          <button type="button" className="icon-btn cart-btn" style={{ position: 'relative' }} aria-label="Abrir carrito de compras" onClick={() => setShowCart(true)}>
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
        <button
          type="button"
          className="mobile-menu-btn icon-btn"
          aria-label={isMobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
          aria-expanded={isMobileMenuOpen}
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>
    </header>

      {storeConfig.vacationMode && (
        <div role="status" style={{ backgroundColor: '#fee2e2', color: '#991b1b', padding: '1rem', textAlign: 'center', fontWeight: 'bold', borderBottom: '1px solid #f87171' }}>
          ⚠️ La tienda se encuentra en modo mantenimiento/vacaciones. No estamos recibiendo pedidos por el momento.
        </div>
      )}

      {!storeConfig.vacationMode && storeConfig.specialNoticeEnabled && storeConfig.specialNoticeText && (() => {
        const noticePalette = storeConfig.specialNoticeType === 'warning'
          ? { bg: '#fffbeb', color: '#92400e', border: '#fcd34d', icon: '📅' }
          : storeConfig.specialNoticeType === 'promo'
            ? { bg: '#ecfdf5', color: '#065f46', border: '#a7f3d0', icon: '✨' }
            : { bg: '#eff6ff', color: '#1e40af', border: '#bfdbfe', icon: 'ℹ️' };
        return (
          <div
            role="status"
            style={{
              backgroundColor: noticePalette.bg,
              color: noticePalette.color,
              borderBottom: `1px solid ${noticePalette.border}`,
              padding: '0.65rem 1rem',
              textAlign: 'center',
              fontSize: '0.88rem',
              fontWeight: 600,
              lineHeight: 1.45
            }}
          >
            {noticePalette.icon} {storeConfig.specialNoticeText}
          </div>
        );
      })()}

      {showQuoteModal && (
        <Suspense fallback={null}>
          <QuoteModal
            isOpen={showQuoteModal}
            onClose={() => setShowQuoteModal(false)}
            quoteData={quoteData}
            setQuoteData={setQuoteData}
            onSubmit={handleQuoteSubmit}
            isSubmitting={isSubmittingQuote}
          />
        </Suspense>
      )}

      {showLoginModal && (
        <Suspense fallback={null}>
          <LoginModal
            isOpen={showLoginModal}
            onClose={() => setShowLoginModal(false)}
            onSignInWithGoogle={signInWithGoogle}
          />
        </Suspense>
      )}

      {showFavorites && (
        <Suspense fallback={null}>
          <FavoritesDrawer
            isOpen={showFavorites}
            onClose={() => setShowFavorites(false)}
            user={user}
            onOpenLogin={() => setShowLoginModal(true)}
            favoriteProducts={favoriteProducts}
            vacationMode={storeConfig.vacationMode}
            onOpenProduct={openProductModal}
            onAddToCart={addToCart}
            onToggleFavorite={toggleFavorite}
          />
        </Suspense>
      )}

      {/* CART DRAWER */}
      <AccessibleModal
        isOpen={showCart}
        onClose={() => setShowCart(false)}
        labelledBy="cart-drawer-title"
        variant="drawer"
      >
            <div className="modal-header">
              <h2 id="cart-drawer-title">Tu Carrito</h2>
              <button type="button" className="btn-close" aria-label="Cerrar carrito" onClick={() => setShowCart(false)}>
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
                  <CartUpsellBar
                    cart={cart}
                    products={baseItems}
                    cartSubtotal={cartSubtotal}
                    cartTotalUnits={cartTotalUnits}
                    ubicacion={checkoutData.ubicacion}
                    storeConfig={storeConfig}
                    onQuickAdd={(prod) => addToCart(prod)}
                  />
                  {volumeDiscountInfo.enabled && (
                    <div style={{
                      backgroundColor: volumeDiscountInfo.activeTier ? '#ecfdf5' : '#faf5ff',
                      border: `1px solid ${volumeDiscountInfo.activeTier ? '#a7f3d0' : '#e9d5ff'}`,
                      borderRadius: '10px',
                      padding: '0.7rem 0.95rem',
                      marginBottom: '1rem',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      color: volumeDiscountInfo.activeTier ? '#047857' : '#6b21a8'
                    }}>
                      {volumeDiscountInfo.activeTier ? (
                        <>
                          🏷️ ¡Descuento por volumen aplicado ({volumeDiscountInfo.percent}% dto.)!
                          {volumeDiscountInfo.nextTier && (
                            <span style={{ display: 'block', fontWeight: 500, marginTop: '0.2rem', color: '#065f46' }}>
                              Agrega {volumeDiscountInfo.unitsForNext} {volumeDiscountInfo.unitsForNext === 1 ? 'vela' : 'velas'} más para subir a {volumeDiscountInfo.nextTier.percent}% dto.
                            </span>
                          )}
                        </>
                      ) : volumeDiscountInfo.nextTier ? (
                        <>🏷️ Agrega {volumeDiscountInfo.unitsForNext} {volumeDiscountInfo.unitsForNext === 1 ? 'vela' : 'velas'} más para obtener {volumeDiscountInfo.nextTier.percent}% de descuento por volumen.</>
                      ) : null}
                    </div>
                  )}
                  <div style={{ flex: 1 }}>
                    {cart.map(item => {
                      const itemKey = getCartItemKey(item);
                      const live = getLiveProduct(item) || item;
                      const unitPrice = getProductVariantPrice(live, item.selectedTamano);
                      const tracked = isTrackedStock(live);
                      const totalForProd = cart
                        .filter(c => String(c.id) === String(item.id))
                        .reduce((sum, c) => sum + (Number(c.quantity) || 0), 0);
                      const atLimit = tracked && totalForProd >= live.stock;
                      return (
                        <div key={itemKey} style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', paddingBottom: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
                          <img
                            src={getResponsiveCloudinaryUrl(item.image || item.imageUrl, 160) || `https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=100&sig=${item.id}`}
                            alt={item.nombre}
                            width={70}
                            height={70}
                            loading="lazy"
                            decoding="async"
                            style={{ width: '70px', height: '70px', borderRadius: '12px', objectFit: 'cover' }}
                          />
                          <div style={{ flex: 1 }}>
                            <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '1rem', fontWeight: 600 }}>{item.nombre}</h4>
                            {(item.selectedAroma || item.selectedTamano) && (
                              <div style={{ fontSize: '0.78rem', color: '#6b7280', marginBottom: '0.2rem' }}>
                                {[item.selectedAroma && `Aroma: ${item.selectedAroma}`, item.selectedTamano && `Tamaño: ${item.selectedTamano}`].filter(Boolean).join(' · ')}
                              </div>
                            )}
                            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--primary-color)', fontWeight: 600 }}>${formatCOP(unitPrice)}</p>
                            {tracked && (
                              <small style={{ color: live.stock <= 0 ? '#dc2626' : '#6b7280', fontSize: '0.75rem' }}>
                                {live.stock <= 0 ? 'Agotado' : `Disponibles: ${live.stock}`}
                              </small>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#faf8f6', borderRadius: '99px', padding: '0.2rem', border: '1px solid var(--border-color)' }}>
                            <button type="button" aria-label={`Disminuir cantidad de ${item.nombre}`} onClick={() => updateQuantity(itemKey, item.quantity - 1)} style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '0.2rem 0.6rem', color: 'var(--text-main)' }}>-</button>
                            <span style={{ fontSize: '0.9rem', fontWeight: 600, minWidth: '1.5rem', textAlign: 'center' }}>{item.quantity}</span>
                            <button
                              type="button"
                              aria-label={`Aumentar cantidad de ${item.nombre}`}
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
                        <>
                          <div style={{ marginBottom: '1rem' }}>
                            <label htmlFor="checkout-nombre" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-main)' }}>Nombre completo *</label>
                            <input 
                              id="checkout-nombre"
                              type="text" 
                              required
                              autoComplete="name"
                              value={checkoutData.nombre}
                              onChange={(e) => setCheckoutData({...checkoutData, nombre: e.target.value})}
                              style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '0.9rem' }} 
                              placeholder="Ej: Juan Pérez" 
                            />
                          </div>
                          <div style={{ marginBottom: '1rem' }}>
                            <label htmlFor="checkout-email" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-main)' }}>Correo electrónico <span style={{ fontWeight: 400, color: '#6b7280' }}>(opcional — para recibir tu confirmación y guía)</span></label>
                            <input 
                              id="checkout-email"
                              type="email"
                              autoComplete="email"
                              value={checkoutData.email || ''}
                              onChange={(e) => setCheckoutData({...checkoutData, email: e.target.value})}
                              style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '0.9rem' }} 
                              placeholder="Ej: tu.correo@gmail.com" 
                            />
                          </div>
                        </>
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
                        {checkoutData.metodoPago === 'Nequi' && (storeConfig.nequiNumber || storeConfig.nequiQrUrl) && (
                          <div style={{ marginTop: '0.5rem', padding: '0.7rem 0.85rem', backgroundColor: '#faf5ff', border: '1px solid #e9d5ff', borderRadius: '10px', fontSize: '0.8rem', color: '#6b21a8' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <span>
                                <strong>Nequi:</strong> {storeConfig.nequiNumber || 'Escanea el código QR'}
                              </span>
                              {storeConfig.nequiNumber && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard?.writeText(String(storeConfig.nequiNumber).replace(/\s+/g, ''));
                                    Swal.fire({ icon: 'success', title: 'Número Nequi copiado', toast: true, position: 'top-end', showConfirmButton: false, timer: 1800 });
                                  }}
                                  style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', border: '1px solid #d8b4fe', backgroundColor: '#ffffff', color: '#6b21a8', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                                >
                                  📋 Copiar
                                </button>
                              )}
                            </div>
                            {storeConfig.nequiQrUrl && (
                              <div style={{ marginTop: '0.55rem', textAlign: 'center' }}>
                                <img
                                  src={storeConfig.nequiQrUrl}
                                  alt="Código QR Nequi"
                                  style={{ maxWidth: '165px', width: '100%', borderRadius: '8px', border: '1px solid #e9d5ff', backgroundColor: '#fff', padding: '4px' }}
                                />
                              </div>
                            )}
                            <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', opacity: 0.9 }}>
                              Escanea o transfiere y adjunta tu comprobante abajo o por WhatsApp.
                            </div>
                          </div>
                        )}
                        {checkoutData.metodoPago === 'Daviplata' && (storeConfig.daviplataNumber || storeConfig.daviplataQrUrl) && (
                          <div style={{ marginTop: '0.5rem', padding: '0.7rem 0.85rem', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', fontSize: '0.8rem', color: '#991b1b' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <span>
                                <strong>Daviplata:</strong> {storeConfig.daviplataNumber || 'Escanea el código QR'}
                              </span>
                              {storeConfig.daviplataNumber && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard?.writeText(String(storeConfig.daviplataNumber).replace(/\s+/g, ''));
                                    Swal.fire({ icon: 'success', title: 'Número Daviplata copiado', toast: true, position: 'top-end', showConfirmButton: false, timer: 1800 });
                                  }}
                                  style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', border: '1px solid #fca5a5', backgroundColor: '#ffffff', color: '#991b1b', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                                >
                                  📋 Copiar
                                </button>
                              )}
                            </div>
                            {storeConfig.daviplataQrUrl && (
                              <div style={{ marginTop: '0.55rem', textAlign: 'center' }}>
                                <img
                                  src={storeConfig.daviplataQrUrl}
                                  alt="Código QR Daviplata"
                                  style={{ maxWidth: '165px', width: '100%', borderRadius: '8px', border: '1px solid #fecaca', backgroundColor: '#fff', padding: '4px' }}
                                />
                              </div>
                            )}
                            <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', opacity: 0.9 }}>
                              Escanea o transfiere y adjunta tu comprobante abajo o por WhatsApp.
                            </div>
                          </div>
                        )}
                        <div style={{ marginTop: '0.75rem' }}>
                          <GiftCardEditor
                            enabled={giftCardEnabled}
                            value={giftCardData}
                            onToggle={setGiftCardEnabled}
                            onChange={setGiftCardData}
                          />
                        </div>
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
                    {volumeDiscountInfo.discountAmount > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.95rem', color: '#059669' }}>
                        <span>Descuento volumen ({volumeDiscountInfo.percent}%):</span>
                        <span>-${volumeDiscountInfo.discountAmount.toLocaleString('es-CO')}</span>
                      </div>
                    )}
                    {couponDiscountAmount > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.95rem', color: '#059669' }}>
                        <span>Cupón ({appliedCoupon?.code}):</span>
                        <span>-${couponDiscountAmount.toLocaleString('es-CO')}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontSize: '1rem', color: 'var(--text-main)' }}>
                      <span>Envío:</span>
                      <span>
                        {checkoutData.ubicacion === 'nacional' 
                          ? <span style={{color: '#c2410c', fontWeight: 'bold'}}>Contra Entrega</span> 
                          : (cartShipping === 0 
                              ? <span style={{color: 'var(--primary-color)', fontWeight: 'bold'}}>¡Gratis!</span> 
                              : `$${cartShipping.toLocaleString('es-CO')}`)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem', fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-main)' }}>
                      <span>Total:</span>
                      <span>${cartTotal.toLocaleString('es-CO')}</span>
                    </div>

                    {storeConfig.specialNoticeEnabled && storeConfig.specialNoticeText && (
                      <div style={{ backgroundColor: '#eff6ff', padding: '0.7rem 0.85rem', borderRadius: '8px', marginBottom: '0.85rem', fontSize: '0.82rem', color: '#1e40af', border: '1px solid #bfdbfe' }}>
                        📅 {storeConfig.specialNoticeText}
                      </div>
                    )}

                    <div style={{ backgroundColor: '#fff7ed', padding: '0.8rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.85rem', color: '#c2410c', border: '1px solid #ffedd5' }}>
                      {checkoutData.ubicacion === 'nacional' ? (
                        <><strong>🚚 Envío Nacional:</strong> Pagas el flete a la transportadora al recibir (2 a 10 días hábiles).</>
                      ) : (
                        <><strong>🚚 Entrega estimada:</strong> 2 a 10 días hábiles (Bogotá y Sabana).</>
                      )}
                    </div>

                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem', marginBottom: '1rem', fontSize: '0.8rem', color: '#4b5563', lineHeight: 1.45, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={acceptedPolicies}
                        onChange={(e) => setAcceptedPolicies(e.target.checked)}
                        style={{ marginTop: '2px', width: '16px', height: '16px', accentColor: 'var(--primary-color)', flexShrink: 0, cursor: 'pointer' }}
                      />
                      <span>
                        Acepto la{' '}
                        <button type="button" onClick={() => setLegalModalSection('privacidad')} style={{ background: 'none', border: 'none', padding: 0, color: 'var(--primary-color)', textDecoration: 'underline', cursor: 'pointer', fontSize: 'inherit', fontWeight: 600 }}>
                          Política de Privacidad (Ley 1581)
                        </button>{' '}
                        y los{' '}
                        <button type="button" onClick={() => setLegalModalSection('terminos')} style={{ background: 'none', border: 'none', padding: 0, color: 'var(--primary-color)', textDecoration: 'underline', cursor: 'pointer', fontSize: 'inherit', fontWeight: 600 }}>
                          Términos y Condiciones
                        </button>.
                      </span>
                    </label>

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
      </AccessibleModal>

      {showOrdersModal && (
        <Suspense fallback={null}>
          <OrdersModal
            isOpen={showOrdersModal}
            onClose={() => setShowOrdersModal(false)}
            loadingOrders={loadingOrders}
            userOrders={userOrders}
            storeConfig={storeConfig}
            uploadingProofOrderId={uploadingProofOrderId}
            cancellingOrderId={cancellingOrderId}
            onReorder={handleReorder}
            onUploadProof={handleUploadOrderProof}
            onCancelOrder={handleCancelOrder}
          />
        </Suspense>
      )}

      {showTrackModal && (
        <Suspense fallback={null}>
          <TrackOrderModal
            isOpen={showTrackModal}
            onClose={() => { setShowTrackModal(false); setTrackedOrder(null); setTrackId(''); }}
            trackId={trackId}
            setTrackId={setTrackId}
            trackingLoading={trackingLoading}
            trackedOrder={trackedOrder}
            onSubmit={handleTrackOrder}
          />
        </Suspense>
      )}

      <AccessibleModal
        isOpen={Boolean(selectedProduct)}
        onClose={closeProductModal}
        labelledBy="product-detail-title"
        zIndex={110}
        contentClassName="modal-content product-modal-card"
        contentStyle={{ backgroundColor: 'white', borderRadius: '16px', maxWidth: '660px', width: '94%', maxHeight: '90dvh', overflowY: 'auto', position: 'relative', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
      >
      {selectedProduct && (() => {
        const liveSelected = getLiveProduct(selectedProduct) || selectedProduct;
        const galleryImages = getProductGallery(liveSelected);
        const activeImg = getResponsiveCloudinaryUrl(galleryImages[selectedGalleryIndex] || galleryImages[0], 800);
        const aromasList = Array.isArray(liveSelected.aromas) ? liveSelected.aromas : [];
        const tamanosList = Array.isArray(liveSelected.tamanos) ? liveSelected.tamanos : [];
        const out = isOutOfStock(liveSelected);
        const disabledBtn = storeConfig.vacationMode || out;
        const fav = isFavorite(liveSelected.id);
        return (
          <>
            <button
              type="button"
              aria-label="Cerrar detalle del producto"
              onClick={closeProductModal}
              style={{ position: 'absolute', top: '0.75rem', right: '0.75rem', zIndex: 10, backgroundColor: 'rgba(255, 255, 255, 0.94)', border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 2px 8px rgba(0,0,0,0.14)', cursor: 'pointer', color: '#1f2937', width: '38px', height: '38px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}
            >
              <CloseIcon />
            </button>
            <div style={{ display: 'flex', flexDirection: 'row', gap: '2rem', flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 250px' }}>
                <img
                  src={activeImg}
                  alt={liveSelected.nombre}
                  decoding="async"
                  style={{ width: '100%', height: 'auto', maxHeight: '340px', borderRadius: '8px', objectFit: 'cover' }}
                />
                {galleryImages.length > 1 && (
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.65rem', flexWrap: 'wrap' }}>
                    {galleryImages.map((imgUrl, idx) => (
                      <button
                        type="button"
                        key={imgUrl + idx}
                        aria-label={`Ver imagen ${idx + 1} de ${liveSelected.nombre}`}
                        aria-pressed={idx === selectedGalleryIndex}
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
                        <img src={imgUrl} alt={`Vista ${idx + 1}`} width={54} height={54} loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ flex: '2 1 300px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h2 id="product-detail-title" style={{ fontSize: '2rem', margin: 0, color: '#1f2937' }}>{liveSelected.nombre}</h2>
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
                {(() => {
                  const activeVariantPrice = getProductVariantPrice(liveSelected, selectedTamano);
                  const compareAt = getCompareAtPrice(liveSelected);
                  const showCompareAt = Boolean(compareAt && compareAt > activeVariantPrice);
                  return (
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem', flexWrap: 'wrap' }}>
                      <p style={{ fontSize: '1.35rem', fontWeight: 700, color: '#1f2937', margin: 0 }}>
                        ${formatCOP(activeVariantPrice)}
                      </p>
                      {showCompareAt && (
                        <span style={{ fontSize: '1rem', color: '#6b7280', textDecoration: 'line-through' }}>
                          ${formatCOP(compareAt)}
                        </span>
                      )}
                      {getPromoBadgeLabel(liveSelected) && (
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, backgroundColor: '#fee2e2', color: '#dc2626', padding: '0.15rem 0.5rem', borderRadius: '99px' }}>
                          {getPromoBadgeLabel(liveSelected)}
                        </span>
                      )}
                    </div>
                  );
                })()}
                <div style={{ padding: '1rem', backgroundColor: '#f9fafb', borderRadius: '8px', color: '#4b5563', lineHeight: '1.6' }}>
                  <h3 style={{ margin: '0 0 0.5rem 0', color: '#374151', fontSize: '1rem' }}>Descripción</h3>
                  <p style={{ margin: 0 }}>{liveSelected.descripcion || 'Sin descripción disponible.'}</p>
                </div>

                {aromasList.length > 0 && (
                  <div>
                    <span style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '0.45rem' }}>
                      Aroma: <span style={{ color: 'var(--primary-color)' }}>{selectedAroma}</span>
                    </span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                      {aromasList.map(aroma => (
                        <button
                          type="button"
                          key={aroma}
                          aria-pressed={selectedAroma === aroma}
                          onClick={() => setSelectedAroma(aroma)}
                          style={{
                            padding: '0.35rem 0.85rem',
                            borderRadius: '99px',
                            border: `1px solid ${selectedAroma === aroma ? 'var(--primary-color)' : '#d1d5db'}`,
                            backgroundColor: selectedAroma === aroma ? '#fff7ed' : 'white',
                            color: selectedAroma === aroma ? '#9a3412' : '#374151',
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
                    <span style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '0.45rem' }}>
                      Tamaño / Presentación: <span style={{ color: 'var(--primary-color)' }}>{selectedTamano}</span>
                    </span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                      {tamanosList.map(tamano => {
                        const sizePrice = getProductVariantPrice(liveSelected, tamano);
                        const basePrice = parseFiniteNumber(liveSelected.precio, 0);
                        const showSizePrice = sizePrice > 0 && sizePrice !== basePrice;
                        return (
                        <button
                          type="button"
                          key={tamano}
                          aria-pressed={selectedTamano === tamano}
                          onClick={() => setSelectedTamano(tamano)}
                          style={{
                            padding: '0.35rem 0.85rem',
                            borderRadius: '99px',
                            border: `1px solid ${selectedTamano === tamano ? 'var(--primary-color)' : '#d1d5db'}`,
                            backgroundColor: selectedTamano === tamano ? '#fff7ed' : 'white',
                            color: selectedTamano === tamano ? '#9a3412' : '#374151',
                            fontWeight: selectedTamano === tamano ? 600 : 400,
                            fontSize: '0.84rem',
                            cursor: 'pointer'
                          }}
                        >
                          {tamano}{showSizePrice ? ` · $${formatCOP(sizePrice)}` : ''}
                        </button>
                        );
                      })}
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
                  <>
                    <div style={{ padding: '0.75rem 1rem', backgroundColor: out ? '#fee2e2' : (liveSelected.stock <= 5 ? '#fef3c7' : '#ecfdf5'), borderRadius: '8px', color: out ? '#991b1b' : (liveSelected.stock <= 5 ? '#92400e' : '#065f46'), fontSize: '0.9rem', fontWeight: 600 }}>
                      {out
                        ? '❌ Agotado temporalmente'
                        : liveSelected.stock <= 5
                          ? `🔥 ¡Últimas ${liveSelected.stock} ${liveSelected.stock === 1 ? 'unidad disponible' : 'unidades disponibles'}!`
                          : `✅ En stock (${liveSelected.stock} unidades disponibles)`}
                    </div>
                    {out && (
                      <div style={{ padding: '0.85rem 1rem', backgroundColor: '#faf8f6', border: '1px solid #fed7aa', borderRadius: '10px' }}>
                        {restockSentProductId === String(liveSelected.id) ? (
                          <p style={{ margin: 0, fontSize: '0.86rem', color: '#047857', fontWeight: 600 }}>
                            ✅ ¡Listo! Te avisaremos apenas vuelva a estar disponible.
                          </p>
                        ) : (
                          <form onSubmit={(e) => handleRestockAlertSubmit(e, liveSelected)} style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                            <strong style={{ fontSize: '0.88rem', color: '#9a3412' }}>🔔 Avísame cuando vuelva</strong>
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <input
                                type="text"
                                placeholder="Tu nombre (opcional)"
                                value={restockForm.nombre}
                                onChange={(e) => setRestockForm(prev => ({ ...prev, nombre: e.target.value }))}
                                style={{ flex: '1 1 130px', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem' }}
                              />
                              <input
                                type="text"
                                required
                                placeholder="WhatsApp o correo *"
                                value={restockForm.contacto}
                                onChange={(e) => setRestockForm(prev => ({ ...prev, contacto: e.target.value }))}
                                style={{ flex: '1 1 160px', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem' }}
                              />
                            </div>
                            <button type="submit" disabled={submittingRestock} className="btn-secondary" style={{ alignSelf: 'flex-start', padding: '0.45rem 0.9rem', fontSize: '0.84rem', fontWeight: 600 }}>
                              {submittingRestock ? 'Guardando...' : 'Avisarme cuando haya stock'}
                            </button>
                          </form>
                        )}
                      </div>
                    )}
                  </>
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
                  {!disabledBtn && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        addToCart(liveSelected, { aroma: selectedAroma, tamano: selectedTamano });
                        closeProductModal();
                        setShowCart(true);
                      }}
                      style={{ padding: '0.75rem 1.2rem', fontSize: '0.92rem', fontWeight: 700, borderColor: 'var(--primary-color)', color: 'var(--primary-color)' }}
                    >
                      ⚡ Comprar ahora
                    </button>
                  )}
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
                    <button
                      type="button"
                      key={star}
                      aria-label={`Calificar con ${star} ${star === 1 ? 'estrella' : 'estrellas'}`}
                      aria-pressed={star <= reviewRating}
                      onClick={() => setReviewRating(star)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', minWidth: '34px', minHeight: '34px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                    >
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

          </>
        );
      })()}
      </AccessibleModal>

      {showKitModal && (
        <Suspense fallback={null}>
          <GiftKitModal
            isOpen={showKitModal}
            onClose={() => setShowKitModal(false)}
            initialSize={kitInitialSize}
            products={baseItems}
            cart={cart}
            storeConfig={storeConfig}
            onConfirmKit={handleAddKitToCart}
          />
        </Suspense>
      )}

      {showQuizModal && (
        <Suspense fallback={null}>
          <CandleQuizModal
            isOpen={showQuizModal}
            onClose={() => setShowQuizModal(false)}
            products={baseItems}
            onSelectProduct={(prod) => openProductModal(prod)}
            onQuickAdd={(prod) => addToCart(prod)}
          />
        </Suspense>
      )}

      <main id="main-content">
        <HeroCarousel
          heroImages={heroImages}
          bannersLoaded={bannersLoaded}
          seasonTheme={activeSeasonTheme}
          countdown={{
            enabled: Boolean(storeConfig.seasonCountdownEnabled),
            date: storeConfig.seasonCountdownDate || '',
            label: storeConfig.seasonCountdownLabel || ''
          }}
          onOpenQuiz={() => setShowQuizModal(true)}
          onExploreClick={() => document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' })}
        />
        <SeasonalGiftsSection
          seasonTheme={activeSeasonTheme}
          onOpenKit={(size) => openKitBuilder(size)}
          onOpenQuote={() => setShowQuoteModal(true)}
          onShowOffers={() => {
            setOnlyOffers(true);
            document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        <section id="products-section" className="products-section">
          <div className="section-header">
            <h2>Creaciones</h2>
            <div className="subtitle">Esenciales</div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem', padding: '0 1rem' }}>
            {categories.map(cat => (
              <button
                type="button"
                key={cat}
                aria-pressed={cat === selectedCategory}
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

          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', marginBottom: availableAromaFamilies.length > 0 ? '0.9rem' : '2rem', padding: '0 1rem' }}>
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
            {availableAromas.length > 0 && (
              <select
                aria-label="Filtrar por aroma específico"
                value={selectedAromaFilter}
                onChange={(e) => setSelectedAromaFilter(e.target.value)}
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: '99px',
                  border: `1px solid ${selectedAromaFilter !== 'todos' ? 'var(--primary-color)' : 'var(--border-color)'}`,
                  backgroundColor: selectedAromaFilter !== 'todos' ? '#fffaf5' : 'white',
                  color: selectedAromaFilter !== 'todos' ? '#7c4a21' : 'var(--text-main)',
                  fontSize: '0.85rem',
                  fontWeight: selectedAromaFilter !== 'todos' ? 600 : 400,
                  cursor: 'pointer'
                }}
              >
                <option value="todos">Aroma: Todos</option>
                {availableAromas.map((aroma) => (
                  <option key={aroma} value={aroma}>{aroma}</option>
                ))}
              </select>
            )}
            <button
              type="button"
              aria-pressed={onlyAvailable}
              onClick={() => setOnlyAvailable(prev => !prev)}
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: '99px',
                border: `1px solid ${onlyAvailable ? '#047857' : 'var(--border-color)'}`,
                backgroundColor: onlyAvailable ? '#ecfdf5' : 'white',
                color: onlyAvailable ? '#065f46' : 'var(--text-main)',
                fontSize: '0.85rem',
                fontWeight: onlyAvailable ? 600 : 400,
                cursor: 'pointer'
              }}
            >
              {onlyAvailable ? '✓ Solo disponibles' : 'Solo disponibles'}
            </button>
            <button
              type="button"
              aria-pressed={onlyOffers}
              onClick={() => setOnlyOffers(prev => !prev)}
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: '99px',
                border: `1px solid ${onlyOffers ? '#9a3412' : 'var(--border-color)'}`,
                backgroundColor: onlyOffers ? '#fff7ed' : 'white',
                color: onlyOffers ? '#9a3412' : 'var(--text-main)',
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
                aria-pressed={onlyFavorites}
                onClick={() => setOnlyFavorites(prev => !prev)}
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: '99px',
                  border: `1px solid ${onlyFavorites ? '#be123c' : 'var(--border-color)'}`,
                  backgroundColor: onlyFavorites ? '#fff1f2' : 'white',
                  color: onlyFavorites ? '#be123c' : 'var(--text-main)',
                  fontSize: '0.85rem',
                  fontWeight: onlyFavorites ? 600 : 400,
                  cursor: 'pointer'
                }}
              >
                {onlyFavorites ? `♥ Favoritos (${favoriteProducts.length})` : `♡ Favoritos (${favoriteProducts.length})`}
              </button>
            )}
          </div>

          {availableAromaFamilies.length > 0 && (
            <div style={{ maxWidth: '920px', margin: '0 auto 1.85rem auto', padding: '0 1rem', textAlign: 'center' }}>
              <div className="aroma-families-row" role="group" aria-label="Filtrar por familia olfativa">
                <button
                  type="button"
                  aria-pressed={selectedAromaFamily === 'todas'}
                  onClick={() => setSelectedAromaFamily('todas')}
                  className={`aroma-family-pill ${selectedAromaFamily === 'todas' ? 'active' : ''}`}
                >
                  Todos los aromas
                </button>
                {availableAromaFamilies.map((family) => {
                  const active = selectedAromaFamily === family.id;
                  return (
                    <button
                      key={family.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedAromaFamily(active ? 'todas' : family.id)}
                      className={`aroma-family-pill ${active ? 'active' : ''}`}
                    >
                      <span aria-hidden="true">{family.icon}</span>
                      <span>{family.label}</span>
                    </button>
                  );
                })}
              </div>
              {activeAromaFamilyMeta && (
                <p style={{ margin: '0.6rem auto 0', fontSize: '0.83rem', color: '#7c4a21', backgroundColor: '#fffaf5', border: '1px solid #ead9c7', display: 'inline-block', padding: '0.35rem 0.85rem', borderRadius: '999px' }}>
                  {activeAromaFamilyMeta.icon} {activeAromaFamilyMeta.hint}
                </p>
              )}
            </div>
          )}
          
          {loading ? (
            <div className="products-grid" aria-busy="true" aria-label="Cargando catálogo de velas">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={`skeleton-${idx}`} className="product-card skeleton-card" aria-hidden="true">
                  <div className="skeleton-box skeleton-image" />
                  <div className="product-info" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    <div className="skeleton-box" style={{ height: '20px', width: '72%' }} />
                    <div className="skeleton-box" style={{ height: '14px', width: '42%' }} />
                    <div className="skeleton-box" style={{ height: '14px', width: '95%' }} />
                    <div className="skeleton-box" style={{ height: '14px', width: '78%' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.65rem' }}>
                      <div className="skeleton-box" style={{ height: '22px', width: '36%' }} />
                      <div className="skeleton-box" style={{ height: '36px', width: '88px', borderRadius: '999px' }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : itemsToDisplay.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#6b7280' }}>
              <p style={{ marginBottom: '1rem' }}>No hay velas que coincidan con los filtros seleccionados.</p>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setSelectedCategory('Todas');
                  setSelectedAromaFamily('todas');
                  setSelectedAromaFilter('todos');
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
                        <span className="badge" style={{ backgroundColor: '#b45309', color: 'white' }}>⚡ ¡Últimas {item.stock}!</span>
                      ) : (() => {
                        const created = toDateSafe(item.createdAt);
                        const isNew = created && (Date.now() - created.getTime()) <= 21 * 86400000;
                        return isNew ? (
                          <span className="badge" style={{ backgroundColor: '#059669', color: 'white' }}>✨ Nuevo</span>
                        ) : (
                          <span className="badge">🔥 Más vendido</span>
                        );
                      })()}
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
                      src={getResponsiveCloudinaryUrl(item.image || item.imageUrl, 500) || '/logo.jpg'} 
                      alt={item.nombre} 
                      loading="lazy"
                      decoding="async"
                      style={{ filter: outOfStock ? 'grayscale(40%)' : 'none' }}
                    />
                  </div>
                  <div className="product-info">
                    <h3 className="product-title">
                      <button
                        type="button"
                        onClick={() => openProductModal(item)}
                        style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', color: 'inherit', cursor: 'pointer', textAlign: 'inherit' }}
                      >
                        {item.nombre}
                      </button>
                    </h3>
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
                        {(() => {
                          const { minPrice, hasRange } = getProductPriceBounds(item);
                          return (
                            <p className="product-price" style={{ margin: 0 }}>
                              {hasRange ? `Desde $${formatCOP(minPrice)}` : `$${formatCOP(minPrice)}`}
                            </p>
                          );
                        })()}
                        {getCompareAtPrice(item) && (
                          <span style={{ fontSize: '0.82rem', color: '#9ca3af', textDecoration: 'line-through' }}>
                            ${getCompareAtPrice(item).toLocaleString('es-CO')}
                          </span>
                        )}
                      </div>
                      <motion.button 
                        whileHover={storeConfig.vacationMode ? undefined : { scale: 1.05 }}
                        whileTap={storeConfig.vacationMode ? undefined : { scale: 0.95 }}
                        disabled={storeConfig.vacationMode}
                        className={outOfStock ? 'btn-secondary' : 'btn-primary'}
                        onClick={() => (outOfStock || hasProductVariants(item)) ? openProductModal(item) : addToCart(item)}
                        style={{ padding: '0.5rem 1rem', minHeight: '36px', fontSize: '0.85rem', opacity: storeConfig.vacationMode ? 0.5 : 1, cursor: storeConfig.vacationMode ? 'not-allowed' : 'pointer' }}
                      >
                        {outOfStock ? 'Avisarme' : (hasProductVariants(item) ? 'Elegir' : 'Añadir')}
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              );
              })}
            </motion.div>
          )}
        </section>

        {!storeConfig.vacationMode && baseItems.some(item => !isOutOfStock(item)) && (
          <section id="kits-section" className="kit-banner-section" aria-labelledby="kits-section-title">
            <div className="kit-banner-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap' }}>
                <div>
                  <span style={{ display: 'inline-block', fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px', color: '#9a6234', backgroundColor: '#ffffff', border: '1px solid #ead9c7', padding: '0.25rem 0.7rem', borderRadius: '999px', marginBottom: '0.55rem' }}>
                    🎁 Regalos Personalizados
                  </span>
                  <h2 id="kits-section-title" style={{ margin: 0, fontFamily: 'serif', fontSize: '1.85rem', color: '#1f2937' }}>
                    Arma tu Kit de Regalo
                  </h2>
                  <p style={{ margin: '0.35rem 0 0', color: '#57534e', fontSize: '0.94rem', maxWidth: '620px', lineHeight: 1.55 }}>
                    Combina tus velas, aromas y tamaños favoritos en una presentación lista para regalar con tu dedicatoria.
                    {storeConfig.volumeDiscountEnabled && Array.isArray(storeConfig.volumeTiers) && storeConfig.volumeTiers.length > 0 && (
                      <strong style={{ color: '#047857' }}> ¡Incluye descuento automático por volumen!</strong>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openKitBuilder(3)}
                  className="btn-primary"
                  style={{ padding: '0.7rem 1.3rem', borderRadius: '999px', fontWeight: 700, fontSize: '0.92rem' }}
                >
                  🎁 Armar mi Kit ahora
                </button>
              </div>

              <div className="kit-banner-presets">
                {[
                  { size: 2, badge: 'Detalle', title: 'Kit Dúo · 2 velas', desc: 'Ideal para cumpleaños o un detalle cálido.' },
                  { size: 3, badge: 'Más elegido', title: 'Kit Trío · 3 velas', desc: 'La combinación favorita para regalar.' },
                  { size: 4, badge: 'Especial', title: 'Kit Celebración · 4 velas', desc: 'Aromas variados para transformar un hogar.' },
                  { size: 6, badge: 'Eventos', title: 'Pack Regalo · 6 velas', desc: 'Perfecto para fechas especiales y recordatorios.' }
                ].map((preset) => (
                  <button
                    key={preset.size}
                    type="button"
                    onClick={() => openKitBuilder(preset.size)}
                    className="kit-banner-preset-card"
                  >
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#9a6234', backgroundColor: '#fffaf5', border: '1px solid #ead9c7', padding: '0.15rem 0.5rem', borderRadius: '999px' }}>
                      {preset.badge}
                    </span>
                    <span style={{ fontWeight: 700, fontSize: '0.98rem', color: '#1f2937', marginTop: '0.2rem' }}>
                      {preset.title}
                    </span>
                    <span style={{ fontSize: '0.8rem', color: '#6b7280', lineHeight: 1.4 }}>
                      {preset.desc}
                    </span>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary-color)', marginTop: '0.3rem' }}>
                      Elegir velas →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {recentlyViewedProducts.length > 0 && (
          <section className="recently-viewed-section" style={{ maxWidth: '1200px', margin: '3rem auto 0 auto', padding: '0 2rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontFamily: 'serif', color: '#1f2937', marginBottom: '1.25rem', textAlign: 'center' }}>
              Vistos Recientemente
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
              {recentlyViewedProducts.map(item => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => openProductModal(item)}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', padding: '0.75rem', backgroundColor: 'white', border: '1px solid var(--border-color)', borderRadius: '12px', cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,0.04)', textAlign: 'left', fontFamily: 'inherit' }}
                >
                  <img
                    src={getResponsiveCloudinaryUrl(item.image || item.imageUrl, 160) || `https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=120&sig=${item.id}`}
                    alt={item.nombre}
                    width={58}
                    height={58}
                    loading="lazy"
                    decoding="async"
                    style={{ width: '58px', height: '58px', borderRadius: '10px', objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem', color: '#1f2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.nombre}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--primary-color)', marginTop: '0.2rem' }}>
                      ${formatCOP(item.precio)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        <Suspense fallback={null}>
          <FeaturedReviewsSection
            reviews={featuredReviewsData.items}
            totalReviewsCount={featuredReviewsData.totalCount}
            overallAverage={featuredReviewsData.overallAverage}
            productsById={productsById}
            onSelectProduct={openProductModal}
          />
        </Suspense>

        <section id="faq-section" style={{ maxWidth: '960px', margin: '4rem auto 0 auto', padding: '0 1.5rem' }}>
          <h2 style={{ fontSize: '2.1rem', fontFamily: 'serif', color: '#1f2937', textAlign: 'center', marginBottom: '0.5rem' }}>
            Guía de Cuidados y Preguntas Frecuentes
          </h2>
          <p style={{ textAlign: 'center', color: '#6b7280', marginBottom: '1.75rem', fontSize: '0.95rem' }}>
            Sigue estos 4 pasos para que tus velas de soja duren más y mantengan su aroma intacto.
          </p>
          <Suspense fallback={null}>
            <CandleCareSection
              availableFamilyIds={availableAromaFamilies.map((f) => f.id)}
              onSelectAromaFamily={(familyId) => {
                setSelectedCategory('Todas');
                setSelectedAromaFilter('todos');
                setSelectedAromaFamily(familyId);
                document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
            />
          </Suspense>
          <div style={{ maxWidth: '820px', margin: '2rem auto 0 auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {faqItems.map((item, idx) => (
              <details key={idx} className="faq-details" style={{ backgroundColor: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '1rem 1.25rem' }}>
                <summary style={{ fontWeight: 600, color: '#1f2937', cursor: 'pointer', listStyle: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>{item.q}</span>
                  <span className="faq-toggle" aria-hidden="true" style={{ color: 'var(--primary-color)', fontWeight: 700, marginLeft: '0.5rem', transition: 'transform 0.2s ease' }}>+</span>
                </summary>
                <p style={{ margin: '0.75rem 0 0 0', color: '#4b5563', fontSize: '0.92rem', lineHeight: 1.65 }}>
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        <Suspense fallback={null}>
          <ClubSignupSection
            storeConfig={storeConfig}
            onOpenPrivacy={() => setLegalModalSection('privacidad')}
            onApplyWelcomeCoupon={(code) => {
              setCouponInput(code);
              setShowCart(true);
              Swal.fire({
                icon: 'info',
                title: `Cupón ${code} listo`,
                text: 'Haz clic en "Aplicar" dentro de tu carrito cuando tengas tus velas listas.',
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 2600
              });
            }}
          />
        </Suspense>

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
            <p style={{ color: '#d1d5db', fontSize: '0.9rem', marginBottom: '1.5rem' }}>Iluminando tus momentos más especiales.</p>
            {installPromptEvent && !isAppInstalled && (
              <div style={{ marginBottom: '1.75rem' }}>
                <button
                  type="button"
                  onClick={handleInstallApp}
                  style={{
                    backgroundColor: 'var(--primary-color)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '9999px',
                    padding: '0.65rem 1.4rem',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 4px 14px rgba(154, 98, 52, 0.35)'
                  }}
                >
                  📲 Instalar App de Velitas Vanesa
                </button>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '1.25rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
              <button type="button" onClick={() => setLegalModalSection('privacidad')} style={{ background: 'none', border: 'none', color: '#e5e7eb', fontSize: '0.86rem', cursor: 'pointer', textDecoration: 'underline', padding: '0.25rem' }}>
                Política de Privacidad (Ley 1581)
              </button>
              <button type="button" onClick={() => setLegalModalSection('terminos')} style={{ background: 'none', border: 'none', color: '#e5e7eb', fontSize: '0.86rem', cursor: 'pointer', textDecoration: 'underline', padding: '0.25rem' }}>
                Términos y Condiciones
              </button>
              <button type="button" onClick={() => setLegalModalSection('envios')} style={{ background: 'none', border: 'none', color: '#e5e7eb', fontSize: '0.86rem', cursor: 'pointer', textDecoration: 'underline', padding: '0.25rem' }}>
                Envíos y Garantías
              </button>
            </div>
            <div style={{ borderTop: '1px solid #374151', paddingTop: '1.5rem', color: '#d1d5db', fontSize: '0.85rem' }}>
              &copy; {new Date().getFullYear()} Velitas Vanesa. Todos los derechos reservados.
            </div>
          </div>
        </footer>

      </main>

      {Boolean(legalModalSection) && (
        <Suspense fallback={null}>
          <LegalModal
            isOpen={Boolean(legalModalSection)}
            activeSection={legalModalSection || 'privacidad'}
            onChangeSection={(sec) => setLegalModalSection(sec)}
            onClose={() => setLegalModalSection(null)}
            storeSettings={storeConfig}
          />
        </Suspense>
      )}

      {/* Subtle Floating PWA Install Pill */}
      {installPromptEvent && !isAppInstalled && !installBannerDismissed && (
        <div
          className="pwa-install-pill"
          style={{
            position: 'fixed',
            bottom: '18px',
            left: '14px',
            zIndex: 35,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: '#ffffff',
            border: '1px solid #fed7aa',
            borderRadius: '9999px',
            padding: '5px 8px 5px 12px',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.14)',
            maxWidth: 'calc(100vw - 88px)',
          }}
        >
          <button
            type="button"
            onClick={handleInstallApp}
            style={{
              background: 'none',
              border: 'none',
              color: '#9a3412',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
              padding: '6px 4px',
              minHeight: '34px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span aria-hidden="true">📲</span>
            <span>Instalar App</span>
          </button>
          <button
            type="button"
            onClick={handleDismissInstallBanner}
            aria-label="Cerrar aviso de instalación"
            style={{
              background: '#f3f4f6',
              border: 'none',
              color: '#4b5563',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.8rem',
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>
      )}
      
      <AbandonedCartBanner
        cartCount={cartTotalUnits}
        cartSubtotal={cartSubtotal}
        isCartOpen={showCart}
        onOpenCart={() => setShowCart(true)}
      />

      <WhatsAppWidget
        whatsappNumber={whatsappClean}
        onOpenQuiz={() => setShowQuizModal(true)}
        onOpenQuote={() => setShowQuoteModal(true)}
        onOpenTrack={() => setShowTrackModal(true)}
      />
    </div>
  );
}

export default Store;
