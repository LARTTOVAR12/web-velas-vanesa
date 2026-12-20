import { formatCOP, isSafeHttpUrl } from './storeHelpers.js';

const EMAILJS_ENDPOINT = 'https://api.emailjs.com/api/v1.0/email/send';
const EMAILJS_TOKEN_REGEX = /^[A-Za-z0-9_.-]{3,100}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidEmailJsToken = (value) =>
  typeof value === 'string' && EMAILJS_TOKEN_REGEX.test(value.trim());

export const isValidRecipientEmail = (email) => {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean || clean === 'sin-email@velitas.com') return false;
  return EMAIL_REGEX.test(clean);
};

export const isEmailJsConfigured = (config) => {
  if (!config || !config.emailjsEnabled) return false;
  return (
    isValidEmailJsToken(config.emailjsServiceId) &&
    isValidEmailJsToken(config.emailjsPublicKey) &&
    isValidEmailJsToken(config.emailjsOrderTemplateId)
  );
};

export const RECOMMENDED_EMAILJS_HTML = `<div style="font-family: Arial, Helvetica, sans-serif; max-width: 600px; margin: 0 auto; color: #2b2118; background-color: #faf7f4; padding: 24px; border-radius: 12px; border: 1px solid #ece3da;">
  <div style="text-align: center; padding-bottom: 16px; border-bottom: 1px solid #e7dbd0;">
    <h1 style="margin: 0; font-size: 22px; color: #9a6234;">Velitas Vanesa</h1>
    <p style="margin: 4px 0 0; font-size: 13px; color: #7c6f64;">Velas artesanales hechas con amor</p>
  </div>

  <div style="background: #ffffff; border-radius: 10px; padding: 20px; margin-top: 18px; border: 1px solid #f0e8e0;">
    <h2 style="margin: 0 0 8px; font-size: 19px; color: #2b2118;">{{title}}</h2>
    <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4b5563;">{{intro}}</p>

    <div style="background: #fffaf5; border-left: 4px solid #9a6234; padding: 12px 14px; border-radius: 6px; margin-bottom: 16px; font-size: 13px; line-height: 1.6;">
      <div><strong>Pedido:</strong> {{order_short_id}} (Código completo: {{order_id}})</div>
      <div><strong>Estado:</strong> {{status}}</div>
      <div><strong>Pago:</strong> {{payment_method}}</div>
    </div>

    <div style="margin-bottom: 14px;">
      <div style="font-size: 13px; font-weight: bold; color: #9a6234; text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 6px;">Detalle</div>
      <div style="font-size: 13px; line-height: 1.65; color: #374151; white-space: pre-line;">{{items_text}}</div>
    </div>

    <div style="margin-bottom: 14px; padding-top: 10px; border-top: 1px solid #f3f4f6;">
      <div style="font-size: 14px; font-weight: bold; color: #1f2937; white-space: pre-line; line-height: 1.6;">{{totals_text}}</div>
    </div>

    <div style="background: #f9fafb; padding: 12px 14px; border-radius: 8px; font-size: 13px; color: #374151; white-space: pre-line; line-height: 1.6; margin-bottom: 16px;">{{shipping_info}}</div>

    <p style="font-size: 13px; color: #6b7280; white-space: pre-line; margin: 0 0 18px;">{{extra_note}}</p>

    <div style="text-align: center; margin: 22px 0 6px;">
      <a href="{{cta_url}}" style="display: inline-block; background-color: #9a6234; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 14px; padding: 12px 24px; border-radius: 8px;">{{cta_text}}</a>
    </div>
  </div>

  <p style="text-align: center; font-size: 12px; color: #8c7b6b; margin: 18px 0 0;">
    ¿Tienes dudas? Escríbenos por WhatsApp al {{store_whatsapp}} o responde a {{store_email}}.
  </p>
</div>`;

