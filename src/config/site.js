export const SITE = {
  BRAND_NAME: 'Lot Nine',
  SITE_URL: 'https://lotnine.example',
  TAGLINE: 'Lot Nine makes everyday denim garments and accessories in washed indigo, raw twill, and seasonal weights.',
  CURRENCY: 'USD',
  LOCALE: 'en-US',
  FREE_SHIPPING_THRESHOLD: 175,
  TRUST_STRIP: 'Free shipping over $175 · 30-day returns & exchanges · Ships within 1 business day',
  SHIPPING_METHODS: [
    { id: 'standard', label: 'Standard Ground (3–5 business days)', price: 12, freeOverThreshold: true, eta: '3–5 business days' },
    { id: 'express', label: 'Express Air (1–2 business days)', price: 24, freeOverThreshold: false, eta: '1–2 business days' }
  ],
  RETURNS_SUMMARY: 'Free 30-day returns and size exchanges on unworn items with tags attached.',
  RETURN_WINDOW_DAYS: 30,
  CONTACT: {
    email: 'support@lotnine.example',
    phone: '+1 (555) 019-4820',
    hours: 'Monday–Friday, 9:00–17:00 EST',
    address: '412 Mercer St, Floor 3, Portland, OR 97209'
  },
  PAYMENT_METHODS: ['Visa', 'Mastercard', 'Amex', 'Apple Pay', 'Shop Pay'],
  SOCIAL_LINKS: [
    { label: 'Instagram', href: 'https://instagram.com' },
    { label: 'Journal', href: '/about/' }
  ],
  CATEGORIES: [
    {
      id: 'jeans',
      name: 'Jeans',
      slug: 'jeans',
      description: 'Five-pocket indigo, black, and ecru cuts from 9 oz summer hemp blends to 15 oz selvedge.',
      image: '/images/categories/jeans'
    },
    {
      id: 'jackets-coats',
      name: 'Jackets & Coats',
      slug: 'jackets-coats',
      description: 'Unlined summer overshirts, Type II truckers, and wool-lined winter coats.',
      image: '/images/categories/jackets-coats'
    },
    {
      id: 'shirts',
      name: 'Shirts',
      slug: 'shirts',
      description: 'Lightweight 5.5 oz camp shirts, chambray work shirts, and brushed winter overshirts.',
      image: '/images/categories/shirts'
    },
    {
      id: 'shorts',
      name: 'Shorts',
      slug: 'shorts',
      description: 'Warm-weather cutoff, carpenter, and pleated Bermuda lengths in breathable twill.',
      image: '/images/categories/shorts'
    },
    {
      id: 'skirts',
      name: 'Skirts',
      slug: 'skirts',
      description: 'Column midi, A-line mini, and button-wrap denim skirts for warm days.',
      image: '/images/categories/skirts'
    },
    {
      id: 'dresses-overalls',
      name: 'Dresses & Overalls',
      slug: 'dresses-overalls',
      description: 'Brass-hardware work overalls, shift dresses, and belted boiler suits.',
      image: '/images/categories/dresses-overalls'
    },
    {
      id: 'bags',
      name: 'Bags',
      slug: 'bags',
      description: '14 to 16.5 oz carryall totes, flap messengers, and travel duffels.',
      image: '/images/categories/bags'
    },
    {
      id: 'hats-scarves',
      name: 'Hats & Scarves',
      slug: 'hats-scarves',
      description: 'Six-panel twill caps for sun and indigo-merino scarves for freezing air.',
      image: '/images/categories/hats-scarves'
    },
    {
      id: 'belts-small-goods',
      name: 'Belts & Small Goods',
      slug: 'belts-small-goods',
      description: 'Full-grain bridle leather belts and 15 oz selvedge pocket sleeves.',
      image: '/images/categories/belts-small-goods'
    }
  ],
  COLLECTIONS: [
    {
      slug: 'summer',
      name: 'Summer edit',
      filterType: 'season',
      filterValue: 'summer',
      description: 'Breathable 5.5 to 11 oz chambray, cotton-linen denim, shorts, and skirts for warm weather.',
      image: '/images/categories/summer'
    },
    {
      slug: 'winter',
      name: 'Winter edit',
      filterType: 'season',
      filterValue: 'winter',
      description: 'Heavyweight 14 to 15 oz selvedge, flannel-lined jeans, insulated outerwear, and wool-blend scarves.',
      image: '/images/categories/winter'
    },
    {
      slug: 'jeans',
      name: 'Jeans',
      filterType: 'category',
      filterValue: 'Jeans',
      description: 'Five-pocket indigo, black, and ecru cuts from 9 oz summer hemp blends to 15 oz selvedge.',
      image: '/images/categories/jeans'
    },
    {
      slug: 'jackets-coats',
      name: 'Jackets & Coats',
      filterType: 'category',
      filterValue: 'Jackets & Coats',
      description: 'Unlined summer overshirts, Type II truckers, and wool-lined winter coats.',
      image: '/images/categories/jackets-coats'
    },
    {
      slug: 'shirts',
      name: 'Shirts',
      filterType: 'category',
      filterValue: 'Shirts',
      description: 'Lightweight 5.5 oz camp shirts, chambray work shirts, and brushed winter overshirts.',
      image: '/images/categories/shirts'
    },
    {
      slug: 'shorts',
      name: 'Shorts',
      filterType: 'category',
      filterValue: 'Shorts',
      description: 'Warm-weather cutoff, carpenter, and pleated Bermuda lengths in breathable twill.',
      image: '/images/categories/shorts'
    },
    {
      slug: 'skirts',
      name: 'Skirts',
      filterType: 'category',
      filterValue: 'Skirts',
      description: 'Column midi, A-line mini, and button-wrap denim skirts for warm days.',
      image: '/images/categories/skirts'
    },
    {
      slug: 'dresses-overalls',
      name: 'Dresses & Overalls',
      filterType: 'category',
      filterValue: 'Dresses & Overalls',
      description: 'Brass-hardware work overalls, shift dresses, and belted boiler suits.',
      image: '/images/categories/dresses-overalls'
    },
    {
      slug: 'bags',
      name: 'Bags',
      filterType: 'category',
      filterValue: 'Bags',
      description: '14 to 16.5 oz carryall totes, flap messengers, and travel duffels.',
      image: '/images/categories/bags'
    },
    {
      slug: 'hats-scarves',
      name: 'Hats & Scarves',
      filterType: 'category',
      filterValue: 'Hats & Scarves',
      description: 'Six-panel twill caps for sun and indigo-merino scarves for freezing air.',
      image: '/images/categories/hats-scarves'
    },
    {
      slug: 'belts-small-goods',
      name: 'Belts & Small Goods',
      filterType: 'category',
      filterValue: 'Belts & Small Goods',
      description: 'Full-grain bridle leather belts and 15 oz selvedge pocket sleeves.',
      image: '/images/categories/belts-small-goods'
    }
  ],
  WASHES: [
    { name: 'Raw Indigo', slug: 'raw-indigo', hex: '#1E2A44' },
    { name: 'Dark Wash', slug: 'dark-wash', hex: '#2B3F63' },
    { name: 'Mid Wash', slug: 'mid-wash', hex: '#4F6D96' },
    { name: 'Light Wash', slug: 'light-wash', hex: '#8FA8C7' },
    { name: 'Stone Wash', slug: 'stone-wash', hex: '#B8C6D6' },
    { name: 'Black', slug: 'black', hex: '#1A1A1C' },
    { name: 'Washed Black', slug: 'washed-black', hex: '#4A4D52' },
    { name: 'Ecru', slug: 'ecru', hex: '#E8E2D2' }
  ],
  FITS: [
    { id: 'skinny', label: 'Skinny' },
    { id: 'slim', label: 'Slim' },
    { id: 'straight', label: 'Straight' },
    { id: 'relaxed', label: 'Relaxed' },
    { id: 'wide', label: 'Wide' },
    { id: 'bootcut', label: 'Bootcut' },
    { id: 'barrel', label: 'Barrel' }
  ],
  AUDIENCES: [
    { id: 'women', label: 'Women' },
    { id: 'men', label: 'Men' },
    { id: 'unisex', label: 'Unisex' }
  ],
  SEASONS: [
    { id: 'all', label: 'All' },
    { id: 'summer', label: 'Summer' },
    { id: 'winter', label: 'Winter' }
  ],
  PRICE_RANGES: [
    { id: 'under-100', label: 'Under $100', min: 0, max: 99.99 },
    { id: '100-180', label: '$100 – $180', min: 100, max: 180 },
    { id: '180-250', label: '$180 – $250', min: 180.01, max: 250 },
    { id: 'over-250', label: '$250+', min: 250.01, max: 9999 }
  ],
  SIZE_CHARTS: {
    jeans: {
      note: 'Measured flat across the garment. Rigid 100% cotton denim relaxes roughly 0.5 in (1.3 cm) at the waist after three wears.',
      columns: ['Waist', 'Waist (in)', 'Hip (in)', 'Front Rise (in)', 'Thigh (in)', 'Inseam 30 / 32 / 34'],
      rows: [
        ['26', '26.5', '35.5', '10.0', '20.5', '30 / 32 / 34'],
        ['28', '28.5', '37.5', '10.5', '21.5', '30 / 32 / 34'],
        ['30', '30.5', '39.5', '11.0', '22.5', '30 / 32 / 34'],
        ['32', '32.5', '41.5', '11.5', '23.5', '30 / 32 / 34'],
        ['34', '34.5', '43.5', '12.0', '24.5', '30 / 32 / 34'],
        ['36', '36.5', '45.5', '12.5', '25.5', '30 / 32 / 34']
      ]
    },
    tops: {
      note: 'Garment chest is measured 1 in below the armhole. Take your usual size for a clean layer over a tee.',
      columns: ['Size', 'Chest (in)', 'Shoulder (in)', 'Sleeve (in)', 'Back Length (in)'],
      rows: [
        ['XS', '38.0', '17.0', '24.0', '25.5'],
        ['S', '40.5', '17.8', '24.5', '26.3'],
        ['M', '43.0', '18.5', '25.0', '27.0'],
        ['L', '45.5', '19.3', '25.5', '27.8'],
        ['XL', '48.5', '20.0', '26.0', '28.5']
      ]
    },
    accessories: {
      note: 'Belts are measured from the buckle pin to the center hole. Order one size up from your waist measurement.',
      columns: ['Size', 'Belt Waist Fit (in)', 'Hat Circumference (in)'],
      rows: [
        ['S/M', '28 – 31', '22.0 – 22.8'],
        ['M/L', '32 – 35', '22.8 – 23.6'],
        ['L/XL', '36 – 39', '23.6 – 24.4'],
        ['One Size', 'Adjustable', '21.5 – 24.0']
      ]
    }
  }
};

const currencyFormatter = new Intl.NumberFormat(SITE.LOCALE, {
  style: 'currency',
  currency: SITE.CURRENCY,
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
});

export function formatPrice(amount) {
  const num = Number(amount || 0);
  return currencyFormatter.format(num).replace(/\.00$/, '');
}

export function getWashHex(washName) {
  const found = SITE.WASHES.find((w) => w.name === washName);
  return found ? found.hex : '#263854';
}

export function getCategorySlug(categoryName) {
  const found = SITE.CATEGORIES.find((c) => c.name === categoryName);
  return found ? found.slug : 'jeans';
}

export function getCollectionBySlug(slug) {
  return SITE.COLLECTIONS.find((c) => c.slug === slug) || null;
}
