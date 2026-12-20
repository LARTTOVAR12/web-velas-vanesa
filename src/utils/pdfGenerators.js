import { SEASON_THEMES } from './seasonThemes';
import { formatCOP, getProductPriceBounds, toDateSafe } from './storeHelpers';

const loadImageAsDataUrl = (url) =>
  new Promise((resolve) => {
    if (!url) return resolve(null);
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const timer = setTimeout(() => finish(null), 4000);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      clearTimeout(timer);
      try {
        const canvas = document.createElement('canvas');
        const maxDim = 420;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        finish(canvas.toDataURL('image/jpeg', 0.82));
      } catch {
        finish(null);
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      finish(null);
    };
    img.src = url;
  });

const hexToRgb = (hex) => {
  const clean = String(hex || '#9a6234').replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  if (Number.isNaN(num)) return [154, 98, 52];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
};

export async function downloadCatalogPdf({ products = [], storeConfig = {} }) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const theme = SEASON_THEMES[storeConfig.seasonTheme] || SEASON_THEMES.clasica;
  const [rP, gP, bP] = hexToRgb(theme.preview.primary);
  const [rB, gB, bB] = hexToRgb(theme.preview.bannerBg);

  const activeProducts = products.filter((p) => {
    if (!p || p.estado === 'borrador' || p.activo === false) return false;
    const st = Number(p.stock);
    return Number.isNaN(st) || st > 0;
  });

  // --- PORTADA ---
  doc.setFillColor(rB, gB, bB);
  doc.rect(0, 0, 210, 297, 'F');

  doc.setDrawColor(235, 200, 140);
  doc.setLineWidth(0.7);
  doc.rect(14, 14, 182, 269);

  doc.setTextColor(253, 230, 138);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(
    theme.id === 'clasica' ? 'CATÁLOGO OFICIAL' : `CATÁLOGO ESPECIAL · ${theme.name.toUpperCase()}`,
    105,
    58,
    { align: 'center' }
  );

  doc.setTextColor(255, 255, 255);
  doc.setFont('times', 'bold');
  doc.setFontSize(34);
  doc.text('Velitas Vanesa', 105, 82, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.setTextColor(235, 235, 235);
  doc.text('Velas aromáticas artesanales de cera de soja', 105, 95, { align: 'center' });

  const coverUrl = theme.hero?.image || '/logo.jpg';
  const coverData = await loadImageAsDataUrl(coverUrl);
  if (coverData) {
    doc.addImage(coverData, 'JPEG', 55, 112, 100, 112);
  }

  doc.setTextColor(253, 230, 138);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  const wa = storeConfig.whatsappNumber || '+57 322 857 5725';
  doc.text(`Pedidos por WhatsApp: ${wa}`, 105, 246, { align: 'center' });
  doc.setTextColor(230, 230, 230);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Tienda online: https://velas-vanesa-lt.web.app', 105, 255, { align: 'center' });
  doc.text(`${activeProducts.length} creaciones disponibles · ${new Date().toLocaleDateString('es-CO')}`, 105, 265, { align: 'center' });

  // --- PÁGINAS DE PRODUCTOS (6 por página en grilla 2x3) ---
  const perPage = 6;
  for (let i = 0; i < activeProducts.length; i += perPage) {
    doc.addPage();
    doc.setFillColor(252, 249, 248);
    doc.rect(0, 0, 210, 297, 'F');

    doc.setFillColor(rB, gB, bB);
    doc.rect(0, 0, 210, 16, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('VELITAS VANESA · CATÁLOGO DE VELAS ARTESANALES', 14, 10.5);
    doc.text(`Pág. ${Math.floor(i / perPage) + 2}`, 196, 10.5, { align: 'right' });

    const slice = activeProducts.slice(i, i + perPage);
    const imgs = await Promise.all(slice.map((p) => loadImageAsDataUrl(p.image || p.imageUrl || '/logo.jpg')));

    slice.forEach((prod, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 14 + col * 93;
      const y = 24 + row * 87;
      const w = 88;
      const h = 82;

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(225, 215, 205);
      doc.roundedRect(x, y, w, h, 3, 3, 'FD');

      if (imgs[idx]) {
        doc.addImage(imgs[idx], 'JPEG', x + 4, y + 4, 34, 42);
      }

      const tx = x + 41;
      const maxTw = w - 44;
      doc.setTextColor(rP, gP, bP);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text(String(prod.categoria || 'Vela Artesanal').toUpperCase().slice(0, 24), tx, y + 9);

      doc.setTextColor(28, 27, 27);
      doc.setFont('times', 'bold');
      doc.setFontSize(11);
      const nameLines = doc.splitTextToSize(String(prod.nombre || 'Vela'), maxTw);
      doc.text(nameLines.slice(0, 2), tx, y + 15);

      const { minPrice, maxPrice, hasRange } = getProductPriceBounds(prod);
      const priceText = hasRange
        ? `$${formatCOP(minPrice)} - $${formatCOP(maxPrice)}`
        : `$${formatCOP(minPrice)} COP`;
      doc.setTextColor(rP, gP, bP);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text(priceText, tx, y + 30);

      if (prod.promocion || prod.discount) {
        doc.setFillColor(rP, gP, bP);
        doc.roundedRect(tx, y + 34, Math.min(maxTw, 36), 6, 1.5, 1.5, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(7);
        doc.text(String(prod.promocion || prod.discount).slice(0, 18), tx + 2, y + 38.2);
      }

      doc.setTextColor(85, 75, 68);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      const desc = doc.splitTextToSize(String(prod.descripcion || 'Cera de soja 100% natural hecha a mano.'), w - 8);
      doc.text(desc.slice(0, 3), x + 4, y + 53);

      const aromasList = Array.isArray(prod.aromas) ? prod.aromas.slice(0, 4).join(', ') : (prod.aroma || '');
      if (aromasList) {
        doc.setTextColor(110, 95, 85);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.2);
        doc.text(`Aromas: ${aromasList}`.slice(0, 52), x + 4, y + 77);
      }
    });
  }

  doc.save(`Catalogo_Velitas_Vanesa_${theme.id}.pdf`);
}

export async function downloadOrderReceiptPdf(order, storeConfig = {}) {
  if (!order) return;
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });

  // Header
  doc.setFillColor(28, 27, 27);
  doc.rect(0, 0, 148, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('times', 'bold');
  doc.setFontSize(16);
  doc.text('Velitas Vanesa', 12, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Comprobante de Pedido · Velas Artesanales', 12, 18);
  doc.setFont('helvetica', 'bold');
  doc.text(`#${String(order.id || '').slice(0, 8).toUpperCase()}`, 136, 13, { align: 'right' });

  let y = 33;
  doc.setTextColor(40, 40, 40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Datos del pedido', 12, y);
  y += 5.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const fechaStr = toDateSafe(order.fecha)?.toLocaleString('es-CO') || String(order.fecha || '');
  doc.text(`Fecha: ${fechaStr}`, 12, y); y += 4.8;
  doc.text(`Cliente: ${order.clienteNombre || 'Cliente'}`, 12, y); y += 4.8;
  if (order.clienteTelefono) { doc.text(`Teléfono: ${order.clienteTelefono}`, 12, y); y += 4.8; }
  if (order.clienteDireccion) {
    const dirLines = doc.splitTextToSize(`Dirección: ${order.clienteDireccion}`, 124);
    doc.text(dirLines.slice(0, 2), 12, y);
    y += dirLines.slice(0, 2).length * 4.5;
  }
  doc.text(`Método de pago: ${order.metodoPago || 'N/A'}  |  Estado: ${order.estado || 'Pendiente'}`, 12, y);
  y += 7;

  // Productos
  doc.setDrawColor(215, 200, 185);
  doc.line(12, y, 136, y);
  y += 5.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Productos', 12, y);
  doc.text('Subtotal', 136, y, { align: 'right' });
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  const items = Array.isArray(order.items) ? order.items : [];
  items.slice(0, 12).forEach((item) => {
    const qty = Number(item.quantity || item.cantidad || 1);
    const price = Number(item.precio || 0);
    const label = `${qty}x ${String(item.nombre || 'Vela').slice(0, 48)}`;
    doc.text(label, 12, y);
    doc.text(`$${formatCOP(price * qty)}`, 136, y, { align: 'right' });
    y += 5;
  });

  y += 2;
  doc.line(12, y, 136, y);
  y += 5.5;

  if (order.subtotal != null) {
    doc.text('Subtotal:', 92, y);
    doc.text(`$${formatCOP(order.subtotal)}`, 136, y, { align: 'right' });
    y += 4.8;
  }
  if (Number(order.descuento) > 0) {
    doc.setTextColor(5, 150, 105);
    doc.text('Descuento:', 92, y);
    doc.text(`-$${formatCOP(order.descuento)}`, 136, y, { align: 'right' });
    doc.setTextColor(40, 40, 40);
    y += 4.8;
  }
  if (order.costoEnvio != null) {
    doc.text('Envío:', 92, y);
    doc.text(Number(order.costoEnvio) === 0 ? 'Gratis / Contra entrega' : `$${formatCOP(order.costoEnvio)}`, 136, y, { align: 'right' });
    y += 5.5;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(154, 98, 52);
  doc.text('TOTAL:', 92, y);
  doc.text(`$${formatCOP(order.total)} COP`, 136, y, { align: 'right' });
  y += 9;

  // Dedicatoria si existe
  if (order.dedicatoria && (order.dedicatoria.para || order.dedicatoria.mensaje || order.dedicatoria.de)) {
    const d = order.dedicatoria;
    doc.setFillColor(255, 250, 245);
    doc.setDrawColor(190, 145, 105);
    doc.roundedRect(12, y, 124, 24, 2, 2, 'FD');
    doc.setTextColor(154, 98, 52);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.text('Tarjeta Dedicatoria Incluida', 16, y + 5.5);
    doc.setTextColor(50, 50, 50);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`Para: ${d.para || 'Especial'}   |   De: ${d.de || 'Cliente'}`.slice(0, 72), 16, y + 10.5);
    const mLines = doc.splitTextToSize(`"${d.mensaje || ''}"`, 116);
    doc.text(mLines.slice(0, 2), 16, y + 15.5);
  }

  // Footer
  doc.setTextColor(120, 120, 120);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`Gracias por apoyar el arte hecho a mano · WhatsApp ${storeConfig.whatsappNumber || '+57 322 857 5725'}`, 74, 198, { align: 'center' });
  doc.text(`Código completo de seguimiento: ${order.id || ''}`, 74, 203, { align: 'center' });

  doc.save(`Recibo_VelitasVanesa_${String(order.id || 'pedido').slice(0, 8)}.pdf`);
}
