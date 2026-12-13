// ─────────────────────────────────────────────────────────────────────────────
// Catalog Data — All items for the Virtual Try-On System
// ─────────────────────────────────────────────────────────────────────────────

export type Category = 'eyewear' | 'tops' | 'bottoms' | 'outfits';

export type ColorVariant = {
  name: string;
  primary: string;   // frameColor or garment base color
  accent: string;    // accent highlight / stitch / glow
  lensColor?: string;
};

export type CatalogItem = {
  id: string;
  name: string;
  price: number;
  accent: string;
  tag: string;
  category: Category;
  description?: string;
  rating?: number;
  // Eyewear specific
  shape?: string;
  frameColor?: string;
  lensColor?: string;
  // Clothing specific
  color?: string;
  style?: string;
  // Outfit (combined top+bottom)
  topColor?: string;
  bottomColor?: string;
  bottomStyle?: string;
  // Interactive color variants
  variants?: ColorVariant[];
};

export const EYEWEAR: CatalogItem[] = [
  {
    id: 'e1', category: 'eyewear', name: 'Classic Aviator', price: 129, rating: 4.9,
    shape: 'aviator', frameColor: '#c8a96b', lensColor: 'rgba(180,160,80,0.38)', accent: '#f5c842', tag: 'Pilot',
    description: 'Timeless teardrop aviator with brushed gold alloy frame and polarized gradient lenses.',
    variants: [
      { name: 'Brushed Gold', primary: '#c8a96b', accent: '#f5c842', lensColor: 'rgba(180,160,80,0.38)' },
      { name: 'Obsidian Chrome', primary: '#1f2937', accent: '#94a3b8', lensColor: 'rgba(15,23,42,0.52)' },
      { name: 'Rose Copper', primary: '#c4746c', accent: '#fb7185', lensColor: 'rgba(220,120,130,0.35)' },
    ],
  },
  {
    id: 'e2', category: 'eyewear', name: 'Wayfarer Noir', price: 99, rating: 4.8,
    shape: 'square', frameColor: '#1a1a1a', lensColor: 'rgba(20,20,20,0.55)', accent: '#9ca3af', tag: 'Classic',
    description: 'Iconic acetate square frame crafted for effortless everyday edge.',
    variants: [
      { name: 'Jet Black', primary: '#1a1a1a', accent: '#9ca3af', lensColor: 'rgba(20,20,20,0.55)' },
      { name: 'Havana Amber', primary: '#5c2d16', accent: '#f59e0b', lensColor: 'rgba(120,70,25,0.42)' },
      { name: 'Cobalt Ice', primary: '#172554', accent: '#60a5fa', lensColor: 'rgba(59,130,246,0.32)' },
    ],
  },
  {
    id: 'e3', category: 'eyewear', name: 'Round Vintage', price: 119, rating: 4.7,
    shape: 'round', frameColor: '#7c2d12', lensColor: 'rgba(160,80,30,0.38)', accent: '#f97316', tag: 'Vintage',
    description: 'Circular retro frames with sculpted tortoise finish and warm amber optics.',
    variants: [
      { name: 'Tortoise Shell', primary: '#7c2d12', accent: '#f97316', lensColor: 'rgba(160,80,30,0.38)' },
      { name: 'Antique Brass', primary: '#a16207', accent: '#facc15', lensColor: 'rgba(160,130,40,0.32)' },
      { name: 'Emerald Tint', primary: '#14532d', accent: '#4ade80', lensColor: 'rgba(20,140,80,0.34)' },
    ],
  },
  {
    id: 'e4', category: 'eyewear', name: 'Cat-Eye Glam', price: 145, rating: 4.9,
    shape: 'cateye', frameColor: '#4a044e', lensColor: 'rgba(180,0,230,0.3)', accent: '#e879f9', tag: 'Glam',
    description: 'Dramatic upswept silhouette engineered for high-fashion editorial energy.',
    variants: [
      { name: 'Orchid Plum', primary: '#4a044e', accent: '#e879f9', lensColor: 'rgba(180,0,230,0.3)' },
      { name: 'Crimson Noir', primary: '#450a0a', accent: '#f43f5e', lensColor: 'rgba(190,20,60,0.32)' },
      { name: 'Pearl Ivory', primary: '#d6d3d1', accent: '#f5f5f4', lensColor: 'rgba(40,40,45,0.45)' },
    ],
  },
  {
    id: 'e5', category: 'eyewear', name: 'Sports Shield', price: 89, rating: 4.8,
    shape: 'shield', frameColor: '#042f2e', lensColor: 'rgba(0,200,180,0.4)', accent: '#2dd4bf', tag: 'Sport',
    description: 'Aerodynamic wraparound visor with hydro-repellent mirror coating.',
    variants: [
      { name: 'Aqua Mirror', primary: '#042f2e', accent: '#2dd4bf', lensColor: 'rgba(0,200,180,0.4)' },
      { name: 'Solar Flare', primary: '#431407', accent: '#fb923c', lensColor: 'rgba(249,115,22,0.42)' },
      { name: 'Volt Lime', primary: '#1a2e05', accent: '#a3e635', lensColor: 'rgba(132,204,22,0.35)' },
    ],
  },
  {
    id: 'e6', category: 'eyewear', name: 'Cyber Hex', price: 159, rating: 5.0,
    shape: 'hex', frameColor: '#0f0f1a', lensColor: 'rgba(0,255,255,0.25)', accent: '#00ffff', tag: 'Cyber',
    description: 'Geometric hexagonal titanium rim with futuristic cyan reflective sheen.',
    variants: [
      { name: 'Neon Cyan', primary: '#0f0f1a', accent: '#22d3ee', lensColor: 'rgba(0,255,255,0.25)' },
      { name: 'Laser Violet', primary: '#1e1b4b', accent: '#a855f7', lensColor: 'rgba(168,85,247,0.3)' },
      { name: 'Stealth Matte', primary: '#18181b', accent: '#f4f4f5', lensColor: 'rgba(20,20,24,0.6)' },
    ],
  },
  {
    id: 'e7', category: 'eyewear', name: 'Slim Rimless', price: 79, rating: 4.6,
    shape: 'rimless', frameColor: '#aaaaaa', lensColor: 'rgba(200,200,255,0.2)', accent: '#c7d2fe', tag: 'Minimal',
    description: 'Featherweight rimless silhouette with barely-there precision bridge.',
    variants: [
      { name: 'Silver Mist', primary: '#aaaaaa', accent: '#c7d2fe', lensColor: 'rgba(200,200,255,0.2)' },
      { name: 'Champagne', primary: '#d4af37', accent: '#fde68a', lensColor: 'rgba(250,230,170,0.2)' },
      { name: 'Blush Clear', primary: '#e2a3a3', accent: '#fda4af', lensColor: 'rgba(255,190,200,0.22)' },
    ],
  },
  {
    id: 'e8', category: 'eyewear', name: 'Oversized Boss', price: 135, rating: 4.9,
    shape: 'oversized', frameColor: '#1c1917', lensColor: 'rgba(40,20,0,0.5)', accent: '#d97706', tag: 'Fashion',
    description: 'Bold architectural proportions that command attention in every frame.',
    variants: [
      { name: 'Espresso Fade', primary: '#1c1917', accent: '#d97706', lensColor: 'rgba(40,20,0,0.5)' },
      { name: 'Smoky Quartz', primary: '#27272a', accent: '#a1a1aa', lensColor: 'rgba(50,50,55,0.5)' },
      { name: 'Burgundy Luxe', primary: '#4c0519', accent: '#fb7185', lensColor: 'rgba(130,20,50,0.4)' },
    ],
  },
  {
    id: 'e9', category: 'eyewear', name: 'Rose Gold', price: 115, rating: 4.8,
    shape: 'round', frameColor: '#c4746c', lensColor: 'rgba(220,150,130,0.3)', accent: '#fb7185', tag: 'Elegant',
    description: 'Delicate rose-gold wire frames paired with subtle sunset-tinted lenses.',
    variants: [
      { name: 'Rose Sunset', primary: '#c4746c', accent: '#fb7185', lensColor: 'rgba(220,150,130,0.3)' },
      { name: 'Brushed Silver', primary: '#94a3b8', accent: '#e2e8f0', lensColor: 'rgba(180,200,220,0.25)' },
    ],
  },
  {
    id: 'e10', category: 'eyewear', name: 'Blue Light Pro', price: 95, rating: 4.7,
    shape: 'square', frameColor: '#1e3a5f', lensColor: 'rgba(100,150,255,0.15)', accent: '#60a5fa', tag: 'Work',
    description: 'Optical-grade blue light filtering lenses built for deep studio sessions.',
    variants: [
      { name: 'Deep Navy', primary: '#1e3a5f', accent: '#60a5fa', lensColor: 'rgba(100,150,255,0.15)' },
      { name: 'Graphite', primary: '#334155', accent: '#cbd5e1', lensColor: 'rgba(150,180,255,0.14)' },
    ],
  },
];