export const sendEmailJs = async ({ serviceId, templateId, publicKey, templateParams }) => {
  const cleanService = String(serviceId || '').trim();
  const cleanTemplate = String(templateId || '').trim();
  const cleanKey = String(publicKey || '').trim();

  if (!isValidEmailJsToken(cleanService) || !isValidEmailJsToken(cleanTemplate) || !isValidEmailJsToken(cleanKey)) {
    return { ok: false, error: 'Credenciales de EmailJS incompletas o inválidas.' };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(EMAILJS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: cleanService,
        template_id: cleanTemplate,
        user_id: cleanKey,
        template_params: templateParams
      }),
      signal: controller.signal
    });

    if (!response.ok) {
      const errorText = (await response.text().catch(() => '')).trim();
      return {
        ok: false,
        error: errorText || `EmailJS respondió con código ${response.status}`
      };
    }

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error?.name === 'AbortError'
        ? 'Tiempo de espera agotado al conectar con EmailJS.'
        : (error?.message || 'Error de red al enviar el correo.')
    };
  } finally {
    clearTimeout(timeoutId);
  }
};

const formatOrderItemsText = (items = []) => {
  if (!Array.isArray(items) || items.length === 0) return 'Sin productos detallados';
  return items.slice(0, 20).map((item) => {
    const qty = Number(item.quantity) || 1;
    const price = Number(item.precio) || 0;
    const baseName = String(item.nombre || 'Vela');
    const variantParts = [];
    if (item.tamano && !baseName.includes(item.tamano)) variantParts.push(item.tamano);
    if (item.aroma && !baseName.includes(item.aroma)) variantParts.push(item.aroma);
    const variantSuffix = variantParts.length > 0 ? ` (${variantParts.join(' · ')})` : '';
    return `• ${qty}x ${baseName}${variantSuffix} — $${formatCOP(price * qty)}`;
  }).join('\n') + (items.length > 20 ? `\n+ ${items.length - 20} productos adicionales` : '');
};

const formatOrderTotalsText = (orderData = {}) => {
  const lines = [];
  if (orderData.subtotal !== undefined) {
    lines.push(`Subtotal: $${formatCOP(orderData.subtotal)}`);
  }
  if (orderData.costoEnvio !== undefined) {
    const env = Number(orderData.costoEnvio) || 0;
    const isNacional = orderData.ubicacion === 'nacional';
    lines.push(`Envío: ${isNacional ? 'Contra entrega (transportadora)' : (env === 0 ? 'Gratis' : `$${formatCOP(env)}`)}`);
  }
  const descTotal = Math.max(0, Number(orderData.descuento) || 0);
  const descVol = Math.max(0, Number(orderData.descuentoVolumen) || 0);
  const descCoupon = Math.max(0, descTotal - descVol);
  if (descVol > 0) {
    lines.push(`Descuento por volumen: -$${formatCOP(descVol)}`);
  }
  if (descCoupon > 0) {
    const label = orderData.cupon ? `Descuento cupón (${orderData.cupon})` : 'Descuento';
    lines.push(`${label}: -$${formatCOP(descCoupon)}`);
  }
  lines.push(`TOTAL: $${formatCOP(orderData.total || 0)}`);
  return lines.join('\n');
};

