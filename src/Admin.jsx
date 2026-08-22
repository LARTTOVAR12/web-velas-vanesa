import { useState, useEffect, useMemo } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { onAuthStateChanged } from 'firebase/auth';
import { db, storage, auth } from './firebase';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, Cell, PieChart, Pie, Legend } from 'recharts';
import Swal from 'sweetalert2';
import BannersAdmin from './BannersAdmin';
import SettingsAdmin from './SettingsAdmin';
import CotizacionesAdmin from './CotizacionesAdmin';
import CouponsAdmin from './CouponsAdmin';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import './index.css';
import CustomStatusDropdown from './CustomStatusDropdown';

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

function Admin() {
  const [productos, setProductos] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  
  const isAdminUser = user && (user.email === 'velitasvans@gmail.com' || user.email === 'erp-sync@velasvanesa.com');
  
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
    promocion: '', // e.g. "-20%"
    categoria: '', // e.g. "Dulces"
    image: '', // URL actual
    tipoEntrega: 'inmediata', // 'inmediata' o 'bajo_pedido'
    diasFabricacion: 10, // días por defecto
  });
  const [imageFile, setImageFile] = useState(null);

  useEffect(() => {
    let unsubProductos = () => {};
    let unsubPedidos = () => {};

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser && (currentUser.email === 'velitasvans@gmail.com' || currentUser.email === 'erp-sync@velasvanesa.com')) {
        setLoading(true);
        unsubProductos = onSnapshot(collection(db, "productos"), (snapshot) => {
          const productosData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          setProductos(productosData);
          setLoading(false);
        }, (error) => {
          console.error("Error obteniendo productos:", error);
          setLoading(false);
        });

        unsubPedidos = onSnapshot(collection(db, "pedidos"), (snapshot) => {
          const pedidosData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          
          pedidosData.sort((a, b) => {
            const timeA = a.fecha ? (a.fecha.seconds ? a.fecha.seconds * 1000 : new Date(a.fecha).getTime() || 0) : 0;
            const timeB = b.fecha ? (b.fecha.seconds ? b.fecha.seconds * 1000 : new Date(b.fecha).getTime() || 0) : 0;
            return timeB - timeA;
          });
          
          setPedidos(pedidosData);
        }, (error) => {
           console.error("Error obteniendo pedidos:", error);
        });
      } else {
        setLoading(false);
        unsubProductos();
        unsubPedidos();
      }
    });
    return () => {
      unsubscribe();
      unsubProductos();
      unsubPedidos();
    };
  }, []);

  const fetchProductos = async () => {}; // Mantenido por compatibilidad con llamadas existentes
  const fetchPedidos = async () => {}; // Mantenido por compatibilidad con llamadas existentes

  const handleStatusChange = async (pedidoId, newStatus) => {
    try {
      const docRef = doc(db, "pedidos", pedidoId);
      const updateData = { estado: newStatus };
      if (selectedOrder && selectedOrder.transportadora) updateData.transportadora = selectedOrder.transportadora;
      if (selectedOrder && selectedOrder.guia) updateData.guiaEnvio = selectedOrder.guia;
      if (selectedOrder && selectedOrder.guiaEnvio) updateData.guiaEnvio = selectedOrder.guiaEnvio;
      if (selectedOrder && selectedOrder.linkRastreo) updateData.linkRastreo = selectedOrder.linkRastreo;
      
      await updateDoc(docRef, updateData);
      
      if (selectedOrder && selectedOrder.id === pedidoId) {
        setSelectedOrder({ ...selectedOrder, estado: newStatus });
      }

      // Enviar correo de notificación de envío (Requiere Firebase Extension: Trigger Email)
      if (newStatus === 'Enviado' && selectedOrder && selectedOrder.clienteEmail && selectedOrder.clienteEmail !== 'sin-email@velitas.com') {
        try {
          const direccion = (selectedOrder.clienteDireccion || '').toLowerCase();
          const isLocal = direccion.includes('bogotá') || direccion.includes('bogota');
          
          let mensajeEntrega = '';
          if (isLocal) {
            mensajeEntrega = '<p style="font-size: 15px;">Nosotros mismos nos encargaremos de entregártelo para asegurarnos de que llegue impecable.</p>';
          } else {
            const transTxt = selectedOrder.transportadora ? ` por <strong>${selectedOrder.transportadora}</strong>` : '';
            const guiaTxt = selectedOrder.guiaEnvio ? `<br/>Guía de rastreo: <strong>${selectedOrder.guiaEnvio}</strong>` : (selectedOrder.guia ? `<br/>Guía de rastreo: <strong>${selectedOrder.guia}</strong>` : '');
            mensajeEntrega = `<p style="font-size: 15px;">Tu paquete ya está en manos de la transportadora${transTxt} y va asegurado hasta tu puerta.${guiaTxt}</p>`;
          }

          const textoBoton = isLocal ? 'Contactar por WhatsApp' : 'Rastrear envío';
          const linkBoton = isLocal 
            ? `https://wa.me/573212883494?text=Hola,%20quisiera%20saber%20novedades%20del%20envío%20de%20mi%20pedido%20%23${pedidoId.slice(0,8)}`
            : (selectedOrder.linkRastreo || '#');

          await addDoc(collection(db, "mail"), {
            to: selectedOrder.clienteEmail,
            from: 'velitasvans@gmail.com', // Debe ser el mismo correo verificado en SendGrid
            message: {
              subject: `Tu pedido #${pedidoId.slice(0,6)} está en camino 🚚`,
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333; background-color: #fcfcfc; padding: 20px; border-radius: 8px; border: 1px solid #eaeaea;">
                  <h2 style="color: #f97316; margin-bottom: 5px;">¡Buenas noticias, ${selectedOrder.clienteNombre}! 🚚💨</h2>
                  <p style="font-size: 15px;">Tu pedido con ID <strong>#${pedidoId.slice(0,8)}</strong> ha sido despachado y está en camino a la dirección:</p>
                  
                  <div style="background-color: #fff; padding: 15px; border-radius: 6px; border-left: 4px solid #f97316; margin: 20px 0;">
                    <p style="margin: 5px 0;">📍 <strong>${selectedOrder.clienteDireccion}</strong></p>
                  </div>

                  ${mensajeEntrega}

                  <div style="text-align: center; margin: 30px 0;">
                    <a href="${linkBoton}" style="background-color: #f97316; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">${textoBoton}</a>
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

      fetchPedidos();
    } catch (error) {
      console.error("Error al actualizar pedido:", error);
    }
  };

  const handleOpenModal = (prod = null) => {
    if (prod) {
      setEditingId(prod.id);
      setFormData({
        nombre: prod.nombre || '',
        descripcion: prod.descripcion || '',
        precio: prod.precio || '',
        promocion: prod.promocion || prod.discount || '',
        categoria: prod.categoria || '',
        image: prod.image || prod.imageUrl || '',
        tipoEntrega: prod.tipoEntrega || 'inmediata',
        diasFabricacion: prod.diasFabricacion || 10,
      });
    } else {
      setEditingId(null);
      setFormData({ nombre: '', descripcion: '', precio: '', promocion: '', categoria: '', image: '', tipoEntrega: 'inmediata', diasFabricacion: 10 });
    }
    setImageFile(null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
  };

  const handleOpenOrderModal = (pedido) => {
    setSelectedOrder(pedido);
    setIsOrderModalOpen(true);
  };

  const handleCloseOrderModal = () => {
    setIsOrderModalOpen(false);
    setSelectedOrder(null);
  };

  const generateInvoicePDF = async (order) => {
    const doc = new jsPDF();
    
    // Configuración básica
    doc.setFont("helvetica");

    // Fondo de agua (Logo)
    try {
      const response = await fetch('/logo.jpg');
      const blob = await response.blob();
      const base64 = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
      doc.setGState(new doc.GState({opacity: 0.1}));
      // A4 is 210 x 297 mm
      doc.addImage(base64, 'JPEG', 55, 100, 100, 100);
      doc.setGState(new doc.GState({opacity: 1.0}));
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
    doc.text("Tel: +57 320 238 6788", 14, 32);
    doc.text("Email: velitasvans@gmail.com", 14, 37);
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

    // Línea separadora
    doc.setDrawColor(200, 200, 200);
    doc.line(14, 52, 196, 52);

    // Información del cliente
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Facturado a:", 14, 62);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Nombre: ${order.clienteNombre}`, 14, 68);
    if(order.clienteCedula) doc.text(`Cédula/NIT: ${order.clienteCedula}`, 14, 73);
    doc.text(`Email: ${order.clienteEmail}`, 14, 78);
    doc.text(`Teléfono: ${order.clienteTelefono}`, 14, 83);
    doc.text(`Dirección: ${order.clienteDireccion}`, 14, 88);
    if(order.clienteCiudad) doc.text(`Ciudad: ${order.clienteCiudad}`, 14, 93);
    
    // Tabla de productos
    const tableData = (order.items || order.productos || []).map(p => [
      p.nombre || p.name || 'Producto',
      p.cantidad || p.quantity || 1,
      `$${Number(p.precio || p.price || 0).toLocaleString('es-CO')}`,
      `$${(Number(p.precio || p.price || 0) * (p.cantidad || p.quantity || 1)).toLocaleString('es-CO')}`
    ]);
    
    // Si hay costo de envío
    const envioAmount = order.envioCosto || (order.departamentoSeleccionado === 'Cundinamarca' ? 8000 : (order.departamentoSeleccionado ? 15000 : 0));
    
    autoTable(doc, {
      startY: 100,
      head: [['Producto', 'Cantidad', 'Precio Unit.', 'Subtotal']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [231, 76, 60] },
      styles: { fontSize: 10 }
    });

    // Totales
    const finalY = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(10);
    
    const subtotal = order.total - (order.incluyeEnvioEnTotal ? envioAmount : 0);
    
    doc.text(`Subtotal:`, 140, finalY);
    doc.text(`$${subtotal.toLocaleString('es-CO')}`, 170, finalY);
    
    if (envioAmount > 0) {
      doc.text(`Costo de Envío:`, 140, finalY + 6);
      doc.text(`$${Number(envioAmount).toLocaleString('es-CO')}`, 170, finalY + 6);
    }
    
    doc.setFont("helvetica", "bold");
    doc.text(`Total:`, 140, finalY + (envioAmount > 0 ? 12 : 6));
    doc.text(`$${Number(order.total).toLocaleString('es-CO')}`, 170, finalY + (envioAmount > 0 ? 12 : 6));

    // Footer
    doc.setFont("helvetica", "italic");
    doc.setFontSize(10);
    doc.setTextColor(150, 150, 150);
    doc.text("¡Gracias por iluminar tus momentos con Velitas Vanesa!", 105, 280, { align: 'center' });

    doc.save(`Recibo_VelitasVanesa_${order.id.slice(0, 8)}.pdf`);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    if (e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!isAdminUser) {
      Swal.fire('Atención', 'Debes iniciar sesión con una cuenta de administrador para realizar esta acción.', 'warning');
      return;
    }
    
    setIsSaving(true);
    try {
      let finalImageUrl = formData.image;

      // Si hay archivo, subimos a Storage
      if (imageFile) {
        const fileRef = ref(storage, `velas/${Date.now()}_${imageFile.name}`);
        await uploadBytes(fileRef, imageFile);
        finalImageUrl = await getDownloadURL(fileRef);
      }

      const productToSave = {
        nombre: formData.nombre,
        descripcion: formData.descripcion,
        precio: formData.precio,
        promocion: formData.promocion,
        categoria: formData.categoria || '',
        image: finalImageUrl,
        tipoEntrega: formData.tipoEntrega || 'inmediata',
        diasFabricacion: formData.diasFabricacion || 10,
      };

      if (editingId) {
        // Actualizar
        const docRef = doc(db, "productos", editingId);
        await updateDoc(docRef, productToSave);
      } else {
        // Crear
        await addDoc(collection(db, "productos"), productToSave);
      }

      fetchProductos();
      handleCloseModal();
    } catch (error) {
      console.error("Error al guardar producto:", error);
      Swal.fire('Error', 'Error al guardar el producto: ' + error.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id) => {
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
        await deleteDoc(doc(db, "productos", id));
        fetchProductos();
        Swal.fire('Eliminado!', 'El producto ha sido eliminado.', 'success');
      } catch (error) {
        console.error("Error al eliminar producto:", error);
        Swal.fire('Error', 'Error al eliminar el producto.', 'error');
      }
    }
  };

  const dashboardStats = useMemo(() => {
    let totalRevenue = 0;
    let pendingOrders = 0;
    const monthlySales = {};
    const productSales = {};

    const locationSales = { bogota: 0, nacional: 0 };

    pedidos.forEach(pedido => {
      totalRevenue += pedido.total || 0;
      if ((pedido.estado || 'Pendiente').toLowerCase() === 'pendiente') {
        pendingOrders += 1;
      }

      // Location computation for pie chart
      const loc = (pedido.ubicacion || 'bogota').toLowerCase();
      if (loc === 'bogota') {
        locationSales.bogota += 1;
      } else {
        locationSales.nacional += 1;
      }

      if (pedido.fecha) {
        const date = new Date(pedido.fecha.seconds ? pedido.fecha.seconds * 1000 : pedido.fecha);
        const month = date.toLocaleString('es-ES', { month: 'short', year: '2-digit' });
        monthlySales[month] = (monthlySales[month] || 0) + (pedido.total || 0);
      }

      if (pedido.items) {
        pedido.items.forEach(item => {
          const qty = item.quantity || item.cantidad || 1;
          productSales[item.nombre] = (productSales[item.nombre] || 0) + qty;
        });
      }
    });

    const locationData = [
      { name: 'Bogotá', value: locationSales.bogota },
      { name: 'Nacional', value: locationSales.nacional }
    ];

    const monthlyData = Object.keys(monthlySales).map(month => ({ name: month, Ventas: monthlySales[month] }));
    
    const topProductsData = Object.keys(productSales)
      .map(name => ({ name, Cantidad: productSales[name] }))
      .sort((a, b) => b.Cantidad - a.Cantidad)
      .slice(0, 5);

    const COLORS = ['#f97316', '#fb923c', '#fdba74', '#fed7aa', '#ffedd5'];

    const clientesMap = {};
    pedidos.forEach(pedido => {
      // Usar email o teléfono como identificador único del cliente
      const idCliente = pedido.clienteEmail || pedido.clienteTelefono || 'Desconocido';
      if (idCliente === 'Desconocido' || idCliente === 'sin-email@velitas.com') return;

      if (!clientesMap[idCliente]) {
        clientesMap[idCliente] = {
          nombre: pedido.clienteNombre || 'Sin Nombre',
          email: pedido.clienteEmail && pedido.clienteEmail !== 'sin-email@velitas.com' ? pedido.clienteEmail : 'N/A',
          telefono: pedido.clienteTelefono || 'N/A',
          direccion: pedido.clienteDireccion || 'N/A',
          totalComprado: 0,
          numeroPedidos: 0,
          ultimoPedido: pedido.fecha
        };
      }
      
      clientesMap[idCliente].totalComprado += pedido.total || 0;
      clientesMap[idCliente].numeroPedidos += 1;
      
      // Actualizar último pedido si es más reciente
      if (pedido.fecha) {
        const currentLast = clientesMap[idCliente].ultimoPedido;
        const currentDate = new Date(pedido.fecha.seconds ? pedido.fecha.seconds * 1000 : pedido.fecha).getTime();
        const lastDate = currentLast ? new Date(currentLast.seconds ? currentLast.seconds * 1000 : currentLast).getTime() : 0;
        if (currentDate > lastDate) {
          clientesMap[idCliente].ultimoPedido = pedido.fecha;
        }
      }
    });

    const clientesData = Object.values(clientesMap).sort((a, b) => b.totalComprado - a.totalComprado);

    return { totalRevenue, totalOrders: pedidos.length, pendingOrders, monthlyData, topProductsData, COLORS, clientesData, locationData };
  }, [pedidos]);

  return (
    <div className="admin-layout">
      {/* Sidebar minimalista */}
      <aside className="admin-sidebar">
        <div className="sidebar-header" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <img src="/logo.jpg" alt="Velitas Admin" style={{ height: '32px', width: 'auto', borderRadius: 0, objectFit: 'contain' }} className="sidebar-logo" />
          <h2 style={{ fontSize: '1.8rem', fontWeight: 'bold', margin: 0 }}>Velitas Admin</h2>
        </div>
        <nav className="sidebar-nav">
          <a href="#" className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('dashboard'); }}><ChartIcon /> Dashboard</a>
          <a href="#" className={`nav-item ${activeTab === 'productos' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('productos'); }}><PackageIcon /> Productos</a>
          <a href="#" className={`nav-item ${activeTab === 'pedidos' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('pedidos'); }}><ShoppingBagIcon /> Pedidos</a>
          <a href="#" className={`nav-item ${activeTab === 'clientes' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('clientes'); }}><UsersIcon /> Clientes</a>
          <a href="#" className={`nav-item ${activeTab === 'cupones' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('cupones'); }}><TagIcon /> Cupones de Descuento</a>
          <a href="#" className={`nav-item ${activeTab === 'banners' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('banners'); }}><ImageIcon /> Banners Web</a>
          <a href="#" className={`nav-item ${activeTab === 'cotizaciones' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('cotizaciones'); }}><ClipboardListIcon /> Cotizaciones Eventos</a>
          <a href="#" className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('settings'); }}><SettingsIcon /> Ajustes de Tienda</a>
        </nav>
      </aside>

      {/* Contenido Principal */}
      <main className="admin-main">
        {!isAdminUser ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2>Acceso Denegado</h2>
            <p>Por favor, inicia sesión con una cuenta de administrador para acceder a este panel.</p>
            <a href="/" className="btn-primary" style={{display: 'inline-block', marginTop: '1rem', textDecoration: 'none'}}>Ir a la Tienda</a>
          </div>
        ) : activeTab === 'dashboard' ? (
          <>
            <div className="main-header">
              <h1>Dashboard de Estadísticas</h1>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
              <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                <h3 style={{ color: '#6b7280', fontSize: '0.9rem', margin: '0 0 0.5rem 0' }}>Ingresos Totales</h3>
                <p style={{ fontSize: '1.8rem', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>${dashboardStats.totalRevenue.toLocaleString('es-CO')}</p>
              </div>
              <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                <h3 style={{ color: '#6b7280', fontSize: '0.9rem', margin: '0 0 0.5rem 0' }}>Pedidos Totales</h3>
                <p style={{ fontSize: '1.8rem', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>{dashboardStats.totalOrders}</p>
              </div>
              <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: '4px solid #f97316' }}>
                <h3 style={{ color: '#6b7280', fontSize: '0.9rem', margin: '0 0 0.5rem 0' }}>Pedidos Pendientes</h3>
                <p style={{ fontSize: '1.8rem', fontWeight: 'bold', color: '#f97316', margin: 0 }}>{dashboardStats.pendingOrders}</p>
              </div>
              <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: '4px solid #8b5cf6', cursor: 'pointer' }} onClick={(e) => { e.preventDefault(); setActiveTab('cotizaciones'); }}>
                <h3 style={{ color: '#6b7280', fontSize: '0.9rem', margin: '0 0 0.5rem 0' }}>Cotizaciones Eventos</h3>
                <p style={{ fontSize: '1.8rem', fontWeight: 'bold', color: '#8b5cf6', margin: 0 }}>
                  <ClipboardListIcon style={{ width: '1.5rem', height: '1.5rem', marginRight: '0.5rem', display: 'inline-block', verticalAlign: 'middle' }} />
                  Ver
                </p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem' }}>
              <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                <h3 style={{ marginBottom: '1.5rem', color: '#374151' }}>Ventas por Mes</h3>
                <div style={{ height: 300 }}>
                  {dashboardStats.monthlyData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={dashboardStats.monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" />
                        <YAxis tickFormatter={(value) => `$${value/1000}k`} />
                        <RechartsTooltip formatter={(value) => `$${value.toLocaleString('es-CO')}`} />
                        <Line type="monotone" dataKey="Ventas" stroke="#f97316" strokeWidth={3} activeDot={{ r: 8 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="empty-state">No hay ventas registradas aún</div>
                  )}
                </div>
              </div>

              <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                <h3 style={{ marginBottom: '1.5rem', color: '#374151' }}>Top Velas Más Vendidas</h3>
                <div style={{ height: 300 }}>
                  {dashboardStats.topProductsData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dashboardStats.topProductsData} layout="vertical" margin={{ left: 50 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                        <XAxis type="number" />
                        <YAxis dataKey="name" type="category" width={100} />
                        <RechartsTooltip />
                        <Bar dataKey="Cantidad" fill="#f97316" radius={[0, 4, 4, 0]}>
                          {dashboardStats.topProductsData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={dashboardStats.COLORS[index % dashboardStats.COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="empty-state">No hay productos vendidos aún</div>
                  )}
                </div>
              </div>

              <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                <h3 style={{ marginBottom: '1.5rem', color: '#374151' }}>Envíos por Ubicación</h3>
                <div style={{ height: 300 }}>
                  {dashboardStats.locationData.some(d => d.value > 0) ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={dashboardStats.locationData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {dashboardStats.locationData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={dashboardStats.COLORS[index % dashboardStats.COLORS.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="empty-state">No hay envíos registrados aún</div>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : activeTab === 'productos' && (
          <>
            <div className="main-header">
              <h1>Gestión de Catálogo</h1>
              <button className="btn-primary" onClick={() => handleOpenModal()}>
                <PlusIcon /> Nuevo Producto
              </button>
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
                      <th>Promoción</th>
                      <th className="text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productos.map(prod => (
                      <tr key={prod.id}>
                        <td>
                          {prod.image || prod.imageUrl ? (
                            <img src={prod.image || prod.imageUrl} alt={prod.nombre} className="table-img" />
                          ) : (
                            <div className="table-img-placeholder">Sin imagen</div>
                          )}
                        </td>
                        <td>
                          <div className="prod-name">{prod.nombre}</div>
                          <div className="product-desc">{(prod.descripcion || '').substring(0, 50)}{(prod.descripcion || '').length > 50 ? '...' : ''}</div>
                        </td>
                        <td>
                          <span style={{ backgroundColor: '#f3f4f6', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.85rem' }}>
                            {prod.categoria || 'Sin categoría'}
                          </span>
                        </td>
                        <td style={{ fontWeight: 'bold' }}>${prod.precio}</td>
                        <td>
                          {prod.promocion || prod.discount ? (
                            <span className="badge-promo">{prod.promocion || prod.discount}</span>
                          ) : (
                            <span className="text-muted">-</span>
                          )}
                        </td>
                        <td className="text-right actions-cell">
                          <button className="btn-icon edit" onClick={() => handleOpenModal(prod)} title="Editar">
                            <EditIcon />
                          </button>
                          <button className="btn-icon delete" onClick={() => handleDelete(prod.id)} title="Eliminar">
                            <TrashIcon />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {productos.length === 0 && (
                      <tr>
                        <td colSpan="5" className="text-center empty-state">
                          No hay productos en el catálogo. ¡Añade el primero!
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
              <h1>Gestión de Pedidos</h1>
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
                  {pedidos.map(pedido => (
                    <tr key={pedido.id}>
                      <td><div className="prod-name">#{pedido.id.slice(0,6)}</div></td>
                      <td>
                        <div className="prod-name">{pedido.clienteNombre || 'Cliente anónimo'}</div>
                        <div className="prod-desc">{pedido.clienteEmail || ''}</div>
                      </td>
                      <td>{pedido.fecha ? new Date(pedido.fecha.toDate ? pedido.fecha.toDate() : pedido.fecha).toLocaleDateString() : '-'}</td>
                      <td><div className="prod-price">${pedido.total}</div></td>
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
                        <button className="btn-icon" title="Descargar PDF" onClick={() => generateInvoicePDF(pedido)} style={{ color: '#10b981', marginLeft: '5px' }}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                        </button>
                      </td>
                    </tr>
                  ))}
                  {pedidos.length === 0 && (
                    <tr>
                      <td colSpan="6" className="text-center empty-state">
                        No hay pedidos en este momento.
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
              <h1>Directorio de Clientes</h1>
              <div style={{ color: '#6b7280', fontSize: '0.9rem' }}>
                Total: {dashboardStats.clientesData.length} clientes únicos
              </div>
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
                  </tr>
                </thead>
                <tbody>
                  {dashboardStats.clientesData.map((cliente, idx) => (
                    <tr key={idx}>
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
                        {cliente.ultimoPedido ? new Date(cliente.ultimoPedido.seconds ? cliente.ultimoPedido.seconds * 1000 : cliente.ultimoPedido).toLocaleDateString() : '-'}
                      </td>
                    </tr>
                  ))}
                  {dashboardStats.clientesData.length === 0 && (
                    <tr>
                      <td colSpan="6" className="text-center empty-state">
                        No hay clientes registrados aún.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === 'cupones' && <CouponsAdmin />}
        {activeTab === 'banners' && <BannersAdmin />}
        {activeTab === 'cotizaciones' && <CotizacionesAdmin />}
        {activeTab === 'settings' && <SettingsAdmin />}
      </main>

      {/* Modal para Crear/Editar */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>{editingId ? 'Editar Vela' : 'Nueva Vela'}</h2>
              <button className="btn-close" onClick={handleCloseModal}>
                <CloseIcon />
              </button>
            </div>
            
            <form onSubmit={handleSave} className="modal-form">
              {/* Carga de Imagen */}
              <div className="form-group image-upload-group">
                <label>Imagen del Producto</label>
                <div className="image-upload-area">
                  {(imageFile || formData.image) ? (
                    <div className="image-preview">
                      <img 
                        src={imageFile ? URL.createObjectURL(imageFile) : formData.image} 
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
                  <label>Promoción / Etiqueta</label>
                  <input 
                    type="text" 
                    name="promocion" 
                    value={formData.promocion} 
                    onChange={handleInputChange} 
                    placeholder="Ej. -20% o Nuevo"
                  />
                </div>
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
                {formData.tipoEntrega === 'bajo_pedido' && (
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
                )}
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
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Detalles del Pedido #{selectedOrder.id.slice(0,6)}</h2>
              <button className="btn-close" onClick={handleCloseOrderModal}>
                <CloseIcon />
              </button>
            </div>
            
            <div className="order-details-body" style={{ padding: '1.5rem' }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', fontWeight: 'bold' }}>Información del Cliente</h3>
                <p style={{ margin: '0.25rem 0' }}><strong>Nombre:</strong> {selectedOrder.clienteNombre || 'N/A'}</p>
                <p style={{ margin: '0.25rem 0' }}><strong>Email:</strong> {selectedOrder.clienteEmail || 'N/A'}</p>
                <p style={{ margin: '0.25rem 0' }}><strong>Teléfono:</strong> {selectedOrder.clienteTelefono || 'N/A'}</p>
                <p style={{ margin: '0.25rem 0' }}>
                  <strong>Dirección:</strong> {selectedOrder.clienteDireccion || 'N/A'}
                  <span style={{ 
                    marginLeft: '10px', 
                    padding: '3px 8px', 
                    borderRadius: '4px', 
                    fontSize: '0.75rem', 
                    fontWeight: 'bold', 
                    background: ((selectedOrder.clienteDireccion || '').toLowerCase().includes('bogotá') || (selectedOrder.clienteDireccion || '').toLowerCase().includes('bogota')) ? '#dcfce7' : '#e0e7ff', 
                    color: ((selectedOrder.clienteDireccion || '').toLowerCase().includes('bogotá') || (selectedOrder.clienteDireccion || '').toLowerCase().includes('bogota')) ? '#166534' : '#3730a3' 
                  }}>
                    {((selectedOrder.clienteDireccion || '').toLowerCase().includes('bogotá') || (selectedOrder.clienteDireccion || '').toLowerCase().includes('bogota')) ? 'Local (Bogotá)' : 'Envío Nacional'}
                  </span>
                </p>
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', fontWeight: 'bold' }}>Detalles de la Compra</h3>
                <p style={{ margin: '0.25rem 0' }}><strong>Fecha:</strong> {selectedOrder.fecha ? new Date(selectedOrder.fecha.toDate ? selectedOrder.fecha.toDate() : selectedOrder.fecha).toLocaleString() : 'N/A'}</p>
                <p style={{ margin: '0.25rem 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <strong>Estado en ERP:</strong> 
                  <span className={`status-badge status-${(selectedOrder.estado || 'Pendiente').toLowerCase()}`} style={{ padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                    {selectedOrder.estado || 'Pendiente'}
                  </span>
                </p>
                <p style={{ margin: '0.25rem 0' }}><strong>Total:</strong> ${selectedOrder.total}</p>
              </div>
              <div>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', fontWeight: 'bold' }}>Artículos</h3>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {(selectedOrder.items || []).map((item, idx) => (
                    <li key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #eee' }}>
                      <div>
                        <strong>{item.nombre}</strong> (x{item.cantidad || item.quantity})
                      </div>
                      <div style={{ fontWeight: '500' }}>${item.precio * (item.cantidad || item.quantity)}</div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            {/* Campos adicionales de Envío */}
            {!((selectedOrder.clienteDireccion || '').toLowerCase().includes('bogotá') || (selectedOrder.clienteDireccion || '').toLowerCase().includes('bogota')) && (
              <div style={{ padding: '0 1.5rem 1.5rem 1.5rem' }}>
                <div style={{ background: '#f9f9f9', padding: '1rem', borderRadius: '8px', borderLeft: '4px solid #3730a3' }}>
                  <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem', fontWeight: 'bold', color: '#3730a3' }}>Datos de Envío Nacional</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <input 
                        type="text" 
                        placeholder="Transportadora (ej. Interrapidisimo)" 
                        value={selectedOrder.transportadora || ''}
                        onChange={(e) => setSelectedOrder({...selectedOrder, transportadora: e.target.value})}
                        style={{ flex: 1, padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc', fontSize: '0.9rem' }}
                      />
                      <input 
                        type="text" 
                        placeholder="Número de Guía" 
                        value={selectedOrder.guiaEnvio || selectedOrder.guia || ''}
                        onChange={(e) => setSelectedOrder({...selectedOrder, guiaEnvio: e.target.value})}
                        style={{ flex: 1, padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc', fontSize: '0.9rem' }}
                      />
                    </div>
                    <input 
                      type="url" 
                      placeholder="Link de rastreo (ej. https://rastreo.interrapidisimo.com...)" 
                      value={selectedOrder.linkRastreo || ''}
                      onChange={(e) => setSelectedOrder({...selectedOrder, linkRastreo: e.target.value})}
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc', fontSize: '0.9rem', boxSizing: 'border-box' }}
                    />
                  </div>
                  <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: '0.5rem', marginBottom: 0 }}>*Llenar estos campos antes de cambiar el estado a "Enviado" para incluirlos en el correo.</p>
                </div>
              </div>
            )}
            <div className="modal-actions" style={{ padding: '1rem 1.5rem', borderTop: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <label style={{ fontWeight: 'bold', fontSize: '0.9rem', color: '#4b5563', whiteSpace: 'nowrap' }}>Cambiar estado:</label>
                <CustomStatusDropdown 
                  value={selectedOrder.estado || 'Pendiente'}
                  options={['Pendiente', 'Procesando', 'Enviado', 'Entregado', 'Cancelado']}
                  onChange={(val) => handleStatusChange(selectedOrder.id, val)}
                  direction="up"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Admin;
