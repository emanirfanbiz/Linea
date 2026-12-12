import { Link } from 'react-router-dom';
import Badge from '../ui/Badge.jsx';
import { cardTag, detailLine, formatMoney, isOneSize } from '../../lib/catalog.js';

// Product card (prototype page 3, M7): second photo crossfades on hover and a
// quick-add bar slides up (desktop only). `onQuickAdd` is wired in Phase 6;
// without it the bar is just a hint that links to the product page.
export default function ProductCard({ product, priority = false, onQuickAdd }) {
  const tag = cardTag(product);
  const [first, second] = product.images;
  const src = product.thumb || first;
  const oneSize = isOneSize(product);
  const canQuickAdd = typeof onQuickAdd === 'function' && oneSize && product.sizes[0].stock > 0;
  const href = `/product/${product.slug}`;

  return (
    <article className="group relative">
      <Link to={href} className="block">
        <div className="relative aspect-[3/4] overflow-hidden bg-ash">
          {src && (
            <img
              src={src}
              alt={product.name}
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : 'auto'}
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          {second && (
            <img
              src={second}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 ease-linea group-hover:opacity-100"
            />
          )}
        </div>
        <div className="bg-ash px-4 pb-4 pt-3">
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em]">{product.name}</h3>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-[14px] font-semibold">
            <span>{formatMoney(product.priceCents)}</span>
            {product.onSale && product.compareAtCents !== null && (
              <>
                <span className="text-[13px] font-normal text-neutral-500 line-through">
                  <span className="sr-only">Was </span>
                  {formatMoney(product.compareAtCents)}
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-signal">Sale</span>
              </>
            )}
          </p>
          <p className="mt-0.5 text-[12px] text-neutral-600">{detailLine(product)}</p>
        </div>
      </Link>

      {tag && (
        <span className="pointer-events-none absolute left-3 top-3">
          <Badge variant={tag.tone}>{tag.label}</Badge>
        </span>
      )}

      {/* Quick-add bar: desktop only, transform only. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 hidden aspect-[3/4] overflow-hidden md:block">
        <div className="pointer-events-auto absolute inset-x-0 bottom-0 translate-y-full transition-transform duration-300 ease-linea group-focus-within:translate-y-0 group-hover:translate-y-0">
          {canQuickAdd ? (
            <button
              type="button"
              onClick={() => onQuickAdd(product, product.sizes[0])}
              className="block h-11 w-full bg-black text-[12px] font-semibold uppercase tracking-[0.14em] text-white hover:bg-signal"
            >
              Quick add
            </button>
          ) : (
            <Link
              to={href}
              tabIndex={-1}
              aria-hidden="true"
              className="flex h-11 w-full items-center justify-center bg-black text-[12px] font-semibold uppercase tracking-[0.14em] text-white hover:bg-signal"
            >
              {oneSize ? 'View piece' : 'Choose size'}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