export const sendOrderConfirmationEmail = async ({ config, orderId, orderData, whatsappClean }) => {
  if (!isEmailJsConfigured(config)) return { ok: false, skipped: true };
  if (!isValidRecipientEmail(orderData?.clienteEmail)) return { ok: false, skipped: true };

  const shortId = `#${String(orderId || '').slice(0, 6)}`;
  const clienteNombre = String(orderData.clienteNombre || 'Cliente').trim();
  const storeEmail = String(config.contactEmail || 'velitasvans@gmail.com').trim();
  const storeWhatsapp = String(config.whatsappNumber || '+573228575725').trim();
  const waDigits = whatsappClean || storeWhatsapp.replace(/\D/g, '') || '573228575725';
  const waUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(`Hola Velitas Vanesa, quiero consultar el estado de mi pedido ${orderId}`)}`;

  const shippingLines = [
    `Dirección: ${orderData.clienteDireccion || 'Por confirmar'}`,
    `Destino: ${orderData.ubicacion === 'nacional' ? 'Envío nacional (transportadora)' : 'Bogotá y Sabana'}`
  ];
  const extraLines = [];
  if (orderData.notaPedido) extraLines.push(`Nota / Dedicatoria: ${orderData.notaPedido}`);
  extraLines.push('Puedes rastrear tu pedido en nuestra tienda usando tu código completo.');

  return sendEmailJs({
    serviceId: config.emailjsServiceId,
    templateId: config.emailjsOrderTemplateId,
    publicKey: config.emailjsPublicKey,
    templateParams: {
      to_email: orderData.clienteEmail.trim(),
      to_name: clienteNombre,
      from_name: 'Velitas Vanesa',
      reply_to: storeEmail,
      subject: `Confirmación de pedido ${shortId} — Velitas Vanesa`,
      title: `¡Gracias por tu compra, ${clienteNombre}!`,
      intro: 'Hemos recibido tu pedido correctamente y ya lo estamos preparando con mucho detalle.',
      order_id: String(orderId || ''),
      order_short_id: shortId,
      status: orderData.estado || 'Pendiente',
      payment_method: orderData.metodoPago || 'Por confirmar',
      items_text: formatOrderItemsText(orderData.items),
      totals_text: formatOrderTotalsText(orderData),
      shipping_info: shippingLines.join('\n'),
      extra_note: extraLines.join('\n'),
      cta_text: 'Consultar por WhatsApp',
      cta_url: waUrl,
      store_whatsapp: storeWhatsapp,
      store_email: storeEmail
    }
  });
};

export const sendAdminNewOrderEmail = async ({ config, orderId, orderData }) => {
  if (!isEmailJsConfigured(config) || !config.emailjsNotifyAdmin) return { ok: false, skipped: true };
  const adminEmail = String(config.contactEmail || '').trim();
  if (!isValidRecipientEmail(adminEmail)) return { ok: false, skipped: true };

  const shortId = `#${String(orderId || '').slice(0, 6)}`;
  const clienteNombre = String(orderData?.clienteNombre || 'Cliente').trim();
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://velas-vanesa-lt.web.app';
  const shippingLines = [
    `Cliente: ${clienteNombre}`,
    `Teléfono: ${orderData?.clienteTelefono || 'N/A'}`,
    `Correo cliente: ${orderData?.clienteEmail || 'N/A'}`,
    `Dirección: ${orderData?.clienteDireccion || 'N/A'} (${orderData?.ubicacion === 'nacional' ? 'Nacional' : 'Bogotá y Sabana'})`
  ];
  const extraLines = [];
  if (orderData?.notaPedido) extraLines.push(`Nota / Dedicatoria: ${orderData.notaPedido}`);
  if (orderData?.comprobanteUrl && isSafeHttpUrl(orderData.comprobanteUrl)) {
    extraLines.push(`Comprobante adjunto: ${orderData.comprobanteUrl}`);
  }

  return sendEmailJs({
    serviceId: config.emailjsServiceId,
    templateId: config.emailjsOrderTemplateId,
    publicKey: config.emailjsPublicKey,
    templateParams: {
      to_email: adminEmail,
      to_name: 'Administrador Velitas Vanesa',
      from_name: 'Tienda Velitas Vanesa',
      reply_to: isValidRecipientEmail(orderData?.clienteEmail) ? orderData.clienteEmail.trim() : adminEmail,
      subject: `Nuevo pedido ${shortId} — ${clienteNombre} ($${formatCOP(orderData?.total || 0)})`,
      title: `¡Nuevo pedido recibido (${shortId})!`,
      intro: `${clienteNombre} realizó un pedido por $${formatCOP(orderData?.total || 0)}.`,
      order_id: String(orderId || ''),
      order_short_id: shortId,
      status: orderData?.estado || 'Pendiente',
      payment_method: orderData?.metodoPago || 'Por confirmar',
      items_text: formatOrderItemsText(orderData?.items),
      totals_text: formatOrderTotalsText(orderData),
      shipping_info: shippingLines.join('\n'),
      extra_note: extraLines.join('\n') || 'Ingresa al panel administrador para revisar y gestionar este pedido.',
      cta_text: 'Abrir Panel Admin',
      cta_url: `${origin}/admin`,
      store_whatsapp: String(config.whatsappNumber || '+573228575725').trim(),
      store_email: adminEmail
    }
  });
};

