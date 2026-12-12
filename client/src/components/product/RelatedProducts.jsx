import { Link } from 'react-router-dom';
import { CATEGORIES } from '../../lib/catalog.js';
import Reveal from '../motion/Reveal.jsx';
import ProductCard from '../shop/ProductCard.jsx';

export default function RelatedProducts({ items, category }) {
  if (items.length === 0) return null;
  const name = CATEGORIES.find((c) => c.slug === category)?.name ?? 'jewelry';

  return (
    <section aria-labelledby="related-heading" className="mt-20">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 id="related-heading" className="t-heading">You may also like</h2>
        <Link to={`/shop?category=${category}`} className="shrink-0 border-b border-black text-[12px] font-semibold uppercase tracking-[0.14em]">
          View all {name.toLowerCase()}
        </Link>
      </div>
      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map((product, i) => (
          <Reveal as="li" key={product.id} delay={i * 0.08}>
            <ProductCard product={product} />
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
