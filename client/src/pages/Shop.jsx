import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import Layout from '../components/layout/Layout.jsx';
import Button from '../components/ui/Button.jsx';
import { ProductCardSkeleton } from '../components/ui/Skeleton.jsx';
import Breadcrumb from '../components/shop/Breadcrumb.jsx';
import CategoryTabs from '../components/shop/CategoryTabs.jsx';
import FilterPanel from '../components/shop/FilterPanel.jsx';
import FilterChips from '../components/shop/FilterChips.jsx';
import MobileFilters from '../components/shop/MobileFilters.jsx';
import ProductCard from '../components/shop/ProductCard.jsx';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useCart } from '../context/cartContext.js';
import { useCategories, useShopProducts } from '../hooks/useCatalog.js';
import { EASE } from '../lib/motion.js';
import {
  CATEGORIES,
  PAGE_SIZE,
  SORTS,
  activeChips,
  parseShopParams,
  resetFilters,
  toSearchParams,
} from '../lib/catalog.js';

const PROMO_SLUG = 'sculpted-wave-ring';

function SortSelect({ value, onChange, className = '' }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label="Sort by"
      className={`cursor-pointer bg-transparent ${className}`}
    >
      {SORTS.map((s) => (
        <option key={s.value} value={s.value}>
          {s.label}
        </option>
      ))}
    </select>
  );
}

