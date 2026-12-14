import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'src', 'data');

const WASH_MAP = {
  'Raw Indigo': { slug: 'raw-indigo', hex: '#1E2A44' },
  'Dark Wash': { slug: 'dark-wash', hex: '#2B3F63' },
  'Mid Wash': { slug: 'mid-wash', hex: '#4F6D96' },
  'Light Wash': { slug: 'light-wash', hex: '#8FA8C7' },
  'Stone Wash': { slug: 'stone-wash', hex: '#B8C6D6' },
  'Black': { slug: 'black', hex: '#1A1A1C' },
  'Washed Black': { slug: 'washed-black', hex: '#4A4D52' },
  'Ecru': { slug: 'ecru', hex: '#E8E2D2' }
};

function makeSeededRandom(seed = 909) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const rand = makeSeededRandom(909);

function buildSizes(sizeSystem, productIndex, colorIndex, lowStockFlag) {
  if (sizeSystem === 'one-size') {
    const stock = lowStockFlag && colorIndex === 0 ? 2 : 9;
    return [{ label: 'One Size', stock }];
  }
  if (sizeSystem === 'S/M/L') {
    const labels = ['S/M', 'M/L', 'L/XL'];
    return labels.map((label, idx) => {
      if (lowStockFlag && colorIndex === 0) {
        return { label, stock: idx === 1 ? 2 : 0 };
      }
      const stock = (productIndex + colorIndex + idx) % 7 === 0 ? 0 : 4 + ((productIndex + idx) % 6);
      return { label, stock };
    });
  }
  if (sizeSystem === 'alpha') {
    const labels = ['XS', 'S', 'M', 'L', 'XL'];
    return labels.map((label, idx) => {
      if (lowStockFlag && colorIndex === 0) {
        return { label, stock: idx === 2 ? 3 : 0 };
      }
      const stock = (productIndex + colorIndex + idx) % 6 === 0 ? 0 : 3 + ((productIndex * 2 + idx) % 8);
      return { label, stock };
    });
  }
  // waist-length for jeans
  const waists = [26, 28, 30, 32, 34, 36];
  const lengths = [30, 32, 34];
  const out = [];
  for (let wIdx = 0; wIdx < waists.length; wIdx++) {
    for (let lIdx = 0; lIdx < lengths.length; lIdx++) {
      const waist = waists[wIdx];
      const length = lengths[lIdx];
      const label = `${waist}/${length}`;
      let stock;
      if (lowStockFlag && colorIndex === 0) {
        stock = waist === 32 && length === 32 ? 2 : 0;
      } else if (wIdx === 1 && lIdx === 0 && productIndex % 2 === 0) {
        stock = 0; // deterministic sold-out size 28/30 on even jeans
      } else if (wIdx === 4 && lIdx === 2 && (productIndex + colorIndex) % 3 === 0) {
        stock = 0;
      } else {
        stock = 2 + ((productIndex + colorIndex + wIdx + lIdx) % 7);
      }
      out.push({ label, waist, length, stock });
    }
  }
  return out;
}

const REVIEW_SAMPLES = [
  { author: 'Hannah K.', rating: 5, fitFeedback: 'true', title: 'Clean drape after first wash', body: 'Fabric weight feels substantial without stiffness at the knees. Hem sits cleanly over boots.' },
  { author: 'Devon R.', rating: 4, fitFeedback: 'true', title: 'Accurate waist sizing', body: 'Measured the 32 waist at home and it matched the chart. Copper rivets and bar tacks look solid.' },
  { author: 'Mina T.', rating: 5, fitFeedback: 'small', title: 'Firm rigid cotton', body: 'Snug out of the box, then relaxed half an inch after two days of wear. Hold your usual size.' },
  { author: 'Lucas P.', rating: 4, fitFeedback: 'true', title: 'Consistent stitching', body: 'Even chain-stitching at the hem and deep front pockets that hold a phone comfortably.' },
  { author: 'Sora N.', rating: 5, fitFeedback: 'large', title: 'Easy room in the thigh', body: 'Good everyday cut for warm weather. Light enough to breathe on a long walk.' }
];

