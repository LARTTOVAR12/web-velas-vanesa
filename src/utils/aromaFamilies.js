// Olfactory family classification and aroma helpers for Velitas Vanesa.

export const normalizeSearchText = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const AROMA_FAMILIES = [
  {
    id: 'dulce',
    icon: '🍪',
    label: 'Dulces y Cálidos',
    shortLabel: 'Dulces',
    hint: 'Notas envolventes de vainilla, canela, café, coco o frutos dulces — ideales para tardes acogedoras.',
    keywords: [
      'vainilla', 'vanilla', 'caramel', 'caramelo', 'canela', 'cinnamon', 'chocolate', 'cacao',
      'cafe', 'coffee', 'miel', 'honey', 'coco', 'coconut', 'galleta', 'cookie', 'brownie',
      'dulce', 'sweet', 'chicle', 'algodon de azucar', 'fresa', 'cereza', 'frutos rojos',
      'frutas', 'frutal', 'mango', 'maracuya', 'durazno', 'melocoton', 'manzana', 'pera',
      'mora', 'arandano', 'postre', 'torta', 'cupcake', 'azucar', 'praline', 'avellana', 'crema'
    ]
  },
  {
    id: 'floral',
    icon: '🌸',
    label: 'Florales',
    shortLabel: 'Florales',
    hint: 'Aromas delicados y románticos como rosa, jazmín, lavanda o peonía — perfectos para regalar.',
    keywords: [
      'rosa', 'rosas', 'rose', 'jazmin', 'jasmine', 'lavanda', 'lavender', 'peonia', 'peony',
      'orquidea', 'flor', 'floral', 'flores', 'gardenia', 'azahar', 'magnolia', 'violeta',
      'loto', 'cerezo', 'sakura', 'geranio', 'ylang', 'tulipan', 'margarita', 'lirio', 'clavel',
      'bouquet', 'jardin', 'primavera'
    ]
  },
  {
    id: 'fresco',
    icon: '🌿',
    label: 'Frescos y Cítricos',
    shortLabel: 'Frescos',
    hint: 'Sensación limpia y energizante con notas cítricas, herbales o marinas — ideal para el día y oficinas.',
    keywords: [
      'limon', 'lemon', 'naranja', 'orange', 'mandarina', 'bergamota', 'toronja', 'lima',
      'citrico', 'citricos', 'menta', 'mint', 'hierbabuena', 'eucalipto', 'te verde',
      'oceano', 'mar', 'brisa', 'bambu', 'lino', 'limpio', 'fresco', 'frescura', 'verbena',
      'citronela', 'albahaca', 'pepino', 'lluvia', 'aire', 'algodon', 'clean'
    ]
  },
  {
    id: 'amaderado',
    icon: '🪵',
    label: 'Amaderados',
    shortLabel: 'Amaderados',
    hint: 'Elegantes, profundos y sofisticados con sándalo, cedro, ámbar o especias.',
    keywords: [
      'sandalo', 'sandalwood', 'cedro', 'cedar', 'pino', 'pine', 'madera', 'amaderado',
      'ambar', 'amber', 'patchouli', 'pachuli', 'clavo', 'jengibre', 'tabaco', 'cuero',
      'oud', 'especia', 'especiado', 'bosque', 'musgo', 'incienso', 'palo santo', 'roble',
      'vetiver', 'cipres', 'navidad', 'hogar'
    ]
  },
  {
    id: 'relajante',
    icon: '✨',
    label: 'Relajantes y Spa',
    shortLabel: 'Relajantes',
    hint: 'Pensados para desconectar, meditar y dormir mejor con lavanda, manzanilla, té blanco o talco.',
    keywords: [
      'lavanda', 'manzanilla', 'eucalipto', 'te blanco', 'sandalo', 'palo santo', 'romero',
      'salvia', 'zen', 'spa', 'calma', 'relaj', 'descanso', 'sueno', 'dormir', 'bebe',
      'talco', 'suave', 'paz', 'armonia', 'meditacion', 'bienestar', 'lavande'
    ]
  }
];

export const getProductSearchableAromaText = (product) => {
  if (!product) return '';
  const aromas = Array.isArray(product.aromas) ? product.aromas.join(' ') : '';
  return normalizeSearchText(`${aromas} ${product.nombre || ''} ${product.descripcion || ''} ${product.categoria || ''}`);
};

export const getProductAromaFamilies = (product) => {
  const haystack = getProductSearchableAromaText(product);
  if (!haystack) return [];
  return AROMA_FAMILIES
    .filter((family) => family.keywords.some((kw) => haystack.includes(kw)))
    .map((family) => family.id);
};

export const productMatchesAromaFamily = (product, familyId) => {
  if (!familyId || familyId === 'todas') return true;
  const family = AROMA_FAMILIES.find((f) => f.id === familyId);
  if (!family) return true;
  const haystack = getProductSearchableAromaText(product);
  return family.keywords.some((kw) => haystack.includes(kw));
};

export const extractUniqueAromas = (products = []) => {
  const seen = new Map();
  for (const product of products) {
    if (!Array.isArray(product?.aromas)) continue;
    for (const raw of product.aromas) {
      const clean = String(raw || '').trim();
      if (!clean) continue;
      const key = normalizeSearchText(clean);
      if (!seen.has(key)) {
        seen.set(key, clean);
      }
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, 'es'));
};
