export const HOME_DATA = {
  hero: {
    title: 'Denim for every season',
    subtitle: 'Cut in breathable 5.5 oz summer chambray and dense 15 oz winter selvedge across seven graded fits.',
    ctaLabel: 'Shop all denim',
    ctaHref: '/shop/',
    imageBase: '/images/home/hero',
    imageAlt: 'Two models standing in daylight wearing heavyweight raw dark indigo selvedge jeans and mid-wash denim trucker jackets',
    placeholder: false
  },
  productRows: {
    newArrivals: {
      id: 'new-arrivals',
      heading: 'New arrivals',
      viewAllLabel: 'View all',
      viewAllHref: '/shop/?sort=newest',
      sort: 'newest',
      count: 4
    },
    bestSellers: {
      id: 'best-sellers',
      heading: 'Best sellers',
      viewAllLabel: 'View all',
      viewAllHref: '/shop/',
      sort: 'bestsellers',
      count: 4
    }
  },
  fadeCompare: {
    heading: 'How our denim ages',
    subtitle: 'Drag the handle left or right to compare unwashed cloth against twelve months of wear.',
    beforeLabel: 'New',
    afterLabel: 'After 12 months',
    placeholder: true,
    pairs: [
      {
        id: 'raw-jeans',
        tabLabel: 'Raw jeans',
        productSlug: 'lot-01-straight-jean',
        productName: 'Straight Jean, Raw Indigo',
        linkLabel: 'View Straight Jean',
        note: '12.5 oz ring-spun twill softens at the knee and shows vertical indigo fades after roughly 180 wears.',
        beforeDesktop: '/images/compare/raw-jeans-new-desktop',
        afterDesktop: '/images/compare/raw-jeans-aged-desktop',
        beforeMobile: '/images/compare/raw-jeans-new-mobile',
        afterMobile: '/images/compare/raw-jeans-aged-mobile',
        beforeAlt: 'Straight Jean in unwashed Raw Indigo before wear',
        afterAlt: 'Straight Jean in Raw Indigo after twelve months of natural wear fades',
        placeholder: true
      },
      {
        id: 'jacket',
        tabLabel: 'Jacket',
        productSlug: 'type-ii-trucker-jacket',
        productName: 'Type II Trucker Jacket, Raw Indigo',
        linkLabel: 'View Trucker Jacket',
        note: '13.5 oz unwashed twill molds to the shoulders while seams and chest flaps lift to a mid-blue tone.',
        beforeDesktop: '/images/compare/jacket-new-desktop',
        afterDesktop: '/images/compare/jacket-aged-desktop',
        beforeMobile: '/images/compare/jacket-new-mobile',
        afterMobile: '/images/compare/jacket-aged-mobile',
        beforeAlt: 'Type II Trucker Jacket in crisp unwashed Raw Indigo',
        afterAlt: 'Type II Trucker Jacket after twelve months of arm creases and washed indigo tone',
        placeholder: true
      },
      {
        id: 'shorts',
        tabLabel: 'Shorts',
        productSlug: 'carpenter-denim-short',
        productName: 'Carpenter Short, Stone Wash',
        linkLabel: 'View Carpenter Short',
        note: '10.5 oz summer twill relaxes along pocket edges and takes on an even, sun-softened surface.',
        beforeDesktop: '/images/compare/shorts-new-desktop',
        afterDesktop: '/images/compare/shorts-aged-desktop',
        beforeMobile: '/images/compare/shorts-new-mobile',
        afterMobile: '/images/compare/shorts-aged-mobile',
        beforeAlt: 'Carpenter Short fresh from initial rinse',
        afterAlt: 'Carpenter Short after a full summer season of washes and wear',
        placeholder: true
      }
    ]
  }
};
