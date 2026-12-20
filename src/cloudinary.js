const CLOUDINARY_CLOUD_NAME =
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'plwqph71';
const CLOUDINARY_UPLOAD_PRESET =
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'tienda_velas';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

export const optimizeCloudinaryUrl = (url) => {
  if (!url || typeof url !== 'string') return url;
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  if (url.includes('/upload/f_auto')) return url;
  return url.replace('/upload/', '/upload/f_auto,q_auto/');
};

export const getResponsiveCloudinaryUrl = (url, maxWidth = 800) => {
  if (!url || typeof url !== 'string') return url;
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  const transform = `f_auto,q_auto,c_limit,w_${maxWidth}`;
  if (url.includes('/upload/f_auto,q_auto/')) {
    return url.replace('/upload/f_auto,q_auto/', `/upload/${transform}/`);
  }
  if (/\/upload\/f_auto[^/]*\//.test(url)) {
    return url.replace(/\/upload\/f_auto[^/]*\//, `/upload/${transform}/`);
  }
  return url.replace('/upload/', `/upload/${transform}/`);
};

export const isLegacyFirebaseStorageTarget = (target) => {
  if (!target || typeof target !== 'string') return false;
  if (target.startsWith('cloudinary:') || target.includes('res.cloudinary.com')) {
    return false;
  }
  return (
    target.includes('firebasestorage') ||
    target.startsWith('velas/') ||
    target.startsWith('banners/') ||
    target.startsWith('productos/')
  );
};

export async function uploadImageToCloudinary(file, folder = 'general') {
  if (!file) {
    throw new Error('No se seleccionó ningún archivo.');
  }
  if (!file.type || !ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
    throw new Error('Formato no permitido. Usa JPG, PNG, WebP, AVIF o GIF.');
  }
  if (file.size <= 0 || file.size >= MAX_IMAGE_BYTES) {
    throw new Error('La imagen debe pesar menos de 5 MB.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('folder', `web_velas/${folder}`);

  const endpoint = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.secure_url) {
    const reason = data?.error?.message || `Error HTTP ${response.status}`;
    throw new Error(`No se pudo subir la imagen a Cloudinary: ${reason}`);
  }

  return {
    url: optimizeCloudinaryUrl(data.secure_url),
    publicId: data.public_id || '',
  };
}