export const TOPS: CatalogItem[] = [
  {
    id: 't1', category: 'tops', name: 'Urban Hoodie', price: 85, rating: 4.9,
    color: '#1e293b', accent: '#38bdf8', tag: 'Casual',
    description: 'Heavyweight 420gsm French terry pullover with structured drop-shoulder fit.',
    variants: [
      { name: 'Slate Sky', primary: '#1e293b', accent: '#38bdf8' },
      { name: 'Charcoal', primary: '#18181b', accent: '#a1a1aa' },
      { name: 'Sage Mist', primary: '#14332b', accent: '#34d399' },
    ],
  },
  {
    id: 't2', category: 'tops', name: 'Blazer Elite', price: 195, rating: 4.9,
    color: '#1c1917', accent: '#f59e0b', tag: 'Formal',
    description: 'Sharp Italian-cut single-breasted blazer tailored for modern silhouettes.',
    variants: [
      { name: 'Obsidian Gold', primary: '#1c1917', accent: '#f59e0b' },
      { name: 'Midnight Navy', primary: '#0f172a', accent: '#60a5fa' },
      { name: 'Ivory Stone', primary: '#57534e', accent: '#e7e5e4' },
    ],
  },
  {
    id: 't3', category: 'tops', name: 'Graphic Tee', price: 45, rating: 4.7,
    color: '#1a1a2e', accent: '#a855f7', tag: 'Street',
    description: 'Boxy studio-weight cotton jersey tee with iridescent graphic accent.',
    variants: [
      { name: 'Ultraviolet', primary: '#1a1a2e', accent: '#a855f7' },
      { name: 'Cyber Mint', primary: '#0f172a', accent: '#2dd4bf' },
      { name: 'Crimson Ink', primary: '#2b0912', accent: '#fb7185' },
    ],
  },
  {
    id: 't4', category: 'tops', name: 'Leather Jacket', price: 285, rating: 5.0,
    color: '#0c0a09', accent: '#ef4444', tag: 'Edge',
    description: 'Full-grain moto jacket with brushed hardware and sculpted shoulders.',
    variants: [
      { name: 'Moto Crimson', primary: '#0c0a09', accent: '#ef4444' },
      { name: 'Stealth Silver', primary: '#111827', accent: '#cbd5e1' },
      { name: 'Oxblood', primary: '#3b0a14', accent: '#f87171' },
    ],
  },
  {
    id: 't5', category: 'tops', name: 'Sports Jersey', price: 65, rating: 4.8,
    color: '#052e16', accent: '#22c55e', tag: 'Sport',
    description: 'Breathable micro-mesh athletic jersey engineered for high-tempo movement.',
    variants: [
      { name: 'Pitch Emerald', primary: '#052e16', accent: '#22c55e' },
      { name: 'Cobalt Turbo', primary: '#0c1d4a', accent: '#38bdf8' },
      { name: 'Solar Gold', primary: '#2d1b04', accent: '#facc15' },
    ],
  },
  {
    id: 't6', category: 'tops', name: 'Denim Shirt', price: 75, rating: 4.7,
    color: '#0c1d3b', accent: '#60a5fa', tag: 'Denim',
    description: 'Washed Japanese selvedge chambray overshirt with tonal contrast stitching.',
    variants: [
      { name: 'Indigo Wash', primary: '#0c1d3b', accent: '#60a5fa' },
      { name: 'Faded Black', primary: '#1e293b', accent: '#94a3b8' },
    ],
  },
  {
    id: 't7', category: 'tops', name: 'Saree Drape', price: 220, rating: 4.9,
    color: '#3b0764', accent: '#c084fc', tag: 'Traditional',
    description: 'Lustrous woven silk drape accented with metallic zari border artistry.',
    variants: [
      { name: 'Royal Amethyst', primary: '#3b0764', accent: '#c084fc' },
      { name: 'Crimson Gold', primary: '#5c0a1b', accent: '#fbbf24' },
      { name: 'Peacock Teal', primary: '#083344', accent: '#2dd4bf' },
    ],
  },
  {
    id: 't8', category: 'tops', name: 'Floral Dress', price: 110, rating: 4.8,
    color: '#1a0535', accent: '#f472b6', tag: 'Boho',
    description: 'Airy sculpted silhouette with soft luminous botanical tones.',
    variants: [
      { name: 'Midnight Rose', primary: '#1a0535', accent: '#f472b6' },
      { name: 'Lavender Dusk', primary: '#2e1065', accent: '#c4b5fd' },
    ],
  },
];