export const sendOrderStatusEmail = async ({ config, orderId, orderData, whatsappClean, isLocalBogota }) => {
  if (!isEmailJsConfigured(config)) return { ok: false, skipped: true };
  if (!isValidRecipientEmail(orderData?.clienteEmail)) return { ok: false, skipped: true };

  const shortId = `#${String(orderId || '').slice(0, 6)}`;
  const estado = orderData.estado || 'Pendiente';
  const clienteNombre = String(orderData.clienteNombre || 'Cliente').trim();
  const storeEmail = String(config.contactEmail || 'velitasvans@gmail.com').trim();
  const storeWhatsapp = String(config.whatsappNumber || '+573228575725').trim();
  const waDigits = whatsappClean || storeWhatsapp.replace(/\D/g, '') || '573228575725';
  const guiaVal = String(orderData.guiaEnvio || orderData.guia || '').trim();
  const transportadora = String(orderData.transportadora || '').trim();
  const hasValidTrackingLink = isSafeHttpUrl(orderData.linkRastreo);

  const statusMeta = {
    Pendiente: {
      subject: `Resumen de tu pedido ${shortId} — Velitas Vanesa`,
      title: `Hola ${clienteNombre}, recibimos tu pedido`,
      intro: 'Tu pedido está registrado y pendiente de confirmación/preparación.'
    },
    Procesando: {
      subject: `Estamos preparando tu pedido ${shortId} — Velitas Vanesa`,
      title: `¡Tu pedido ${shortId} está en preparación!`,
      intro: 'Estamos alistando y empacando tus velas con mucho cuidado para despacharlas pronto.'
    },
    Enviado: {
      subject: `Tu pedido ${shortId} está en camino — Velitas Vanesa`,
      title: `¡Buenas noticias, ${clienteNombre}! Tu pedido va en camino`,
      intro: isLocalBogota
        ? 'Tu pedido ya salió para entrega en Bogotá y Sabana. Nosotros mismos coordinaremos la entrega.'
        : 'Tu paquete ya fue despachado con la transportadora rumbo a tu dirección.'
    },
    Entregado: {
      subject: `Pedido ${shortId} entregado — ¡Gracias por elegir Velitas Vanesa!`,
      title: `¡Esperamos que disfrutes tus velas, ${clienteNombre}!`,
      intro: 'Tu pedido fue marcado como entregado. Gracias por confiar en Velitas Vanesa.'
    },
    Cancelado: {
      subject: `Actualización sobre tu pedido ${shortId} — Velitas Vanesa`,
      title: `Pedido ${shortId} cancelado`,
      intro: 'Tu pedido ha sido marcado como cancelado. Si tienes alguna inquietud, contáctanos por WhatsApp.'
    }
  };

  const meta = statusMeta[estado] || {
    subject: `Actualización de tu pedido ${shortId} (${estado}) — Velitas Vanesa`,
    title: `Actualización de tu pedido ${shortId}`,
    intro: `El estado actual de tu pedido es: ${estado}.`
  };

  const shippingLines = [`Dirección: ${orderData.clienteDireccion || 'Dirección registrada'}`];
  if (isLocalBogota) {
    shippingLines.push('Entrega: Domicilio directo en Bogotá y Sabana');
  } else {
    if (transportadora) shippingLines.push(`Transportadora: ${transportadora}`);
    if (guiaVal) shippingLines.push(`Número de guía: ${guiaVal}`);
    if (hasValidTrackingLink) shippingLines.push(`Enlace de rastreo: ${orderData.linkRastreo}`);
  }

  const ctaText = !isLocalBogota && hasValidTrackingLink
    ? 'Rastrear envío'
    : 'Consultar por WhatsApp';
  const ctaUrl = !isLocalBogota && hasValidTrackingLink
    ? orderData.linkRastreo
    : `https://wa.me/${waDigits}?text=${encodeURIComponent(`Hola Velitas Vanesa, consulto por mi pedido ${orderId}`)}`;

  const templateId = isValidEmailJsToken(config.emailjsShippingTemplateId)
    ? config.emailjsShippingTemplateId
    : config.emailjsOrderTemplateId;

  return sendEmailJs({
    serviceId: config.emailjsServiceId,
    templateId,
    publicKey: config.emailjsPublicKey,
    templateParams: {
      to_email: orderData.clienteEmail.trim(),
      to_name: clienteNombre,
      from_name: 'Velitas Vanesa',
      reply_to: storeEmail,
      subject: meta.subject,
      title: meta.title,
      intro: meta.intro,
      order_id: String(orderId || ''),
      order_short_id: shortId,
      status: estado,
      payment_method: orderData.metodoPago || 'Registrado',
      items_text: formatOrderItemsText(orderData.items),
      totals_text: formatOrderTotalsText(orderData),
      shipping_info: shippingLines.join('\n'),
      extra_note: 'Gracias por apoyar el trabajo artesanal de Velitas Vanesa.',
      cta_text: ctaText,
      cta_url: ctaUrl,
      store_whatsapp: storeWhatsapp,
      store_email: storeEmail
    }
  });
};

