
import { Link } from 'react-router-dom';
import { EASE } from '../../lib/motion.js';
import { getJson } from '../../lib/api.js';
import { normalizeCategories } from '../../lib/products.js';
import TextReveal from '../motion/TextReveal.jsx';
import Parallax from '../motion/Parallax.jsx';
import { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

const TILES = [
  { slug: 'rings', name: 'Rings', src: '/products/rings/halo-cluster-ring-1.webp' },
  { slug: 'bracelets', name: 'Bracelets', src: '/products/bracelets/two-tone-link-bracelet-1.webp' },
  { slug: 'necklaces', name: 'Necklaces', src: '/covers/heart-initial-chain-necklace-portrait-800.webp' },
  { slug: 'earrings', name: 'Earrings', src: '/products/earrings/oval-link-drop-earrings-1.webp' },
];

function Tile({ tile, index, count }) {
  const ref = useRef(null);
  const reduce = Boolean(useReducedMotion());
  const inView = useInView(ref, { once: true, amount: 0.15 });
  const up = index % 2 === 0; // columns 1 and 3 move up, 2 and 4 move down

  const hidden = reduce ? { opacity: 0 } : { clipPath: 'inset(100% 0% 0% 0%)' };
  const shown = reduce ? { opacity: 1 } : { clipPath: 'inset(0% 0% 0% 0%)' };

  return (
    <div ref={ref} className={index % 2 === 1 ? 'mt-16 lg:mt-[90px]' : ''}>
      <Parallax from={up ? 30 : -30} to={up ? -30 : 30}>
        <motion.div
          initial={hidden}
          animate={inView ? shown : hidden}
          transition={{ duration: 0.8, ease: EASE, delay: index * 0.12 }}
        >
          <Link to={`/shop?category=${tile.slug}`} className="group relative block aspect-[3/4] overflow-hidden bg-graphite">
            <img
              src={tile.src}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-700 ease-linea group-hover:scale-[1.04]"
            />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4 text-white lg:p-6">
              {count != null && <p className="t-caption mb-1 text-rose">{count} pieces</p>}
              <p className="t-sub">{tile.name}</p>
              <span className="t-caption relative mt-3 inline-flex items-center gap-2 pb-1">
                <span className="sm:hidden">Shop</span>
<span className="hidden sm:inline">Shop {tile.name.toLowerCase()}</span>
                <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span>
                <span aria-hidden="true" className="absolute bottom-0 left-0 h-px w-full bg-white/40" />
                <span aria-hidden="true" className="absolute bottom-0 left-0 h-px w-full origin-left scale-x-0 bg-white transition-transform duration-300 group-hover:scale-x-100" />
              </span>
            </div>
          </Link>
        </motion.div>
      </Parallax>
    </div>
  );
}

export default function Categories() {
  const [counts, setCounts] = useState({});

  useEffect(() => {
    const ctrl = new AbortController();
    getJson('/api/categories', ctrl.signal)
      .then((data) => setCounts(normalizeCategories(data)))
      .catch(() => {}); // counts are decoration; the tiles work without them
    return () => ctrl.abort();
  }, []);

  return (
    <section data-surface="dark" className="mx-auto max-w-[1440px] px-5 py-16 sm:py-24 lg:px-10 lg:py-32">
      <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between lg:mb-12">
        <div>
          <p className="t-caption mb-3 text-gold">Shop by category</p>
          <TextReveal text={'Four ways to\nwear gold.'} className="t-display" />
        </div>
        <Link to="/shop" className="t-caption w-fit shrink-0 border-b border-white pb-1">
          View all jewelry
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 pb-24 lg:grid-cols-4 lg:gap-6 lg:pb-[90px]">
        {TILES.map((tile, i) => (
          <Tile key={tile.slug} tile={tile} index={i} count={counts[tile.slug]} />
        ))}
      </div>
    </section>
  );
}