export const BOTTOMS: CatalogItem[] = [
  {
    id: 'b1', category: 'bottoms', name: 'Slim Jeans', price: 95, rating: 4.8,
    color: '#1e3a5f', accent: '#60a5fa', tag: 'Casual', style: 'pants',
    description: 'Stretch-selvedge slim denim with tailored taper and vintage whiskering.',
    variants: [
      { name: 'Classic Indigo', primary: '#1e3a5f', accent: '#60a5fa' },
      { name: 'Washed Onyx', primary: '#18181b', accent: '#71717a' },
    ],
  },
  {
    id: 'b2', category: 'bottoms', name: 'Cargo Pants', price: 85, rating: 4.9,
    color: '#1a2e1a', accent: '#4ade80', tag: 'Street', style: 'pants',
    description: 'Technical ripstop utility cargos with articulated knees and gusset pockets.',
    variants: [
      { name: 'Tactical Olive', primary: '#1a2e1a', accent: '#4ade80' },
      { name: 'Graphite Tech', primary: '#1e293b', accent: '#38bdf8' },
      { name: 'Sandstone', primary: '#3f3222', accent: '#fbbf24' },
    ],
  },
  {
    id: 'b3', category: 'bottoms', name: 'Chinos', price: 79, rating: 4.7,
    color: '#3d2b1f', accent: '#d97706', tag: 'Smart', style: 'pants',
    description: 'Crisp cotton-twill tailored chinos designed for smart-casual versatility.',
    variants: [
      { name: 'Warm Camel', primary: '#3d2b1f', accent: '#d97706' },
      { name: 'Deep Slate', primary: '#1e293b', accent: '#94a3b8' },
    ],
  },
  {
    id: 'b4', category: 'bottoms', name: 'Mini Skirt', price: 55, rating: 4.8,
    color: '#3b0764', accent: '#c084fc', tag: 'Glam', style: 'skirt',
    description: 'High-waisted A-line silhouette with structured pleats and satin sheen.',
    variants: [
      { name: 'Violet Velvet', primary: '#3b0764', accent: '#c084fc' },
      { name: 'Noir Satin', primary: '#18181b', accent: '#e4e4e7' },
    ],
  },
  {
    id: 'b5', category: 'bottoms', name: 'Sport Shorts', price: 49, rating: 4.7,
    color: '#0c2340', accent: '#38bdf8', tag: 'Sport', style: 'shorts',
    description: 'Lightweight performance shorts with laser-cut side vents.',
    variants: [
      { name: 'Aero Blue', primary: '#0c2340', accent: '#38bdf8' },
      { name: 'Track Emerald', primary: '#052e16', accent: '#4ade80' },
    ],
  },
  {
    id: 'b6', category: 'bottoms', name: 'Maxi Skirt', price: 69, rating: 4.9,
    color: '#1c0a28', accent: '#e879f9', tag: 'Boho', style: 'skirt',
    description: 'Fluid floor-grazing drape that catches every subtle step.',
    variants: [
      { name: 'Plum Silk', primary: '#1c0a28', accent: '#e879f9' },
      { name: 'Rose Twilight', primary: '#4c0519', accent: '#fb7185' },
    ],
  },
  {
    id: 'b7', category: 'bottoms', name: 'Tailored Trousers', price: 99, rating: 4.9,
    color: '#111827', accent: '#f59e0b', tag: 'Formal', style: 'pants',
    description: 'Pleated wool-blend trousers with razor-sharp front crease.',
    variants: [
      { name: 'Midnight Wool', primary: '#111827', accent: '#f59e0b' },
      { name: 'Charcoal', primary: '#27272a', accent: '#d4d4d8' },
    ],
  },
  {
    id: 'b8', category: 'bottoms', name: 'Sculpt Leggings', price: 45, rating: 4.8,
    color: '#0f172a', accent: '#818cf8', tag: 'Active', style: 'pants',
    description: 'Four-way stretch matte compression fit with contoured waistband.',
    variants: [
      { name: 'Indigo Night', primary: '#0f172a', accent: '#818cf8' },
      { name: 'Obsidian', primary: '#09090b', accent: '#a1a1aa' },
    ],
  },
];

