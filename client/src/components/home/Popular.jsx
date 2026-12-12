import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { EASE } from '../../lib/motion.js';
import { getJson } from '../../lib/api.js';
import { formatPrice, normalizeProduct } from '../../lib/products.js';
import TextReveal from '../motion/TextReveal.jsx';
import Reveal from '../motion/Reveal.jsx';
import PillLink from './PillLink.jsx';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'rings', label: 'Rings' },
  { key: 'bracelets', label: 'Bracelets' },
  { key: 'necklaces', label: 'Necklaces' },
  { key: 'earrings', label: 'Earrings' },
];

function badgeText(p) {
  if (p.compareAtCents && p.compareAtCents > p.priceCents) return 'Sale';
  if (p.stock !== null && p.stock > 0 && p.stock <= 3) return `Only ${p.stock} left`;
  return null;
}

function Card({ product, index }) {
  const [first, second] = product.images;
  const badge = badgeText(product);
  return (
    <Reveal delay={index * 0.08}>
      <Link to={`/product/${product.slug}`} className="group block bg-ash text-black">
        <div className="relative aspect-[3/4] overflow-hidden">
          {badge && (
            <span className="t-caption absolute left-3 top-3 z-10 bg-white px-2 py-1 text-signal">{badge}</span>
          )}
          {first && (
            <img src={first} alt={product.name} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          )}
          {second && (
            <img src={second} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
          )}
        </div>
        <div className="p-3 lg:p-4">
          <p className="t-caption text-black">{product.name}</p>
          <p className="mt-1 text-sm font-semibold">
            {formatPrice(product.priceCents)}
            {product.compareAtCents > product.priceCents && (
              <span className="ml-2 text-xs font-normal text-black/50 line-through">{formatPrice(product.compareAtCents)}</span>
            )}
          </p>
          {product.detail && <p className="mt-1 text-xs text-black/60">{product.detail}</p>}
        </div>
      </Link>
    </Reveal>
  );
}

function Promo({ index }) {
  return (
    <Reveal delay={index * 0.08} className="flex flex-col justify-between bg-graphite p-4 text-white lg:p-6">
      <div>
        <p className="t-caption mb-3 text-rose">Fresh twist</p>
        <p className="text-[15px] font-medium leading-snug lg:text-xl">
          Quiet gold with a little sculpture. Pieces that sit close and catch the light.
        </p>
      </div>
      <Link to="/product/sculpted-wave-ring" className="t-caption mt-6 w-fit border-b border-white pb-1">
        Shop sculpted wave
      </Link>
    </Reveal>
  );
}
function SkeletonGrid() {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4" aria-hidden="true">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="skeleton aspect-[3/4] bg-ash" />
      ))}
    </div>
  );
}

export default function Popular() {
  const [tab, setTab] = useState('all');
  const [items, setItems] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    setItems(null);
    setError(false);
    const params = new URLSearchParams({ sort: 'top', limit: '7' });
    if (tab !== 'all') params.set('category', tab);
    getJson(`/api/products?${params}`, ctrl.signal)
      .then((data) => setItems((data.items ?? []).map(normalizeProduct)))
      .catch((e) => {
        if (e.name !== 'AbortError') setError(true);
      });
    return () => ctrl.abort();
  }, [tab]);

  return (
    <section data-surface="dark" className="mx-auto max-w-[1440px] px-5 pb-16 sm:pb-24 lg:px-10 lg:pb-32">
      <p className="t-caption mb-3 text-gold">Popular right now</p>
      <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <TextReveal text="Most loved pieces" className="t-display" />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter popular pieces by category">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              aria-pressed={tab === t.key}
              onClick={() => setTab(t.key)}
              className="relative min-h-11 rounded-full border border-white/60 px-4 text-[13px] font-medium"
            >
              {tab === t.key && (
                <motion.span
                  layoutId="popular-pill"
                  className="absolute inset-0 rounded-full bg-white"
                  transition={{ duration: 0.4, ease: EASE }}
                />
              )}
              <span className={`relative ${tab === t.key ? 'text-black' : 'text-white'}`}>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {error && <p role="alert" className="py-16 text-center text-rose">We could not load the pieces right now. Please try again.</p>}
      {!error && items === null && <SkeletonGrid />}
      {!error && items && items.length === 0 && <p className="py-16 text-center text-rose">No pieces here yet.</p>}
      {!error && items && items.length > 0 && (
        <div key={tab} className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {items.slice(0, 2).map((p, i) => <Card key={p.id} product={p} index={i} />)}
          {items.length >= 2 && <Promo index={2} />}
          {items.slice(2).map((p, i) => <Card key={p.id} product={p} index={i + 3} />)}
        </div>
      )}

      <div className="mt-12 text-center">
        <PillLink to="/shop?sort=top" tone="outline">View all best sellers</PillLink>
      </div>
    </section>
  );
}