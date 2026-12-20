import { SEASON_THEMES } from './seasonThemes';
import { formatCOP, getProductPriceBounds } from './storeHelpers';

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

const drawRoundedRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

const wrapText = (ctx, text, maxWidth, maxLines = 2) => {
  const words = String(text || '').trim().split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
};

export async function downloadSocialProductCard({
  product,
  format = 'post', // 'post' (1080x1080) | 'story' (1080x1920)
  seasonThemeId = 'clasica',
  instagramHandle = '@velitas_vans'
}) {
  const isStory = format === 'story';
  const width = 1080;
  const height = isStory ? 1920 : 1080;
  const theme = SEASON_THEMES[seasonThemeId] || SEASON_THEMES.clasica;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Fondo degradado de temporada
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, theme.preview.surface);
  bgGrad.addColorStop(1, theme.preview.accentSoft);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Marco superior de temporada
  const bannerH = isStory ? 110 : 84;
  ctx.fillStyle = theme.preview.bannerBg;
  ctx.fillRect(0, 0, width, bannerH);
  ctx.fillStyle = theme.preview.bannerText;
  ctx.font = '700 30px "DM Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const topLabel = theme.id === 'clasica'
    ? 'VELITAS VANESA · VELAS ARTESANALES DE CERA DE SOJA'
    : `${theme.icon} EDICIÓN ${theme.name.toUpperCase()} · VELITAS VANESA`;
  ctx.fillText(topLabel, width / 2, bannerH / 2);

  // Tarjeta blanca central
  const cardPadX = 76;
  const cardTop = isStory ? 180 : 124;
  const cardW = width - cardPadX * 2;
  const cardH = isStory ? 1480 : 820;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.12)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, cardPadX, cardTop, cardW, cardH, 36);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  // Foto del producto
  const imgPad = 42;
  const imgX = cardPadX + imgPad;
  const imgY = cardTop + imgPad;
  const imgW = cardW - imgPad * 2;
  const imgH = isStory ? 880 : 480;

  const rawImg = product.image || product.imageUrl || '/logo.jpg';
  try {
    const img = await loadImage(rawImg);
    ctx.save();
    drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 24);
    ctx.clip();
    const scale = Math.max(imgW / img.width, imgH / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, imgX + (imgW - dw) / 2, imgY + (imgH - dh) / 2, dw, dh);
    ctx.restore();
  } catch {
    drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 24);
    ctx.fillStyle = theme.preview.accentSoft;
    ctx.fill();
  }

  // Badge de promoción si existe
  const promoText = product.promocion || product.discount;
  if (promoText) {
    ctx.save();
    ctx.font = '700 28px "DM Sans", Arial, sans-serif';
    const badgeW = Math.min(imgW - 40, ctx.measureText(String(promoText)).width + 52);
    drawRoundedRect(ctx, imgX + 24, imgY + 24, badgeW, 56, 28);
    ctx.fillStyle = theme.preview.primary;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(promoText), imgX + 24 + badgeW / 2, imgY + 52);
    ctx.restore();
  }

  // Textos del producto
  const textCenterX = width / 2;
  let cursorY = imgY + imgH + (isStory ? 84 : 58);

  if (product.categoria) {
    ctx.fillStyle = theme.preview.primary;
    ctx.font = '700 26px "DM Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(product.categoria).toUpperCase(), textCenterX, cursorY);
    cursorY += isStory ? 56 : 44;
  }

  ctx.fillStyle = '#1c1b1b';
  ctx.font = `700 ${isStory ? 56 : 46}px "Playfair Display", Georgia, serif`;
  const titleLines = wrapText(ctx, product.nombre || 'Vela Artesanal', imgW - 20, 2);
  for (const line of titleLines) {
    ctx.fillText(line, textCenterX, cursorY);
    cursorY += isStory ? 66 : 54;
  }

  // Precio en pastilla destacada
  const { minPrice } = getProductPriceBounds(product);
  const priceLabel = `$${formatCOP(minPrice)} COP`;
  cursorY += isStory ? 28 : 14;
  ctx.font = `700 ${isStory ? 50 : 42}px "DM Sans", Arial, sans-serif`;
  const pillW = ctx.measureText(priceLabel).width + 90;
  const pillH = isStory ? 86 : 74;
  drawRoundedRect(ctx, textCenterX - pillW / 2, cursorY - pillH / 2, pillW, pillH, pillH / 2);
  ctx.fillStyle = theme.preview.primary;
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.fillText(priceLabel, textCenterX, cursorY + 2);

  if (isStory && product.descripcion) {
    cursorY += 92;
    ctx.fillStyle = '#51443b';
    ctx.font = '400 30px "DM Sans", Arial, sans-serif';
    const descLines = wrapText(ctx, product.descripcion, imgW - 40, 2);
    for (const line of descLines) {
      ctx.fillText(line, textCenterX, cursorY);
      cursorY += 42;
    }
  }

  // Footer de marca
  const footerY = height - (isStory ? 130 : 68);
  ctx.fillStyle = theme.preview.bannerBg;
  ctx.font = '700 30px "DM Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`🕯️ Velitas Vanesa  ·  ${instagramHandle}  ·  velas-vanesa-lt.web.app`, width / 2, footerY);

  // Descargar PNG
  const slug = String(product.nombre || 'vela')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const link = document.createElement('a');
  link.download = `VelitasVanesa_${slug}_${format}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