export const OUTFITS: CatalogItem[] = [
  {
    id: 'o1', category: 'outfits', name: 'Street King', price: 175, rating: 4.9,
    color: '#1e293b', topColor: '#1e293b', bottomColor: '#1a2e1a', bottomStyle: 'pants',
    accent: '#38bdf8', tag: 'Street',
    description: 'Curated Urban Hoodie paired with Tactical Cargo Pants.',
  },
  {
    id: 'o2', category: 'outfits', name: 'Power Suit', price: 340, rating: 5.0,
    color: '#1c1917', topColor: '#1c1917', bottomColor: '#111827', bottomStyle: 'pants',
    accent: '#f59e0b', tag: 'Formal',
    description: 'Blazer Elite matched with Tailored Trousers for commanding presence.',
  },
  {
    id: 'o3', category: 'outfits', name: 'Sport Mode', price: 130, rating: 4.8,
    color: '#052e16', topColor: '#052e16', bottomColor: '#0c2340', bottomStyle: 'shorts',
    accent: '#22c55e', tag: 'Sport',
    description: 'Performance Sports Jersey paired with Aero Sport Shorts.',
  },
  {
    id: 'o4', category: 'outfits', name: 'Boho Queen', price: 179, rating: 4.9,
    color: '#3b0764', topColor: '#1a0535', bottomColor: '#1c0a28', bottomStyle: 'skirt',
    accent: '#f472b6', tag: 'Boho',
    description: 'Midnight Floral bodice layered with flowing Plum Maxi Skirt.',
  },
  {
    id: 'o5', category: 'outfits', name: 'Denim Days', price: 170, rating: 4.8,
    color: '#0c1d3b', topColor: '#0c1d3b', bottomColor: '#1e3a5f', bottomStyle: 'pants',
    accent: '#60a5fa', tag: 'Casual',
    description: 'Japanese Chambray Shirt styled with Classic Indigo Slim Jeans.',
  },
];