export const sendRestockAlertEmail = async ({ config, alerta }) => {
  if (!isEmailJsConfigured(config)) return { ok: false, skipped: true };
  if (!isValidRecipientEmail(alerta?.contacto)) return { ok: false, skipped: true };

  const storeEmail = String(config.contactEmail || 'velitasvans@gmail.com').trim();
  const storeWhatsapp = String(config.whatsappNumber || '+573228575725').trim();
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://velas-vanesa-lt.web.app';
  const productUrl = `${origin}/producto/${encodeURIComponent(alerta.productId || '')}`;
  const customerName = String(alerta.nombre || 'Hola').trim();

  return sendEmailJs({
    serviceId: config.emailjsServiceId,
    templateId: config.emailjsOrderTemplateId,
    publicKey: config.emailjsPublicKey,
    templateParams: {
      to_email: alerta.contacto.trim(),
      to_name: customerName,
      from_name: 'Velitas Vanesa',
      reply_to: storeEmail,
      subject: `¡Ya volvió "${alerta.productNombre}"! — Velitas Vanesa`,
      title: `¡Buenas noticias${alerta.nombre ? `, ${alerta.nombre}` : ''}!`,
      intro: `La vela "${alerta.productNombre}" que estabas esperando ya se encuentra nuevamente disponible en nuestra tienda.`,
      order_id: 'Alerta de stock',
      order_short_id: 'Disponible',
      status: 'En stock',
      payment_method: 'Tienda en línea',
      items_text: `• ${alerta.productNombre} — Disponible nuevamente`,
      totals_text: 'Unidades limitadas hechas artesanalmente.',
      shipping_info: 'Envíos a Bogotá, Sabana y toda Colombia.',
      extra_note: 'Haz clic en el botón de abajo para verla antes de que se agote.',
      cta_text: 'Ver vela en la tienda',
      cta_url: productUrl,
      store_whatsapp: storeWhatsapp,
      store_email: storeEmail
    }
  });
};

