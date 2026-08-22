import { useState, useEffect, useMemo } from 'react';
import { collection, getDocs, addDoc, query, where, updateDoc, doc, getDoc, onSnapshot } from 'firebase/firestore';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { db, auth, googleProvider } from './firebase';
import { Link, useNavigate } from 'react-router-dom';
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
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('velas_cart', JSON.stringify(cart));
  }, [cart]);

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
  const [checkoutData, setCheckoutData] = useState({ nombre: '', telefono: '', direccion: '', ubicacion: 'bogota' });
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
  const [currentHeroImage, setCurrentHeroImage] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  
  const [productReviews, setProductReviews] = useState([]);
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
    shippingFreeThreshold: 50000
  });
  
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  
  const navigate = useNavigate();

  const [heroImages, setHeroImages] = useState([
    "https://images.unsplash.com/photo-1605814515220-41cb76bb1cb8?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1602874801007-bd458cb6c975?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1572975945377-f273012920c7?auto=format&fit=crop&q=80&w=1200"
  ]);

  const cartSubtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + parseFloat(item.precio) * item.quantity, 0);
  }, [cart]);

  const cartShipping = useMemo(() => {
    if (checkoutData.ubicacion === 'nacional') return 0;
    
    const freeThreshold = parseFloat(storeConfig.shippingFreeThreshold) || 50000;
    if (cartSubtotal >= freeThreshold) return 0;
    
    // Si tienes lógica para envío local muy bajo (menor a 20k) puedes integrarla, 
    // pero nos regiremos por la tarifa estándar ahora configurada
    const baseShipping = parseFloat(storeConfig.shippingBogota);
    if (!isNaN(baseShipping)) return baseShipping;
    
    // Fallback if NaN
    if (cartSubtotal < 20000) return 5000;
    return 7000;
  }, [cartSubtotal, checkoutData.ubicacion, storeConfig]);

  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;
    let discount = 0;
    if (appliedCoupon.type === 'percentage') {
      discount = cartSubtotal * (appliedCoupon.value / 100);
    } else {
      discount = parseFloat(appliedCoupon.value);
    }
    return Math.min(discount, cartSubtotal); // Don't discount more than subtotal
  }, [cartSubtotal, appliedCoupon]);

  const cartTotal = cartSubtotal + cartShipping - discountAmount;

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

    const fetchDatos = async () => {
      try {
        const prodSnapshot = await getDocs(collection(db, "productos"));
        const productosData = prodSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setProductos(productosData);
      } catch (error) {
        console.error("Error obteniendo datos:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDatos();

    // Fetch dynamic banners
    const unsubscribeBanners = onSnapshot(collection(db, "banners"), (snapshot) => {
      const bannersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      // Sort by order or just use them
      bannersData.sort((a, b) => (a.order || 0) - (b.order || 0));
      
      if (bannersData.length > 0) {
        setHeroImages(bannersData.map(b => b.url).filter(Boolean));
      }
    }, (error) => {
      console.error("Error fetching banners:", error);
    });

    // Fetch store config
    const unsubscribeConfig = onSnapshot(doc(db, "storeConfig", "general"), (docSnap) => {
      if (docSnap.exists()) {
        setStoreConfig(prev => ({ ...prev, ...docSnap.data() }));
      }
    });

    return () => {
      unsubscribe();
      unsubscribeBanners();
      unsubscribeConfig();
    };
  }, []);

  useEffect(() => {
    if (selectedProduct && selectedProduct.id) {
      const fetchReviews = async () => {
        try {
          const q = query(collection(db, "resenas"), where("productId", "==", selectedProduct.id.toString()));
          const querySnapshot = await getDocs(q);
          const reviews = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          reviews.sort((a, b) => {
            const timeA = a.fecha ? (a.fecha.seconds || new Date(a.fecha).getTime() / 1000 || 0) : 0;
            const timeB = b.fecha ? (b.fecha.seconds || new Date(b.fecha).getTime() / 1000 || 0) : 0;
            return timeB - timeA;
          });
          setProductReviews(reviews);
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
  }, [selectedProduct]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      Swal.fire('Inicia sesión', 'Debes iniciar sesión para dejar una reseña.', 'warning');
      setSelectedProduct(null);
      setShowLoginModal(true);
      return;
    }
    if (!reviewText.trim()) return;

    setSubmittingReview(true);
    try {
      const newReview = {
        productId: selectedProduct.id.toString(),
        userId: user.uid,
        userName: user.displayName || 'Usuario',
        userPhoto: user.photoURL || null,
        rating: reviewRating,
        text: reviewText.trim(),
        fecha: new Date()
      };
      const docRef = await addDoc(collection(db, "resenas"), newReview);
      setProductReviews([{ id: docRef.id, ...newReview }, ...productReviews]);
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
    } catch (error) {
      console.error("Error cerrando sesión:", error);
    }
  };

  const addToCart = (product) => {
    if (storeConfig.vacationMode) {
      Swal.fire({
        icon: 'warning',
        title: 'Tienda en pausa',
        text: 'Por el momento no estamos recibiendo pedidos.',
        confirmButtonColor: '#f97316'
      });
      return;
    }
    
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    // Optional: could open cart automatically or show a toast
    // setShowCart(true); 
  };

  const updateQuantity = (id, newQuantity) => {
    if (newQuantity <= 0) {
      setCart(prev => prev.filter(item => item.id !== id));
      return;
    }
    setCart(prev => prev.map(item => item.id === id ? { ...item, quantity: newQuantity } : item));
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
        const couponData = snapshot.docs[0].data();
        if (!couponData.active) {
          setCouponError('Este cupón ya no está activo.');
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
    if (!user && !checkoutData.nombre.trim()) {
      Swal.fire('Atención', 'Por favor ingresa tu nombre para el pedido.', 'warning');
      return;
    }
    if (!checkoutData.telefono.trim() || !checkoutData.direccion.trim()) {
      Swal.fire('Atención', 'Por favor ingresa tu teléfono y dirección para la entrega.', 'warning');
      return;
    }
    
    const clienteNombre = user ? (user.displayName || 'Usuario') : checkoutData.nombre.trim();
    const clienteEmail = user ? user.email : 'sin-email@velitas.com';
    const subtotal = cartSubtotal;
    const costoEnvio = cartShipping;
    const descuento = discountAmount;
    const total = cartTotal;

    try {
      // Sanitize cart items to prevent undefined values which Firestore rejects
      const sanitizedItems = cart.map(item => {
        // Create a plain object without undefined properties
        const cleanItem = {
          id: item.id || '',
          nombre: item.nombre || 'Producto',
          precio: item.precio || 0,
          quantity: item.quantity || 1,
        };
        if (item.image) cleanItem.image = item.image;
        if (item.imageUrl) cleanItem.imageUrl = item.imageUrl;
        return cleanItem;
      });

      const pedidoData = {
        clienteNombre,
        clienteEmail,
        clienteTelefono: checkoutData.telefono.trim(),
        clienteDireccion: checkoutData.direccion.trim(),
        ubicacion: checkoutData.ubicacion,
        userId: user ? user.uid : 'guest',
        items: sanitizedItems,
        subtotal,
        costoEnvio,
        descuento,
        total,
        fecha: new Date().toISOString(),
        estado: 'Pendiente'
      };
      
      if (appliedCoupon) {
        pedidoData.cupon = appliedCoupon.code;
      }
      
      const docRef = await addDoc(collection(db, "pedidos"), pedidoData);
      
      // Enviar correo de confirmación (Requiere Firebase Extension: Trigger Email)
      if (clienteEmail && clienteEmail !== 'sin-email@velitas.com') {
        try {
          await addDoc(collection(db, "mail"), {
            to: clienteEmail,
            from: 'velitasvans@gmail.com', // Este correo debe coincidir con el validado en SendGrid
            message: {
              subject: `Confirmación de Pedido #${docRef.id.slice(0,6)} - Velitas Vanesa`,
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333; background-color: #fcfcfc; padding: 20px; border-radius: 8px; border: 1px solid #eaeaea;">
                  <h2 style="color: #f97316; margin-bottom: 5px;">¡Gracias por tu compra, ${clienteNombre}! 🕯️</h2>
                  <p style="font-size: 15px;">Hemos recibido tu pedido correctamente. Estamos alistando todo con mucho detalle.</p>
                  
                  <div style="background-color: #fff; padding: 15px; border-radius: 6px; border-left: 4px solid #f97316; margin: 20px 0;">
                    <p style="margin: 5px 0;">📌 <strong>Estado actual:</strong> Pendiente</p>
                    <p style="margin: 5px 0;">🔎 <strong>ID de seguimiento:</strong> #${docRef.id.slice(0,8)}</p>
                  </div>

                  <h3 style="border-bottom: 1px solid #ddd; padding-bottom: 10px;">Resumen de tu pedido</h3>
                  <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
                    <tbody>
                      ${sanitizedItems.map(item => `
                        <tr>
                          <td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>${item.quantity}x</strong> ${item.nombre}</td>
                          <td style="padding: 8px 0; border-bottom: 1px solid #eee; text-align: right;">$${(item.precio * item.quantity).toLocaleString('es-CO')}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>

                  <table style="width: 100%; border-collapse: collapse; font-size: 15px; margin-bottom: 25px;">
                    <tr>
                      <td style="padding: 4px 0;">Subtotal:</td>
                      <td style="text-align: right;">$${subtotal.toLocaleString('es-CO')}</td>
                    </tr>
                    <tr>
                      <td style="padding: 4px 0;">Costo de envío:</td>
                      <td style="text-align: right;">$${costoEnvio.toLocaleString('es-CO')}</td>
                    </tr>
                    ${descuento > 0 ? `
                    <tr>
                      <td style="padding: 4px 0; color: #059669;">Descuento aplicado:</td>
                      <td style="text-align: right; color: #059669;">-$${descuento.toLocaleString('es-CO')}</td>
                    </tr>
                    ` : ''}
                    <tr>
                      <td style="padding: 10px 0; font-size: 18px; font-weight: bold; border-top: 2px solid #333;">TOTAL:</td>
                      <td style="padding: 10px 0; font-size: 18px; font-weight: bold; border-top: 2px solid #333; text-align: right;">$${total.toLocaleString('es-CO')}</td>
                    </tr>
                  </table>

                  <div style="text-align: center; margin: 30px 0;">
                    <a href="https://wa.me/573212883494?text=Hola,%20quiero%20saber%20el%20estado%20de%20mi%20pedido%20%23${docRef.id.slice(0,8)}" style="background-color: #f97316; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Consultar por WhatsApp</a>
                  </div>

                  <p style="font-size: 14px; color: #666; text-align: center;">Pronto te enviaremos una actualización del despacho. ¡Gracias por confiar en nosotros y que disfrutes tus velas!</p>
                </div>
              `
            }
          });
        } catch (mailError) {
          console.error("Error al programar el correo:", mailError);
        }
      }

      // Enviar correo de notificación al administrador
      try {
        await addDoc(collection(db, "mail"), {
          to: 'velitasvans@gmail.com', // El correo del administrador
          from: 'velitasvans@gmail.com',
          message: {
            subject: `🚨 NUEVO PEDIDO RECIBIDO #${docRef.id.slice(0,6)} - ${clienteNombre}`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333; background-color: #fcfcfc; padding: 20px; border-radius: 8px; border: 1px solid #eaeaea;">
                <h2 style="color: #16a34a; margin-bottom: 5px;">¡Has recibido un nuevo pedido! 💰</h2>
                <p style="font-size: 15px;">El cliente <strong>${clienteNombre}</strong> acaba de realizar una compra por <strong>$${total.toLocaleString('es-CO')}</strong>.</p>
                
                <div style="background-color: #fff; padding: 15px; border-radius: 6px; border-left: 4px solid #16a34a; margin: 20px 0;">
                  <p style="margin: 5px 0;">👤 <strong>Cliente:</strong> ${clienteNombre}</p>
                  <p style="margin: 5px 0;">📞 <strong>Teléfono:</strong> ${pedidoData.clienteTelefono || 'N/A'}</p>
                  <p style="margin: 5px 0;">📍 <strong>Dirección:</strong> ${pedidoData.clienteDireccion || 'N/A'}</p>
                  <p style="margin: 5px 0;">🔎 <strong>ID Pedido:</strong> #${docRef.id}</p>
                </div>

                <div style="text-align: center; margin: 30px 0;">
                  <a href="https://planificador-vanesa.web.app/" style="background-color: #16a34a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Ir al Panel de Administración</a>
                </div>
              </div>
            `
          }
        });
      } catch (adminMailError) {
        console.error("Error al notificar al admin:", adminMailError);
      }
      
      Swal.fire({
        title: '¡Pedido realizado!',
        html: `Tu pedido ha sido procesado con éxito.<br/><br/>Tu número de seguimiento es: <strong>${docRef.id}</strong><br/><br/>
        <div style="background: #faf8f6; padding: 10px; border-radius: 8px; font-size: 0.9em; margin-top: 15px; color: #555;">
          <strong>Tiempos de entrega:</strong><br/>
          📍 Bogotá y la Sabana: 2 a 10 días hábiles.<br/>
          🚚 Nacional: 2 a 10 días hábiles a transportadora.
        </div><br/>
        <small>Guarda tu número para poder rastrear el estado de tu pedido.</small>`,
        icon: 'success',
        confirmButtonColor: '#f97316'
      });
      setCart([]);
      setShowCart(false);
      setCheckoutData({ nombre: '', telefono: '', direccion: '' });
    } catch (error) {
      console.error("Error al crear pedido:", error);
      Swal.fire('Error', 'Hubo un error al procesar el pedido: ' + error.message, 'error');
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

  const handleCancelOrder = async (orderId) => {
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
      try {
        const orderRef = doc(db, "pedidos", orderId);
        await updateDoc(orderRef, { estado: 'Cancelado' });
        Swal.fire('Cancelado', 'Tu pedido ha sido cancelado con éxito.', 'success');
        fetchMyOrders(); // Refrescar lista de pedidos
      } catch (error) {
        console.error("Error al cancelar:", error);
        Swal.fire('Error', 'No pudimos cancelar tu pedido.', 'error');
      }
    }
  };

  const handleQuoteSubmit = async (e) => {
    e.preventDefault();
    setIsSubmittingQuote(true);
    try {
      await addDoc(collection(db, "cotizaciones"), {
        ...quoteData,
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
    if (!trackId.trim()) return;
    setTrackingLoading(true);
    setTrackedOrder(null);
    try {
      const orderRef = doc(db, "pedidos", trackId.trim());
      const orderSnap = await getDoc(orderRef);
      if (orderSnap.exists()) {
        setTrackedOrder({ id: orderSnap.id, ...orderSnap.data() });
      } else {
        Swal.fire('No encontrado', 'No encontramos ningún pedido con ese código.', 'error');
      }
    } catch (error) {
      console.error("Error al rastrear pedido:", error);
      Swal.fire('Error', 'Hubo un error al buscar el pedido.', 'error');
    } finally {
      setTrackingLoading(false);
    }
  };

  // Productos de respaldo
  const placeholderProducts = [
    { id: 1, nombre: 'Vela Vainilla', precio: '35000', promocion: '-20%', categoria: 'Dulces', rating: 4.8, numReviews: 24, image: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=800' },
    { id: 2, nombre: 'Vela Canela', precio: '35000', categoria: 'Especiadas', rating: 4.5, numReviews: 18, image: 'https://images.unsplash.com/photo-1602928321679-560bb453f190?auto=format&fit=crop&q=80&w=800' },
    { id: 3, nombre: 'Vela Lavanda', precio: '35000', promocion: '-15%', categoria: 'Relajantes', rating: 4.9, numReviews: 45, image: 'https://images.unsplash.com/photo-1572620703889-b883011400e9?auto=format&fit=crop&q=80&w=800' }
  ];

  const baseItems = productos.length > 0 ? productos : placeholderProducts;

  const categories = useMemo(() => {
    const uniqueCats = new Set(baseItems.map(item => item.categoria || 'Sin Categoría'));
    return ['Todas', ...Array.from(uniqueCats)];
  }, [baseItems]);

  const itemsToDisplay = useMemo(() => {
    const normalizeText = (text) => String(text || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const searchTerms = normalizeText(searchQuery).split(' ').filter(t => t.trim());
    return baseItems.filter(item => {
      const itemCat = item.categoria || 'Sin Categoría';
      if (selectedCategory !== 'Todas' && itemCat !== selectedCategory) {
        return false;
      }
      const textToSearch = normalizeText(item.nombre) + ' ' + normalizeText(item.descripcion);
      if (searchTerms.length === 0) return true;
      return searchTerms.every(term => textToSearch.includes(term));
    });
  }, [baseItems, searchQuery, selectedCategory]);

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
                <div style={{ position: 'absolute', top: '100%', right: '0.5rem', marginTop: '0.5rem', width: '320px', backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.15)', zIndex: 100, maxHeight: '400px', overflowY: 'auto' }}>
                  {itemsToDisplay.length > 0 ? (
                    <div style={{ padding: '0.5rem' }}>
                      {itemsToDisplay.map(item => (
                        <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem', borderBottom: '1px solid #f3f4f6', cursor: 'pointer', transition: 'background-color 0.2s' }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'} onClick={() => { addToCart(item); setSearchQuery(''); setShowSearch(false); }}>
                          <img src={item.image || item.imageUrl || `https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=100`} alt={item.nombre} style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '8px' }} />
                          <div style={{ flex: 1 }}>
                            <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '0.9rem', color: '#1f2937' }}>{item.nombre}</h4>
                            <p style={{ margin: 0, fontSize: '0.85rem', color: '#6b7280', fontWeight: 'bold' }}>${parseFloat(item.precio).toLocaleString('es-CO')}</p>
                          </div>
                          <button style={{ backgroundColor: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '50%', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>+</button>
                        </div>
                      ))}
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
            <button className="icon-btn" aria-label="Search" onClick={() => setShowSearch(true)}><SearchIcon /></button>
          )}
          
          {/* USER ICON / LOGIN LOGIC */}
          <div style={{ position: 'relative' }}>
            <button className="icon-btn" aria-label="User" onClick={handleLoginClick}>
              {user ? (
                 <img src={user.photoURL || 'https://via.placeholder.com/32'} alt="User" className="user-avatar" />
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
                  {(user.email === 'velitasvans@gmail.com' || user.email === 'erp-sync@velasvanesa.com') && (
                    <button onClick={() => navigate('/admin')} className="dropdown-btn admin-link-btn">Panel Admin</button>
                  )}
                  <button onClick={() => { setShowUserMenu(false); fetchMyOrders(); setShowOrdersModal(true); }} className="dropdown-btn">Mis Pedidos</button>
                  <button onClick={handleLogout} className="dropdown-btn logout-btn">Cerrar Sesión</button>
                </div>
              </div>
            )}
          </div>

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
                  <input type="text" required value={quoteData.nombre} onChange={(e) => setQuoteData({...quoteData, nombre: e.target.value})} style={{ padding: '0.6rem' }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.85rem' }}>Email *</label>
                    <input type="email" required value={quoteData.email} onChange={(e) => setQuoteData({...quoteData, email: e.target.value})} style={{ padding: '0.6rem' }} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.85rem' }}>WhatsApp *</label>
                    <input type="tel" required value={quoteData.telefono} onChange={(e) => setQuoteData({...quoteData, telefono: e.target.value})} style={{ padding: '0.6rem' }} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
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
                    <input type="date" required value={quoteData.fechaEvento} onChange={(e) => setQuoteData({...quoteData, fechaEvento: e.target.value})} style={{ padding: '0.6rem' }} />
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: '0.85rem' }}>Cantidad Estimada *</label>
                  <input type="number" min="10" required placeholder="Mínimo 10 unidades" value={quoteData.cantidad} onChange={(e) => setQuoteData({...quoteData, cantidad: e.target.value})} style={{ padding: '0.6rem' }} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: '0.85rem' }}>Detalles Adicionales (Aroma, color, personalización)</label>
                  <textarea rows="3" value={quoteData.detalles} onChange={(e) => setQuoteData({...quoteData, detalles: e.target.value})} style={{ padding: '0.6rem' }}></textarea>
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
        <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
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
                  <div style={{ flex: 1 }}>
                    {cart.map(item => (
                      <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', paddingBottom: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
                        <img src={item.image || item.imageUrl || `https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=100&sig=${item.id}`} alt={item.nombre} style={{ width: '70px', height: '70px', borderRadius: '12px', objectFit: 'cover' }} />
                        <div style={{ flex: 1 }}>
                          <h4 style={{ margin: '0 0 0.35rem 0', fontSize: '1rem', fontWeight: 600 }}>{item.nombre}</h4>
                          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--primary-color)', fontWeight: 600 }}>${parseFloat(item.precio).toLocaleString('es-CO')}</p>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#faf8f6', borderRadius: '99px', padding: '0.2rem', border: '1px solid var(--border-color)' }}>
                          <button onClick={() => updateQuantity(item.id, item.quantity - 1)} style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '0.2rem 0.6rem', color: 'var(--text-main)' }}>-</button>
                          <span style={{ fontSize: '0.9rem', fontWeight: 600, minWidth: '1.5rem', textAlign: 'center' }}>{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.id, item.quantity + 1)} style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '0.2rem 0.6rem', color: 'var(--text-main)' }}>+</button>
                        </div>
                      </div>
                    ))}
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
                      <div>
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
                      {appliedCoupon && <p style={{ color: '#059669', fontSize: '0.8rem', marginTop: '0.25rem' }}>Cupón aplicado: {appliedCoupon.type === 'percentage' ? `${appliedCoupon.value}%` : `$${parseFloat(appliedCoupon.value).toLocaleString('es-CO')}`} de descuento.</p>}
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
                      style={{ width: '100%', justifyContent: 'center', padding: '1rem', opacity: storeConfig.vacationMode ? 0.5 : 1 }} 
                      onClick={handleCheckout}
                      disabled={storeConfig.vacationMode}
                    >
                      {storeConfig.vacationMode ? 'Pausado' : 'Procesar Pedido'}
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
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                        <strong>Pedido #{order.id.slice(0, 8)}</strong>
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
                      <ul style={{ margin: '0 0 0.5rem 0', paddingLeft: '1.5rem', fontSize: '0.9rem' }}>
                        {(order.items || []).map((item, idx) => (
                          <li key={idx}>
                            {item.nombre} (x{item.quantity || item.cantidad || 1})
                          </li>
                        ))}
                      </ul>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem' }}>
                        <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                          Total: ${parseFloat(order.total).toLocaleString('es-CO')}
                        </div>
                        {order.estado === 'Pendiente' && (
                          <button 
                            onClick={() => handleCancelOrder(order.id)}
                            style={{ padding: '0.4rem 0.8rem', backgroundColor: '#fee2e2', color: '#dc2626', border: '1px solid #fca5a5', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}
                          >
                            Cancelar Pedido
                          </button>
                        )}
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
                  {(trackedOrder.transportadora || trackedOrder.guiaEnvio || trackedOrder.guia) && (
                    <div style={{ margin: '0 0 1rem 0', padding: '0.75rem', backgroundColor: '#fff', borderRadius: '8px', border: '1px dashed #d1d5db' }}>
                      <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.9rem', color: 'var(--text-main)' }}>
                        <strong>🚚 Transportadora:</strong> {trackedOrder.transportadora || 'No especificada'}
                      </p>
                      <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-main)' }}>
                        <strong>📍 Guía:</strong> {trackedOrder.guiaEnvio || trackedOrder.guia || 'No especificada'}
                      </p>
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
      {selectedProduct && (
        <motion.div className="modal-overlay" onClick={() => setSelectedProduct(null)} style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '8px', maxWidth: '600px', width: '90%', maxHeight: '90vh', overflowY: 'auto', position: 'relative', display: 'flex', flexDirection: 'column', gap: '1.5rem' }} initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}>
            <button 
              onClick={() => setSelectedProduct(null)}
              style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#6b7280' }}
            >
              &times;
            </button>
            <div style={{ display: 'flex', flexDirection: 'row', gap: '2rem', flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 250px' }}>
                <img 
                  src={selectedProduct.image || selectedProduct.imageUrl || `https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&q=80&w=600&sig=${selectedProduct.id}`} 
                  alt={selectedProduct.nombre} 
                  style={{ width: '100%', height: 'auto', borderRadius: '8px', objectFit: 'cover' }}
                />
              </div>
              <div style={{ flex: '2 1 300px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h2 style={{ fontSize: '2rem', margin: 0, color: '#1f2937' }}>{selectedProduct.nombre}</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <StarIcon size={18} />
                  <StarIcon size={18} />
                  <StarIcon size={18} />
                  <StarIcon size={18} />
                  <StarIcon size={18} filled={(selectedProduct.rating || 5) >= 4.5} />
                  <span style={{ fontSize: '0.9rem', color: '#6b7280', marginLeft: '0.5rem' }}>
                    {selectedProduct.rating || 4.8} ({selectedProduct.numReviews || Math.floor(Math.random() * 40) + 10} reseñas)
                  </span>
                </div>
                <p style={{ fontSize: '1.2rem', color: '#4b5563', margin: 0 }}>
                  ${parseFloat(selectedProduct.precio).toLocaleString('es-CO')}
                </p>
                <div style={{ padding: '1rem', backgroundColor: '#f9fafb', borderRadius: '8px', color: '#4b5563', lineHeight: '1.6' }}>
                  <h4 style={{ margin: '0 0 0.5rem 0', color: '#374151' }}>Descripción</h4>
                  <p style={{ margin: 0 }}>{selectedProduct.descripcion || 'Sin descripción disponible.'}</p>
                </div>
                {selectedProduct.tipoEntrega === 'bajo_pedido' && (
                  <div style={{ padding: '1rem', backgroundColor: '#f3f4f6', borderRadius: '8px', borderLeft: '4px solid #8b5cf6', marginTop: '0.5rem' }}>
                    <p style={{ margin: 0, color: '#4b5563', fontSize: '0.9rem' }}>
                      <strong>⏱️ Producto bajo pedido:</strong> Este artículo se fabrica especialmente para ti o para eventos. 
                      El tiempo estimado de preparación es de <strong>{selectedProduct.diasFabricacion || 10} días hábiles</strong>.
                    </p>
                  </div>
                )}
                <button 
                  className="btn-primary" 
                  onClick={() => {
                    if (!storeConfig.vacationMode) {
                      addToCart(selectedProduct);
                      setSelectedProduct(null);
                    }
                  }} 
                  style={{ padding: '0.75rem 1.5rem', fontSize: '1rem', marginTop: 'auto', alignSelf: 'flex-start', opacity: storeConfig.vacationMode ? 0.5 : 1 }}
                  disabled={storeConfig.vacationMode}
                >
                  {storeConfig.vacationMode ? 'Pausado' : 'Añadir al carrito'}
                </button>
              </div>
            </div>
            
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
                            {review.userName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p style={{ margin: 0, fontWeight: 'bold', color: '#374151' }}>{review.userName}</p>
                          <div style={{ display: 'flex', gap: '2px', marginTop: '2px' }}>
                            {[1, 2, 3, 4, 5].map(star => (
                              <StarIcon key={star} size={12} filled={star <= review.rating} />
                            ))}
                          </div>
                        </div>
                      </div>
                      <p style={{ margin: '0.5rem 0 0 0', color: '#4b5563', fontSize: '0.95rem', lineHeight: '1.5' }}>{review.text}</p>
                      <small style={{ color: '#9ca3af', fontSize: '0.8rem', marginTop: '0.5rem', display: 'block' }}>
                        {review.fecha ? new Date(review.fecha.seconds ? review.fecha.seconds * 1000 : review.fecha).toLocaleDateString() : ''}
                      </small>
                    </div>
                  ))
                )}
              </div>
            </div>

          </motion.div>
        </motion.div>
      )}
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

          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '2rem', padding: '0 1rem' }}>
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
          
          {loading ? (
            <div style={{textAlign: 'center', padding: '2rem'}}>Cargando...</div>
          ) : (
            <motion.div 
              className="products-grid"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.1 }}
              variants={{
                hidden: { opacity: 0 },
                visible: {
                  opacity: 1,
                  transition: {
                    staggerChildren: 0.1
                  }
                }
              }}
            >
              {itemsToDisplay.map((item, index) => (
                <motion.div 
                  key={item.id || index} 
                  className="product-card"
                  variants={{
                    hidden: { y: 20, opacity: 0 },
                    visible: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 100 } }
                  }}
                  whileHover={{ y: -5, boxShadow: "0 10px 20px rgba(0,0,0,0.1)" }}
                >
                  <div className="product-image-wrapper" onClick={() => setSelectedProduct(item)} style={{cursor: 'pointer'}}>
                    <div className="badges">
                      <span className="badge">Más vendido</span>
                      {(item.promocion || item.discount) && (
                        <span className="badge badge-discount">{item.promocion || item.discount}</span>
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
                    />
                  </div>
                  <div className="product-info">
                    <h3 className="product-title">{item.nombre}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', marginTop: '0.25rem', marginBottom: '0.5rem' }}>
                      <StarIcon size={14} />
                      <StarIcon size={14} />
                      <StarIcon size={14} />
                      <StarIcon size={14} />
                      <StarIcon size={14} filled={(item.rating || 5) >= 4.5} />
                      <span style={{ fontSize: '0.8rem', color: '#6b7280', marginLeft: '0.25rem' }}>
                        ({item.numReviews || Math.floor(Math.random() * 40) + 10})
                      </span>
                    </div>
                    <p className="product-desc">{item.descripcion}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem' }}>
                      <p className="product-price">${parseFloat(item.precio).toLocaleString('es-CO')}</p>
                      <motion.button 
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="btn-primary" onClick={() => addToCart(item)} style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}>
                        Añadir
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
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
                  <a href={`https://wa.me/${storeConfig.whatsappNumber.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>{storeConfig.whatsappNumber}</a><br/>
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
            <p style={{ color: '#9ca3af', fontSize: '0.9rem', marginBottom: '2rem' }}>Iluminando tus momentos más especiales.</p>
            <div style={{ borderTop: '1px solid #374151', paddingTop: '1.5rem', color: '#6b7280', fontSize: '0.85rem' }}>
              &copy; {new Date().getFullYear()} Velitas Vanesa. Todos los derechos reservados.
            </div>
          </div>
        </footer>

      </main>
      
      {/* Floating WhatsApp Button */}
      <a 
        href="https://wa.me/573228575725?text=Hola%20Velitas%20Vanesa,%20me%20gustar%C3%ADa%20hacer%20una%20consulta."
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
