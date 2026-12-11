// One place for navigation. Items without `to` render as plain text
// (the page does not exist yet), so nothing in the UI is a dead link.
// Several header items point to /shop until real collections exist.
export const NAV_LINKS = [
  { label: 'All Jewelry', to: '/shop' },
  { label: 'Holiday Gifts', to: '/shop' },
  { label: 'Best Sellers', to: '/shop?featured=true' },
  { label: 'New In', to: '/shop?sort=newest' },
  { label: 'Collections', to: '/shop' },
  { label: 'Jewelry Essentials', to: '/shop' },
  { label: 'Get Inspired', to: '/shop' },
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
    title: 'Customer care',
    links: [
      { label: 'Contact us' },
      { label: 'FAQ' },
      { label: 'Track your order' },
      { label: 'Size guide' },
      { label: 'Shipping & returns' },
    ],
  },
  {
    title: 'Our company',
    links: [
      { label: 'Our story' },
      { label: 'Materials & care' },
      { label: 'Sustainability' },
      { label: 'Credits' },
    ],
  },
];