export const sendTestEmail = async ({ config, targetEmail }) => {
  const recipient = String(targetEmail || config?.contactEmail || '').trim();
  if (!isValidRecipientEmail(recipient)) {
    return { ok: false, error: 'Ingresa un correo destino válido para la prueba.' };
  }

  const storeEmail = String(config?.contactEmail || recipient).trim();
  const storeWhatsapp = String(config?.whatsappNumber || '+573228575725').trim();
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://velas-vanesa-lt.web.app';

  return sendEmailJs({
    serviceId: config?.emailjsServiceId,
    templateId: config?.emailjsOrderTemplateId,
    publicKey: config?.emailjsPublicKey,
    templateParams: {
      to_email: recipient,
      to_name: 'Prueba Velitas Vanesa',
      from_name: 'Velitas Vanesa',
      reply_to: storeEmail,
      subject: 'Correo de prueba — Velitas Vanesa (EmailJS activo)',
      title: '¡Tu conexión con EmailJS funciona perfecto!',
      intro: 'Este es un correo de prueba enviado desde Admin → Ajustes de Velitas Vanesa.',
      order_id: 'TEST-123456',
      order_short_id: '#TEST01',
      status: 'Conectado',
      payment_method: 'Nequi (ejemplo)',
      items_text: '• 2x Vela Artesanal Lavanda (Mediana · Lavanda) — $76.000',
      totals_text: 'Subtotal: $76.000\nEnvío: Gratis\nTOTAL: $76.000',
      shipping_info: 'Dirección: Calle de ejemplo #12-34, Bogotá\nDestino: Bogotá y Sabana',
      extra_note: 'Tus clientes recibirán correos automáticos al confirmar pedidos y al ser despachados.',
      cta_text: 'Ir a Velitas Vanesa',
      cta_url: origin,
      store_whatsapp: storeWhatsapp,
      store_email: storeEmail
    }
  });
};

export const sendClubWelcomeEmail = async ({ config, subscriberEmail, subscriberName, couponCode }) => {
  if (!isEmailJsConfigured(config)) return { ok: false, skipped: true };
  if (!isValidRecipientEmail(subscriberEmail)) return { ok: false, skipped: true };

  const storeEmail = String(config.contactEmail || 'velitasvans@gmail.com').trim();
  const storeWhatsapp = String(config.whatsappNumber || '+573228575725').trim();
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://velas-vanesa-lt.web.app';
  const cleanName = String(subscriberName || '').trim();
  const cleanCoupon = String(couponCode || '').trim().toUpperCase();

  return sendEmailJs({
    serviceId: config.emailjsServiceId,
    templateId: config.emailjsOrderTemplateId,
    publicKey: config.emailjsPublicKey,
    templateParams: {
      to_email: subscriberEmail.trim(),
      to_name: cleanName || 'Bienvenida/o al Club',
      from_name: 'Velitas Vanesa',
      reply_to: storeEmail,
      subject: cleanCoupon
        ? `¡Bienvenido al Club Velitas Vanesa! Tu cupón: ${cleanCoupon}`
        : '¡Bienvenido al Club Velitas Vanesa!',
      title: `¡Gracias por unirte${cleanName ? `, ${cleanName}` : ''}!`,
      intro: 'Ya haces parte del Club Velitas Vanesa. Recibirás lanzamientos exclusivos, fechas especiales y beneficios para tus pedidos.',
      order_id: 'Club de Clientes',
      order_short_id: cleanCoupon || 'Miembro VIP',
      status: 'Suscripción activa',
      payment_method: 'Beneficio exclusivo',
      items_text: cleanCoupon
        ? `• Cupón de bienvenida: ${cleanCoupon}\n• Úsalo en el carrito al realizar tu compra.`
        : '• Acceso anticipado a colecciones de temporada y descuentos especiales.',
      totals_text: cleanCoupon ? `Código listo para usar: ${cleanCoupon}` : '¡Gracias por apoyar el trabajo artesanal!',
      shipping_info: 'Envíos a Bogotá, Sabana y toda Colombia.',
      extra_note: 'Si deseas darte de baja en cualquier momento, solo respóndenos a este correo o por WhatsApp.',
      cta_text: 'Explorar la tienda',
      cta_url: origin,
      store_whatsapp: storeWhatsapp,
      store_email: storeEmail
    }
  });
};