export const ALL_ITEMS = [...EYEWEAR, ...TOPS, ...BOTTOMS, ...OUTFITS];

export function getRecommendations(item: CatalogItem, count = 3): CatalogItem[] {
  const diffCategory = ALL_ITEMS.filter(
    (i) => i.id !== item.id && i.tag === item.tag && i.category !== item.category
  );
  const sameTag = ALL_ITEMS.filter((i) => i.id !== item.id && i.tag === item.tag);
  const fallback = ALL_ITEMS.filter((i) => i.id !== item.id && i.category !== item.category);
  const combined = [...diffCategory, ...sameTag, ...fallback].filter(
    (v, i, a) => a.findIndex((x) => x.id === v.id) === i
  );
  return combined.slice(0, count);
}

export async function fetchBackendRecommendations(itemId: string, count = 3): Promise<CatalogItem[] | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(`/api/recommend/${encodeURIComponent(itemId)}?count=${count}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data.recommendations)) return null;
    // Enrich with local variants/descriptions when IDs match
    return data.recommendations.map((rec: CatalogItem) => {
      const local = ALL_ITEMS.find((x) => x.id === rec.id);
      return local ? { ...local, ...rec, variants: local.variants, description: local.description } : rec;
    });
  } catch {
    return null;
  }
}