const PRODUCTS_SPEC = [
  // 10 JEANS (covering all 7 fits: skinny, slim, straight, relaxed, wide, bootcut, barrel)
  {
    slug: 'lot-01-straight-jean',
    name: 'Straight Jean',
    category: 'Jeans',
    audience: 'unisex',
    season: 'all-season',
    fit: 'straight',
    rise: 'Mid rise',
    fabricWeightOz: 12.5,
    composition: '100% organic ring-spun cotton',
    descriptor: 'Straight leg, 12.5 oz, mid rise',
    description: 'Five-pocket straight-leg jean cut from 12.5 oz right-hand twill. Built with tucked belt loops, copper rivets, and a button fly.',
    details: ['12.5 oz non-stretch denim', 'Button fly with zinc tack buttons', 'Chain-stitched hem', 'Five-pocket construction'],
    care: ['Machine wash cold inside out', 'Hang dry away from direct heat', 'Warm iron if needed'],
    price: 165,
    isBestseller: true,
    ratingOverride: 4.9,
    reviewCountOverride: 38,
    sizeSystem: 'waist-length',
    modelInfo: 'Model is 1.85 m and wears 32/32.',
    fitNote: 'Runs true to size.',
    washes: ['Raw Indigo', 'Dark Wash', 'Mid Wash', 'Black', 'Ecru']
  },
  {
    slug: 'lot-02-slim-jean',
    name: 'Slim Jean',
    category: 'Jeans',
    audience: 'men',
    season: 'all-season',
    fit: 'slim',
    rise: 'Mid rise',
    fabricWeightOz: 12.0,
    composition: '99% cotton, 1% elastane',
    descriptor: 'Slim leg, 12 oz, mid rise',
    description: 'Clean slim cut tapered slightly below the knee. Woven with 1% stretch for daily movement without bagging.',
    details: ['12.0 oz comfort-stretch twill', 'Zip fly with brass zipper', 'Reinforced back pocket corners'],
    care: ['Machine wash cold', 'Line dry', 'Do not bleach'],
    price: 158,
    isNew: true,
    sizeSystem: 'waist-length',
    modelInfo: 'Model is 1.83 m and wears 32/32.',
    fitNote: 'Runs true to size.',
    washes: ['Dark Wash', 'Mid Wash', 'Washed Black', 'Black']
  },
  {
    slug: 'lot-03-relaxed-heavy-jean',
    name: 'Heavyweight Relaxed Jean',
    category: 'Jeans',
    audience: 'men',
    season: 'winter',
    fit: 'relaxed',
    rise: 'High rise',
    fabricWeightOz: 15.0,
    composition: '100% Japanese selvedge cotton',
    descriptor: 'Relaxed leg, 15 oz, high rise',
    description: 'Cold-weather jean cut from dense 15 oz selvedge denim. Generous room through the seat and thigh blocks wind.',
    details: ['15.0 oz shuttle-loom selvedge', 'Hidden back pocket bar tacks', 'Heavy twill pocket bags'],
    care: ['Spot clean or cold soak', 'Hang dry flat'],
    price: 215,
    isNew: true,
    lowStock: true,
    sizeSystem: 'waist-length',
    modelInfo: 'Model is 1.86 m and wears 32/32.',
    fitNote: 'Runs true to size. Stiff until broken in.',
    washes: ['Raw Indigo', 'Black', 'Stone Wash']
  },
  {
    slug: 'lot-04-wide-summer-jean',
    name: 'Lightweight Wide Jean',
    category: 'Jeans',
    audience: 'women',
    season: 'summer',
    fit: 'wide',
    rise: 'High rise',
    fabricWeightOz: 9.5,
    composition: '75% cotton, 25% linen',
    descriptor: 'Wide leg, 9.5 oz, high rise',
    description: 'Open wide-leg silhouette in a breathable 9.5 oz cotton-linen blend. Soft hand feel designed for warm humid days.',
    details: ['9.5 oz cotton-linen denim', 'High waist with clean back yoke', 'Wide 22-inch leg opening'],
    care: ['Machine wash cold gentle cycle', 'Hang dry'],
    price: 168,
    compareAtPrice: 195,
    sizeSystem: 'waist-length',
    modelInfo: 'Model is 1.74 m and wears 28/32.',
    fitNote: 'Runs true to size.',
    washes: ['Light Wash', 'Ecru', 'Mid Wash']
  },
  {
    slug: 'lot-05-barrel-jean',
    name: 'Curved Barrel Jean',
    category: 'Jeans',
    audience: 'women',
    season: 'all-season',
    fit: 'barrel',
    rise: 'High rise',
    fabricWeightOz: 13.0,
    composition: '100% organic cotton',
    descriptor: 'Barrel leg, 13 oz, high rise',
    description: 'Curved side seams shape a sculpted barrel leg that narrows at the ankle. Holds form cleanly in 13 oz twill.',
    details: ['13.0 oz rigid denim', 'Knee darts for shape', 'Ankle-grazing cropped profile'],
    care: ['Wash cold with similar colors', 'Line dry'],
    price: 175,
    isNew: true,
    sizeSystem: 'waist-length',
    modelInfo: 'Model is 1.75 m and wears 28/30.',
    fitNote: 'Runs true to size.',
    washes: ['Stone Wash', 'Ecru', 'Washed Black', 'Raw Indigo']
  },
  {
    slug: 'lot-06-bootcut-jean',
    name: 'Bootcut Jean',
    category: 'Jeans',
    audience: 'women',
    season: 'all-season',
    fit: 'bootcut',
    rise: 'Mid rise',
    fabricWeightOz: 12.2,
    composition: '98% cotton, 2% elastane',
    descriptor: 'Bootcut leg, 12.2 oz, mid rise',
    description: 'Fitted through the hip and knee with a subtle flare sized to clear leather work boots or loafers.',
    details: ['12.2 oz medium-weight stretch denim', 'Reinforced belt loops', 'Felled inseam'],
    care: ['Machine wash cold', 'Hang dry'],
    price: 162,
    sizeSystem: 'waist-length',
    modelInfo: 'Model is 1.76 m and wears 28/32.',
    fitNote: 'Runs true to size.',
    washes: ['Dark Wash', 'Mid Wash', 'Black']
  },
  {
    slug: 'lot-07-skinny-jean',
    name: 'Skinny Jean',
    category: 'Jeans',
    audience: 'women',
    season: 'all-season',
    fit: 'skinny',
    rise: 'High rise',
    fabricWeightOz: 11.0,
    composition: '96% cotton, 3% polyester, 1% elastane',
    descriptor: 'Skinny leg, 11 oz, high rise',
    description: 'Close-fitting skinny profile with high recovery weave that keeps knees from stretching out over long wear.',
    details: ['11.0 oz high-recovery stretch denim', 'Clean matte black hardware', 'Contoured waistband'],
    care: ['Machine wash cold', 'Hang dry'],
    price: 145,
    compareAtPrice: 170,
    sizeSystem: 'waist-length',
    modelInfo: 'Model is 1.73 m and wears 26/30.',
    fitNote: 'Fits snug; size up if between sizes.',
    washes: ['Black', 'Washed Black', 'Dark Wash']
  },
  {
    slug: 'lot-08-winter-lined-jean',
    name: 'Flannel-Lined Straight Jean',
    category: 'Jeans',
    audience: 'men',
    season: 'winter',
    fit: 'straight',
    rise: 'Mid rise',
    fabricWeightOz: 14.5,
    composition: '100% cotton shell, 100% brushed cotton lining',
    descriptor: 'Straight leg, 14.5 oz, mid rise',
    description: 'Straight-leg 14.5 oz denim fully lined in brushed cotton flannel for freezing commutes without bulky layers.',
    details: ['14.5 oz outer twill + 5 oz flannel lining', 'Triple-stitched outseam', 'Deep front watch pocket'],
    care: ['Machine wash cold', 'Hang dry'],
    price: 220,
    sizeSystem: 'waist-length',
    modelInfo: 'Model is 1.84 m and wears 32/32.',
    fitNote: 'Cut slightly roomy for the lining.',
    washes: ['Dark Wash', 'Raw Indigo']
  },
  {
    slug: 'lot-09-summer-straight-jean',
    name: 'Featherweight Straight Jean',
    category: 'Jeans',
    audience: 'unisex',
    season: 'summer',
    fit: 'straight',
    rise: 'Mid rise',
    fabricWeightOz: 9.0,
    composition: '85% cotton, 15% hemp',
    descriptor: 'Straight leg, 9 oz, mid rise',
    description: 'Open-weave 9 oz cotton-hemp straight jean made for summer heat. Airy drape with crisp pocket edges.',
    details: ['9.0 oz cotton-hemp twill', 'Unbleached cotton pocket bags', 'Tonal bar-tack stitching'],
    care: ['Machine wash cold', 'Line dry in shade'],
    price: 154,
    sizeSystem: 'waist-length',
    modelInfo: 'Model is 1.80 m and wears 30/32.',
    fitNote: 'Runs true to size.',
    washes: ['Light Wash', 'Stone Wash', 'Ecru']
  },
  {
    slug: 'lot-10-relaxed-pleated-jean',
    name: 'Pleated Wide Jean',
    category: 'Jeans',
    audience: 'unisex',
    season: 'winter',
    fit: 'wide',
    rise: 'High rise',
    fabricWeightOz: 14.0,
    composition: '100% organic cotton',
    descriptor: 'Wide leg, 14 oz, high rise',
    description: 'Single front pleats add volume to a structured 14 oz wide-leg trouser jean that holds a sharp front crease.',
    details: ['14.0 oz heavy twill', 'Single front pleats', 'Slanted trouser side pockets'],
    care: ['Wash cold inside out', 'Steam or warm press'],
    price: 185,
    sizeSystem: 'waist-length',
    modelInfo: 'Model is 1.79 m and wears 30/32.',
    fitNote: 'Relaxed fit; take your true waist.',
    washes: ['Raw Indigo', 'Black', 'Dark Wash']
  },

  // 6 JACKETS & COATS
  {
    slug: 'type-ii-trucker-jacket',
    name: 'Type II Trucker Jacket',
    category: 'Jackets & Coats',
    audience: 'unisex',
    season: 'all-season',
    rise: null,
    fabricWeightOz: 13.5,
    composition: '100% organic cotton',
    descriptor: 'Boxy fit, 13.5 oz, pleated front',
    description: 'Front box pleats allow shoulder ease while keeping a cropped waist. Built with twin chest pockets and side welts.',
    details: ['13.5 oz rigid denim', 'Copper-plated shank buttons', 'Adjustable waist tabs'],
    care: ['Spot clean or cold wash sparingly', 'Hang dry'],
    price: 225,
    isBestseller: true,
    ratingOverride: 4.9,
    reviewCountOverride: 31,
    sizeSystem: 'alpha',
    modelInfo: 'Model is 1.85 m and wears size L.',
    fitNote: 'Boxy shoulder; take normal size.',
    washes: ['Raw Indigo', 'Mid Wash', 'Black', 'Ecru']
  },
  {
    slug: 'shearling-collar-chore-coat',
    name: 'Shearling Collar Coat',
    category: 'Jackets & Coats',
    audience: 'men',
    season: 'winter',
    rise: null,
    fabricWeightOz: 15.0,
    composition: '100% cotton shell, recycled wool-blend lining',
    descriptor: 'Regular fit, 15 oz, wool-lined',
    description: 'Heavy 15 oz work coat lined through the torso in dense wool fleece with quilted sleeves for cold-weather layering.',
    details: ['15.0 oz canvas-weight twill', 'Detachable collar tab', 'Two inner chest pockets'],
    care: ['Dry clean or cold hand wash', 'Dry flat'],
    price: 295,
    lowStock: true,
    sizeSystem: 'alpha',
    modelInfo: 'Model is 1.84 m and wears size M.',
    fitNote: 'Sized to fit over knitwear.',
    washes: ['Dark Wash', 'Black']
  },
  {
    slug: 'quilted-denim-parka',
    name: 'Quilted Denim Parka',
    category: 'Jackets & Coats',
    audience: 'unisex',
    season: 'winter',
    rise: null,
    fabricWeightOz: 14.0,
    composition: '100% cotton shell, 100% recycled polyester fill',
    descriptor: 'Longline fit, 14 oz, insulated',
    description: 'Mid-thigh winter parka in water-repellent 14 oz denim with internal storm cuffs and high snap collar.',
    details: ['14.0 oz waxed-finish denim', '200g quilted insulation', 'Two-way metal zipper'],
    care: ['Spot clean', 'Air dry'],
    price: 310,
    compareAtPrice: 360,
    sizeSystem: 'alpha',
    modelInfo: 'Model is 1.78 m and wears size M.',
    fitNote: 'Generous winter cut.',
    washes: ['Black', 'Raw Indigo', 'Washed Black']
  },
  {
    slug: 'cropped-summer-overshirt',
    name: 'Unlined Crop Jacket',
    category: 'Jackets & Coats',
    audience: 'women',
    season: 'summer',
    rise: null,
    fabricWeightOz: 10.0,
    composition: '80% cotton, 20% linen',
    descriptor: 'Cropped fit, 10 oz, unlined',
    description: 'Light 10 oz unlined jacket hitting right at the high-rise waist. Easy to pack for coastal evenings.',
    details: ['10.0 oz cotton-linen twill', 'Single chest flap pocket', 'Matte corozo buttons'],
    care: ['Machine wash cold', 'Hang dry'],
    price: 185,
    sizeSystem: 'alpha',
    modelInfo: 'Model is 1.74 m and wears size S.',
    fitNote: 'Runs true to size.',
    washes: ['Light Wash', 'Ecru', 'Mid Wash']
  },
  {
    slug: 'chore-coat-denim',
    name: 'Four-Pocket Chore Coat',
    category: 'Jackets & Coats',
    audience: 'unisex',
    season: 'all-season',
    rise: null,
    fabricWeightOz: 12.5,
    composition: '100% cotton',
    descriptor: 'Relaxed fit, 12.5 oz, four pockets',
    description: 'Straight-cut utility jacket with four deep patch pockets, reinforced elbows, and triple-needle seams.',
    details: ['12.5 oz broken twill', 'Inside notebook pocket', 'Buttoned cuffs'],
    care: ['Machine wash cold', 'Hang dry'],
    price: 210,
    sizeSystem: 'alpha',
    modelInfo: 'Model is 1.81 m and wears size M.',
    fitNote: 'Relaxed through torso.',
    washes: ['Stone Wash', 'Raw Indigo', 'Washed Black']
  },
  {
    slug: 'blanket-lined-trucker',
    name: 'Blanket-Lined Trucker',
    category: 'Jackets & Coats',
    audience: 'men',
    season: 'winter',
    rise: null,
    fabricWeightOz: 14.5,
    composition: '100% cotton shell, striped wool-blend blanket lining',
    descriptor: 'Regular fit, 14.5 oz, blanket-lined',
    description: 'Classic trucker silhouette backed with a dense woven wool-blend blanket lining for crisp autumn and winter days.',
    details: ['14.5 oz outer denim', 'Woven wool-blend body lining', 'Satin-lined sleeves'],
    care: ['Dry clean recommended'],
    price: 265,
    sizeSystem: 'alpha',
    modelInfo: 'Model is 1.86 m and wears size L.',
    fitNote: 'Runs true to size.',
    washes: ['Dark Wash', 'Raw Indigo']
  },

  // 4 SHIRTS
  {
    slug: 'chambray-work-shirt',
    name: 'Chambray Work Shirt',
    category: 'Shirts',
    audience: 'unisex',
    season: 'summer',
    rise: null,
    fabricWeightOz: 6.0,
    composition: '100% organic cotton chambray',
    descriptor: 'Regular fit, 6 oz, breathable',
    description: 'Lightweight 6 oz indigo chambray shirt with twin button-through chest pockets and gusseted side hems.',
    details: ['6.0 oz Japanese chambray', 'Chain-stitch runoff side gussets', 'Mother-of-pearl buttons'],
    care: ['Machine wash cold', 'Hang dry'],
    price: 128,
    isNew: true,
    sizeSystem: 'alpha',
    modelInfo: 'Model is 1.82 m and wears size M.',
    fitNote: 'Runs true to size.',
    washes: ['Light Wash', 'Mid Wash', 'Ecru']
  },
  {
    slug: 'short-sleeve-camp-shirt',
    name: 'Short-Sleeve Denim Camp Shirt',
    category: 'Shirts',
    audience: 'men',
    season: 'summer',
    rise: null,
    fabricWeightOz: 5.5,
    composition: '70% cotton, 30% Tencel lyocell',
    descriptor: 'Relaxed fit, 5.5 oz, camp collar',
    description: 'Fluid 5.5 oz short-sleeve camp shirt that breathes in high heat and drapes cleanly untucked.',
    details: ['5.5 oz cotton-lyocell weave', 'Flat open camp collar', 'Straight hem with side vents'],
    care: ['Machine wash cold', 'Hang dry'],
    price: 112,
    compareAtPrice: 132,
    sizeSystem: 'alpha',
    modelInfo: 'Model is 1.84 m and wears size M.',
    fitNote: 'Relaxed summer fit.',
    washes: ['Light Wash', 'Stone Wash', 'Ecru']
  },
  {
    slug: 'western-snap-shirt',
    name: 'Western Snap Shirt',
    category: 'Shirts',
    audience: 'unisex',
    season: 'all-season',
    rise: null,
    fabricWeightOz: 8.5,
    composition: '100% cotton',
    descriptor: 'Tailored fit, 8.5 oz, pearl snaps',
    description: 'Midweight 8.5 oz sawtooth-pocket western shirt built to wear buttoned on its own or open as a light layer.',
    details: ['8.5 oz indigo twill', 'Front and back pointed yokes', 'Matte pearl snaps'],
    care: ['Machine wash cold', 'Line dry'],
    price: 138,
    sizeSystem: 'alpha',
    modelInfo: 'Model is 1.77 m and wears size S.',
    fitNote: 'Slightly tapered waist.',
    washes: ['Dark Wash', 'Washed Black', 'Mid Wash']
  },
  {
    slug: 'heavy-overshirt',
    name: 'Heavyweight Overshirt',
    category: 'Shirts',
    audience: 'men',
    season: 'winter',
    rise: null,
    fabricWeightOz: 11.5,
    composition: '100% brushed cotton denim',
    descriptor: 'Boxy fit, 11.5 oz, brushed twill',
    description: 'Brushed 11.5 oz overshirt soft enough against the skin yet thick enough to double as a winter mid-layer.',
    details: ['11.5 oz brushed twill', 'Horn-look buttons', 'Lower side-seam pockets'],
    care: ['Machine wash cold', 'Hang dry'],
    price: 155,
    sizeSystem: 'alpha',
    modelInfo: 'Model is 1.85 m and wears size L.',
    fitNote: 'Roomy fit for layering.',
    washes: ['Raw Indigo', 'Black', 'Dark Wash']
  },

  // 3 SHORTS
  {
    slug: 'mid-rise-cutoff-short',
    name: 'Raw-Hem Cutoff Short',
    category: 'Shorts',
    audience: 'women',
    season: 'summer',
    rise: 'Mid rise',
    fabricWeightOz: 11.0,
    composition: '100% organic cotton',
    descriptor: '4-inch inseam, 11 oz, mid rise',
    description: 'Relaxed thigh cut with bar-tacked frayed hems that stop unraveling right at the lock stitch.',
    details: ['11.0 oz washed twill', '4-inch inseam', 'Button fly'],
    care: ['Machine wash cold', 'Line dry'],
    price: 94,
    sizeSystem: 'waist-length',
    modelInfo: 'Model is 1.73 m and wears 28.',
    fitNote: 'Runs true to size.',
    washes: ['Light Wash', 'Mid Wash', 'Ecru', 'Washed Black']
  },
  {
    slug: 'carpenter-denim-short',
    name: 'Carpenter Short',
    category: 'Shorts',
    audience: 'unisex',
    season: 'summer',
    rise: 'Mid rise',
    fabricWeightOz: 10.5,
    composition: '100% cotton',
    descriptor: '8-inch inseam, 10.5 oz, utility pocket',
    description: 'Knee-skimming 8-inch work short in breathable 10.5 oz denim with side rule pocket and hammer loop.',
    details: ['10.5 oz summer twill', '8-inch inseam', 'Triple-stitched seams'],
    care: ['Machine wash cold', 'Hang dry'],
    price: 108,
    isNew: true,
    sizeSystem: 'waist-length',
    modelInfo: 'Model is 1.81 m and wears 30.',
    fitNote: 'Relaxed fit.',
    washes: ['Stone Wash', 'Light Wash', 'Dark Wash']
  },
  {
    slug: 'pleated-bermuda-short',
    name: 'Pleated Bermuda Short',
    category: 'Shorts',
    audience: 'women',
    season: 'summer',
    rise: 'High rise',
    fabricWeightOz: 9.5,
    composition: '80% cotton, 20% linen',
    descriptor: '10-inch inseam, 9.5 oz, high rise',
    description: 'Tailored long short with crisp front pleats and slant pockets in a cool cotton-linen summer blend.',
    details: ['9.5 oz cotton-linen twill', '10-inch inseam', 'Zip fly with hook bar'],
    care: ['Machine wash cold', 'Hang dry'],
    price: 114,
    compareAtPrice: 135,
    sizeSystem: 'waist-length',
    modelInfo: 'Model is 1.75 m and wears 28.',
    fitNote: 'Runs true to size.',
    washes: ['Ecru', 'Light Wash', 'Dark Wash']
  },

  // 3 SKIRTS
  {
    slug: 'column-midi-skirt',
    name: 'Column Midi Skirt',
    category: 'Skirts',
    audience: 'women',
    season: 'summer',
    rise: 'High rise',
    fabricWeightOz: 10.5,
    composition: '100% organic cotton',
    descriptor: 'Midi length, 10.5 oz, front slit',
    description: 'Straight ankle-clearing column skirt with a deep center-front walking slit and five-pocket waist.',
    details: ['10.5 oz soft-washed denim', '13-inch center front slit', 'Copper rivets'],
    care: ['Machine wash cold', 'Line dry'],
    price: 134,
    sizeSystem: 'alpha',
    modelInfo: 'Model is 1.75 m and wears size S.',
    fitNote: 'Runs true to size.',
    washes: ['Mid Wash', 'Light Wash', 'Ecru']
  },
  {
    slug: 'a-line-mini-skirt',
    name: 'A-Line Mini Skirt',
    category: 'Skirts',
    audience: 'women',
    season: 'summer',
    rise: 'Mid rise',
    fabricWeightOz: 11.5,
    composition: '99% cotton, 1% elastane',
    descriptor: 'Mini length, 11.5 oz, A-line',
    description: 'Clean A-line cut that sits comfortably on the hip without riding up. Finished with contrast topstitching.',
    details: ['11.5 oz comfort stretch denim', 'Patch back pockets', 'Zip fly'],
    care: ['Machine wash cold', 'Hang dry'],
    price: 102,
    sizeSystem: 'alpha',
    modelInfo: 'Model is 1.72 m and wears size XS.',
    fitNote: 'Runs true to size.',
    washes: ['Dark Wash', 'Washed Black', 'Light Wash']
  },
  {
    slug: 'wrap-denim-skirt',
    name: 'Button-Wrap Skirt',
    category: 'Skirts',
    audience: 'women',
    season: 'summer',
    rise: 'High rise',
    fabricWeightOz: 9.8,
    composition: '85% cotton, 15% linen',
    descriptor: 'Below-knee, 9.8 oz, wrap waist',
    description: 'Asymmetric wrap skirt anchored by twin side waist buttons and deep patch pockets in crisp summer twill.',
    details: ['9.8 oz cotton-linen blend', 'Dual-button waist adjustment', 'Wide felled hem'],
    care: ['Machine wash cold', 'Hang dry'],
    price: 126,
    isNew: true,
    sizeSystem: 'alpha',
    modelInfo: 'Model is 1.74 m and wears size S.',
    fitNote: 'Adjustable waist wrap.',
    washes: ['Ecru', 'Stone Wash', 'Raw Indigo']
  },

  // 3 DRESSES & OVERALLS
  {
    slug: 'utility-bib-overall',
    name: 'Utility Bib Overall',
    category: 'Dresses & Overalls',
    audience: 'unisex',
    season: 'all-season',
    rise: null,
    fabricWeightOz: 12.5,
    composition: '100% organic cotton',
    descriptor: 'Relaxed leg, 12.5 oz, brass clasps',
    description: 'Full-length bib overall with adjustable solid brass hardware, divided chest pocket, and straight work leg.',
    details: ['12.5 oz durable twill', 'Solid brass slides and hooks', 'Triple-stitched seams'],
    care: ['Machine wash cold', 'Hang dry'],
    price: 198,
    sizeSystem: 'alpha',
    modelInfo: 'Model is 1.78 m and wears size M.',
    fitNote: 'Relaxed fit.',
    washes: ['Raw Indigo', 'Mid Wash', 'Black']
  },
  {
    slug: 'sleeveless-shift-dress',
    name: 'Sleeveless Denim Shift Dress',
    category: 'Dresses & Overalls',
    audience: 'women',
    season: 'summer',
    rise: null,
    fabricWeightOz: 8.5,
    composition: '75% cotton, 25% lyocell',
    descriptor: 'Knee length, 8.5 oz, side pockets',
    description: 'Clean scoop-neck shift dress in fluid 8.5 oz denim with hidden side-seam pockets and back zip.',
    details: ['8.5 oz breathable drape', 'Concealed back zipper', 'Side-seam pockets'],
    care: ['Machine wash cold', 'Hang dry'],
    price: 152,
    compareAtPrice: 178,
    sizeSystem: 'alpha',
    modelInfo: 'Model is 1.75 m and wears size S.',
    fitNote: 'Runs true to size.',
    washes: ['Light Wash', 'Mid Wash', 'Ecru']
  },
  {
    slug: 'long-sleeve-boiler-suit',
    name: 'Belted Boiler Suit',
    category: 'Dresses & Overalls',
    audience: 'women',
    season: 'winter',
    rise: null,
    fabricWeightOz: 12.0,
    composition: '100% cotton',
    descriptor: 'Full length, 12 oz, belted waist',
    description: 'Long-sleeve one-piece jumpsuit in sturdy 12 oz denim with concealed placket, chest pockets, and tie belt.',
    details: ['12.0 oz structured twill', 'Removable self-fabric belt', 'Gusseted underarms'],
    care: ['Machine wash cold', 'Hang dry'],
    price: 228,
    lowStock: true,
    sizeSystem: 'alpha',
    modelInfo: 'Model is 1.76 m and wears size S.',
    fitNote: 'Regular through hip.',
    washes: ['Dark Wash', 'Washed Black', 'Raw Indigo']
  },

  // 7 ACCESSORIES (3 Bags, 2 Hats & Scarves, 2 Belts & Small Goods)
  {
    slug: 'selvedge-carryall-tote',
    name: 'Selvedge Carryall Tote',
    category: 'Bags',
    audience: 'unisex',
    season: 'all-season',
    rise: null,
    fabricWeightOz: 16.0,
    composition: '100% 16 oz selvedge denim, bridle leather handles',
    descriptor: '22L capacity, 16 oz, double base',
    description: 'Heavy 16 oz denim tote with a double-layered bottom, copper-riveted leather straps, and an interior zip pocket.',
    details: ['16.0 oz unwashed or washed twill', 'Fits a 16-inch laptop', 'Copper rivet stress points'],
    care: ['Spot clean with damp cloth'],
    price: 98,
    sizeSystem: 'one-size',
    modelInfo: 'Measures 15.5 x 14 x 5.5 in.',
    fitNote: 'One size.',
    washes: ['Raw Indigo', 'Black', 'Ecru']
  },
  {
    slug: 'crossbody-messenger-bag',
    name: 'Denim Messenger Bag',
    category: 'Bags',
    audience: 'unisex',
    season: 'all-season',
    rise: null,
    fabricWeightOz: 14.0,
    composition: '100% cotton shell, cotton webbing strap',
    descriptor: '14L capacity, 14 oz, padded sleeve',
    description: 'Weather-resistant flap messenger bag with quick-release steel buckle and padded internal tablet divider.',
    details: ['14.0 oz dense twill', 'Adjustable webbing strap', 'Two under-flap pockets'],
    care: ['Spot clean only'],
    price: 124,
    isNew: true,
    sizeSystem: 'one-size',
    modelInfo: 'Measures 14 x 10.5 x 4 in.',
    fitNote: 'One size.',
    washes: ['Dark Wash', 'Washed Black', 'Stone Wash']
  },
  {
    slug: 'weekender-duffel-bag',
    name: 'Denim Weekender Duffel',
    category: 'Bags',
    audience: 'unisex',
    season: 'winter',
    rise: null,
    fabricWeightOz: 16.5,
    composition: '100% heavy cotton denim, vegetable-tanned trim',
    descriptor: '38L capacity, 16.5 oz, cabin size',
    description: 'Structured overhead-bin duffel in 16.5 oz denim with wide brass zipper opening and detachable shoulder strap.',
    details: ['16.5 oz heavyweight twill', 'Brass #10 YKK zipper', 'Internal shoe pocket'],
    care: ['Brush clean or spot wash'],
    price: 185,
    compareAtPrice: 215,
    sizeSystem: 'one-size',
    modelInfo: 'Measures 20 x 11 x 10 in.',
    fitNote: 'One size.',
    washes: ['Raw Indigo', 'Black']
  },
  {
    slug: 'six-panel-denim-cap',
    name: 'Six-Panel Denim Cap',
    category: 'Hats & Scarves',
    audience: 'unisex',
    season: 'summer',
    rise: null,
    fabricWeightOz: 10.5,
    composition: '100% cotton',
    descriptor: 'Low crown, 10.5 oz, brass buckle',
    description: 'Unstructured six-panel cap with pre-curved brim, stitched eyelets, and an adjustable back strap with brass slide.',
    details: ['10.5 oz washed twill', 'Cotton twill sweatband', 'Solid brass adjuster'],
    care: ['Hand wash cold', 'Air dry on form'],
    price: 48,
    sizeSystem: 'one-size',
    modelInfo: 'Fits head circumference 21.5–24 in.',
    fitNote: 'Adjustable one size.',
    washes: ['Light Wash', 'Stone Wash', 'Raw Indigo', 'Ecru']
  },
  {
    slug: 'indigo-wool-blend-scarf',
    name: 'Indigo Wool-Denim Scarf',
    category: 'Hats & Scarves',
    audience: 'unisex',
    season: 'winter',
    rise: null,
    fabricWeightOz: 9.0,
    composition: '60% merino wool, 40% indigo-dyed cotton',
    descriptor: '72 x 14 in, 9 oz, fringed ends',
    description: 'Warm winter scarf woven from indigo-dyed cotton warp and soft merino weft, finished with short raw fringe.',
    details: ['60% merino / 40% indigo cotton', 'Soft brushed finish', 'Measures 72 x 14 in'],
    care: ['Hand wash cold flat', 'Dry flat'],
    price: 88,
    lowStock: true,
    sizeSystem: 'one-size',
    modelInfo: 'Dimensions: 72 x 14 inches.',
    fitNote: 'One size.',
    washes: ['Dark Wash', 'Black', 'Stone Wash']
  },
  {
    slug: 'bridle-leather-jean-belt',
    name: 'Bridle Leather Jean Belt',
    category: 'Belts & Small Goods',
    audience: 'unisex',
    season: 'all-season',
    rise: null,
    fabricWeightOz: 0,
    composition: '100% vegetable-tanned full-grain bridle leather, solid brass buckle',
    descriptor: '1.5-inch width, 4mm hide, solid brass',
    description: 'Thick 4mm full-grain bridle leather belt sized specifically for standard denim belt loops, with removable Chicago screws.',
    details: ['1.5-inch strap width', 'Solid cast brass roller buckle', 'Seven sizing holes'],
    care: ['Condition annually with neutral balm'],
    price: 78,
    sizeSystem: 'S/M/L',
    modelInfo: 'Take one size up from trouser waist.',
    fitNote: 'Order one size up from waist.',
    washes: ['Black', 'Raw Indigo']
  },
  {
    slug: 'selvedge-card-wallet',
    name: 'Selvedge Card Sleeve',
    category: 'Belts & Small Goods',
    audience: 'unisex',
    season: 'all-season',
    rise: null,
    fabricWeightOz: 15.0,
    composition: '100% 15 oz selvedge denim, leather interior',
    descriptor: '4 card slots, 15 oz, slim profile',
    description: 'Front-pocket card holder wrapping 15 oz selvedge denim around a vegetable-tanned leather core.',
    details: ['4 card slots + folded bill sleeve', 'Waxed linen lock stitching', 'Slim 6mm profile'],
    care: ['Wipe with dry cloth'],
    price: 54,
    compareAtPrice: 65,
    sizeSystem: 'one-size',
    modelInfo: 'Measures 4.0 x 2.9 in.',
    fitNote: 'One size.',
    washes: ['Raw Indigo', 'Black', 'Ecru']
  }
];