function PromoTile() {
  return (
    <div className="flex h-full min-h-72 flex-col justify-between bg-graphite p-6 text-white" data-surface="dark">
      <div>
        <p className="t-caption text-gold">Fresh twist</p>
        <p className="t-sub mt-4">Quiet gold with a little sculpture. Pieces that sit close and catch the light.</p>
      </div>
      <Link to={`/product/${PROMO_SLUG}`} className="self-start border-b border-white pb-1 text-[12px] font-semibold uppercase tracking-[0.14em]">
        Shop sculpted wave
      </Link>
    </div>
  );
}

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => parseShopParams(searchParams), [searchParams]);
  const apply = useCallback(
    (patch) => setSearchParams(toSearchParams({ ...filters, ...patch })),
    [filters, setSearchParams]
  );

  const { status, items, total, page, pages, loadingMore, moreError, loadMore, retry } = useShopProducts(filters);
  const { counts } = useCategories();
  const cart = useCart();
  const [sheetOpen, setSheetOpen] = useState(false);
  const filterButtonRef = useRef(null);

  const single = filters.category.length === 1 ? CATEGORIES.find((c) => c.slug === filters.category[0]) : null;
  const heading = filters.q ? `Results for \u201c${filters.q}\u201d` : single ? single.name : 'All jewelry';
  const chips = activeChips(filters);

  usePageMeta({
    title: filters.q ? `Search: ${filters.q}` : heading,
    description: single
      ? `Shop LINEA ${single.name.toLowerCase()}: fine-line jewelry in gold vermeil and sterling silver.`
      : 'Shop LINEA fine-line jewelry in gold vermeil and sterling silver: rings, bracelets, necklaces and earrings.',
  });

  const clearAll = () => apply(resetFilters(filters));
  const removeChip = (chip) => apply(chip.patch);

  const showPromo =
    status === 'ready' &&
    items.length >= 3 &&
    chips.length === 0 &&
    !filters.featured &&
    (filters.category.length === 0 || (filters.category.length === 1 && filters.category[0] === 'rings'));

  const cells = items.map((product, index) => ({ type: 'product', product, index }));
  if (showPromo) cells.splice(2, 0, { type: 'promo' });

  const breadcrumb = [{ label: 'Home', to: '/' }, { label: 'All jewelry', to: single ? '/shop' : undefined }];
  if (single) breadcrumb.push({ label: single.name });

  return (
    <Layout>
      <div className="mx-auto max-w-[1440px] px-5 pb-20 pt-6 lg:px-10">
        <Breadcrumb items={breadcrumb} />
        <div className="mt-3">
          <CategoryTabs filters={filters} />
        </div>

        {/* Phones: Filter and Sort buttons (prototype page 8) */}
        <div className="mt-5 grid grid-cols-2 border border-black/30 lg:hidden">
          <button
            ref={filterButtonRef}
            type="button"
            onClick={() => setSheetOpen(true)}
            className="h-12 border-r border-black/30 text-[12px] font-semibold uppercase tracking-[0.14em]"
          >
            Filter{chips.length > 0 ? ` (${chips.length})` : ''}
          </button>
          <div className="relative flex h-12 items-center justify-center text-[12px] font-semibold uppercase tracking-[0.14em]">
            <span aria-hidden="true">Sort</span>
            <SortSelect value={filters.sort} onChange={(sort) => apply({ sort })} className="absolute inset-0 h-full w-full opacity-0" />
          </div>
        </div>

        <div className="mt-8 flex gap-10">
          <aside aria-label="Filters" className="hidden w-60 shrink-0 lg:block">
            <div data-lenis-prevent className="sticky top-[calc(var(--header-h)+1rem)] max-h-[calc(100vh-var(--header-h)-2rem)] overflow-y-auto pr-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="t-caption">Filters</h2>
                {chips.length > 0 && (
                  <button type="button" onClick={clearAll} className="text-[13px] text-signal underline underline-offset-4">
                    Clear all
                  </button>
                )}
              </div>
              <FilterPanel filters={filters} onChange={apply} counts={counts} idPrefix="d" />
            </div>
          </aside>

          <section className="min-w-0 flex-1" aria-label="Products">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="t-heading">{heading}</h1>
                <p className="mt-1 min-h-6 text-[14px] text-neutral-600" aria-live="polite">
                  {status === 'ready' ? `${total} ${total === 1 ? 'piece' : 'pieces'}` : status === 'loading' ? 'Loading' : ''}
                </p>
              </div>
              <label className="hidden items-center gap-2 text-[13px] lg:flex">
                <span className="text-neutral-600">Sort:</span>
                <SortSelect value={filters.sort} onChange={(sort) => apply({ sort })} className="py-2 font-medium" />
              </label>
            </div>

            {chips.length > 0 && (
              <div className="mt-4">
                <FilterChips chips={chips} onRemove={removeChip} onClearAll={clearAll} />
              </div>
            )}

            <div className="mt-6">
              {status === 'loading' && (
                <ul className="grid grid-cols-2 gap-x-4 gap-y-8 xl:grid-cols-4 lg:grid-cols-3" aria-busy="true">
                  {Array.from({ length: PAGE_SIZE }, (_, i) => (
                    <li key={i}>
                      <ProductCardSkeleton />
                    </li>
                  ))}
                </ul>
              )}

              {status === 'error' && (
                <div role="alert" className="border border-black/15 px-6 py-16 text-center">
                  <p className="t-sub">We could not load the shop.</p>
                  <p className="mt-2 text-neutral-600">Check your connection and try again.</p>
                  <Button variant="outline" className="mt-6" onClick={retry}>
                    Try again
                  </Button>
                </div>
              )}

              {status === 'ready' && items.length === 0 && (
                <div className="border border-black/15 px-6 py-16 text-center">
                  <p className="t-sub">No pieces match these filters.</p>
                  <p className="mt-2 text-neutral-600">Remove a filter or pick another category.</p>
                  <Button variant="outline" className="mt-6" onClick={clearAll}>
                    Clear all
                  </Button>
                </div>
              )}

              {status === 'ready' && items.length > 0 && (
                <>
                  <ul className="grid grid-cols-2 gap-x-4 gap-y-8 xl:grid-cols-4 lg:grid-cols-3">
                    {cells.map((cell, position) => (
                      <motion.li
                        key={cell.type === 'promo' ? 'promo' : cell.product.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, ease: EASE, delay: (position % PAGE_SIZE) * 0.05 }}
                      >
                        {cell.type === 'promo' ? <PromoTile /> : <ProductCard
                            product={cell.product}
                            priority={cell.index < 4}
                            onQuickAdd={(product, size) => cart.add({ productId: product.id, variantId: size.id, quantity: 1 })}
                          />}
                      </motion.li>
                    ))}
                  </ul>

                  <div className="mt-12 flex flex-col items-center gap-4">
                    <p className="text-[13px] text-neutral-600">
                      Showing {items.length} of {total}
                    </p>
                    <div className="h-0.5 w-40 bg-black/10" aria-hidden="true">
                      <div
                        className="h-full origin-left bg-black transition-transform duration-500 ease-linea"
                        style={{ transform: `scaleX(${Math.min(1, items.length / Math.max(total, 1))})` }}
                      />
                    </div>
                    {page < pages && (
                      <Button variant="outline" onClick={loadMore} disabled={loadingMore}>
                        {loadingMore ? 'Loading' : 'Load more'}
                      </Button>
                    )}
                    {moreError && (
                      <p role="alert" className="text-[13px] text-signal">
                        Could not load more pieces. Try again.
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      </div>

      <MobileFilters
        open={sheetOpen}
        filters={filters}
        onChange={apply}
        counts={counts}
        total={total}
        status={status}
        onClose={() => setSheetOpen(false)}
        onClearAll={clearAll}
        returnFocusRef={filterButtonRef}
      />
    </Layout>
  );
}
