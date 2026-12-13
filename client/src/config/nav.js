// One place for navigation. In the footer, items without `to` render as plain
// text (the page does not exist yet). Every header item needs a `to`.
//
// Each header item leads somewhere different:
// - All Jewelry: the four categories (/collections page)
// - Holiday Gifts: a price filter that returns a handful of pieces
// - Best Sellers: the products marked featured in the database
// - New In: newest first
export const NAV_LINKS = [
  { label: 'All Jewelry', to: '/shop' },
  { label: 'Holiday Gifts', to: '/shop?maxPrice=130&sort=price-asc' },
  { label: 'Best Sellers', to: '/shop?featured=true' },
  { label: 'New In', to: '/shop?sort=newest' },
];

export const FOOTER_COLUMNS = [
  {
    title: 'Shop',
    links: [
      { label: 'Rings', to: '/shop?category=rings' },
      { label: 'Bracelets', to: '/shop?category=bracelets' },
      { label: 'Necklaces', to: '/shop?category=necklaces' },
      { label: 'Earrings', to: '/shop?category=earrings' },
      { label: 'Best sellers', to: '/shop?featured=true' },
    ],
  },
   {
    title: 'Help',
    links: [
      { label: 'Contact us', to: '/#contact' },
      { label: 'Size guide', to: '/info/size-guide' },
      { label: 'Shipping & returns', to: '/info/shipping-returns' },
    ],
  },
  {
    title: 'About',
    links: [
      { label: 'Our story', to: '/info/our-story' },
      { label: 'Materials & care', to: '/info/materials-care' },
      { label: 'Credits', to: '/info/credits' },
    ],
  },
];