function simplifySizesForShort(sizes) {
  // Shorts use single waist sizes 26..36
  const waists = [26, 28, 30, 32, 34, 36];
  return waists.map((w, idx) => ({
    label: String(w),
    waist: w,
    stock: sizes[idx % sizes.length]?.stock ?? 5
  }));
}

const TOP_BESTSELLER_RANK = {
  'lot-01-straight-jean': 1,
  'type-ii-trucker-jacket': 2,
  'chambray-work-shirt': 3,
  'selvedge-carryall-tote': 4
};

let nextFallbackRank = 5;

const products = PRODUCTS_SPEC.map((spec, pIdx) => {
  const colors = spec.washes.map((washName, cIdx) => {
    const wash = WASH_MAP[washName];
    let sizes = buildSizes(spec.sizeSystem, pIdx, cIdx, Boolean(spec.lowStock));
    if (spec.category === 'Shorts') {
      sizes = simplifySizesForShort(sizes);
    }
    const views = ['front', 'back', 'detail', 'fabric'];
    const images = views.map((view, vIdx) => ({
      view,
      alt: `${spec.name} in ${washName} — ${view} view`,
      basePath: `/images/products/${spec.slug}/${wash.slug}-${vIdx + 1}`
    }));
    return {
      name: washName,
      slug: wash.slug,
      hex: wash.hex,
      images,
      sizes
    };
  });

  const reviewCount = spec.reviewCountOverride ?? (6 + (pIdx % 14));
  const reviews = Array.from({ length: 3 }, (_, rIdx) => {
    const tpl = REVIEW_SAMPLES[(pIdx + rIdx) % REVIEW_SAMPLES.length];
    return {
      ...tpl,
      date: `2026-0${(rIdx % 8) + 1}-${10 + ((pIdx + rIdx) % 18)}`,
      isPlaceholder: true
    };
  });
  const avgRating = spec.ratingOverride ?? Number((4.3 + ((pIdx * 3) % 5) * 0.1).toFixed(1));

  return {
    id: `L9-${String(pIdx + 1).padStart(3, '0')}`,
    slug: spec.slug,
    name: spec.name,
    category: spec.category,
    audience: spec.audience,
    season: spec.season,
    fit: spec.fit || null,
    rise: spec.rise || null,
    fabricWeightOz: spec.fabricWeightOz,
    composition: spec.composition,
    descriptor: spec.descriptor,
    description: spec.description,
    details: spec.details,
    care: spec.care,
    price: spec.price,
    compareAtPrice: spec.compareAtPrice || null,
    isBestseller: Boolean(spec.isBestseller),
    bestsellerRank: TOP_BESTSELLER_RANK[spec.slug] ?? nextFallbackRank++,
    isNew: Boolean(spec.isNew),
    createdAt: `2026-${String(12 - Math.floor(pIdx / 4)).padStart(2, '0')}-${String(28 - (pIdx % 20)).padStart(2, '0')}`,
    colors,
    rating: avgRating,
    reviewCount,
    reviews,
    sizeSystem: spec.category === 'Shorts' ? 'waist' : spec.sizeSystem,
    modelInfo: spec.modelInfo,
    fitNote: spec.fitNote,
    isPlaceholder: true
  };
});

fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, 'products.json'), JSON.stringify(products, null, 2));

console.log(`Seeded ${products.length} products into src/data/`);
