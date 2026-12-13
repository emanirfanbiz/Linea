import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { EASE } from '../../lib/motion.js';
import { freeShipping } from '../../lib/cart.js';
import { fetchJson, formatMoney, toProduct, totalStock } from '../../lib/catalog.js';
import { useCart } from '../../context/cartContext.js';
import { useFocusTrap } from '../../hooks/useFocusTrap.js';
import { useSmoothScroll } from '../motion/SmoothScroll.jsx';
import { CloseIcon } from '../icons.jsx';
import Button from '../ui/Button.jsx';
import Skeleton from '../ui/Skeleton.jsx';
import { StockBadge } from '../ui/Badge.jsx';
import QuantityStepper from '../product/QuantityStepper.jsx';

// Bag drawer (prototype page 5, M15 to M17). Bag list on the left, order
// summary on the right; on phones one column with the summary at the bottom.
// Escape closes it, Tab stays inside, focus returns to the button that opened it.

const money = (cents) =>
  `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Numbers roll when they change (M17). Opacity and transform only.
function Roll({ value }) {
  return (
    <span className="relative inline-flex overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          className="inline-block"
          initial={{ y: '60%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '-60%', opacity: 0 }}
          transition={{ duration: 0.3, ease: EASE }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function BagRow({ entry, index, onNavigate }) {
  const { setQuantity, remove } = useCart();
  const { line, key, quantity } = entry;

  if (!line) {
    return (
      <li className="grid grid-cols-[88px_1fr] gap-4 border-b border-black/10 py-5 sm:grid-cols-[112px_1fr]" aria-busy="true">
        <Skeleton className="aspect-[3/4] w-full" />
        <div className="space-y-3">
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="h-3 w-1/4" />
        </div>
      </li>
    );
  }

  const href = `/product/${line.slug}`;
  const max = Math.min(line.stock, 10);
  const lowStock = line.stock <= 5;

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE, delay: index * 0.05 } }}
      exit={{ opacity: 0, x: 40, transition: { duration: 0.25, ease: EASE } }}
      transition={{ duration: 0.3, ease: EASE }}
      className="grid grid-cols-[88px_1fr] gap-4 border-b border-black/10 py-5 sm:grid-cols-[112px_1fr]"
    >
      <Link to={href} onClick={onNavigate} className="block aspect-[3/4] bg-ash" tabIndex={-1} aria-hidden="true">
        {line.image && <img src={line.image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />}
      </Link>

      <div className="flex min-w-0 flex-col">
        <Link to={href} onClick={onNavigate} className="t-caption leading-snug hover:underline">
          {line.name}
        </Link>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 text-[14px] font-semibold">
          <span>{formatMoney(line.priceCents)}</span>
          {line.compareAtCents !== null && line.compareAtCents > line.priceCents && (
            <span className="text-[13px] font-normal text-neutral-500 line-through">
              <span className="sr-only">Was </span>
              {formatMoney(line.compareAtCents)}
            </span>
          )}
        </p>
        <p className="mt-1 text-[13px] text-neutral-600">
          {[line.materialLabel, line.sizeLabel === 'One size' ? 'One size' : `Size ${line.sizeLabel}`].filter(Boolean).join(' · ')}
        </p>
        <p className="mt-1">
          <StockBadge tone={lowStock ? 'low' : 'in'}>{lowStock ? `Only ${line.stock} left` : 'In stock'}</StockBadge>
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-4 pt-3">
          <QuantityStepper
            compact
            value={quantity}
            max={max}
            label={`Quantity of ${line.name}`}
            onChange={(q) => setQuantity(key, q)}
          />
          <button
            type="button"
            onClick={() => remove(key)}
            aria-label={`Remove ${line.name} from bag`}
            className="t-caption border-b border-black pb-0.5 hover:text-signal"
          >
            Remove
          </button>
        </div>
      </div>
    </motion.li>
  );
}

// One featured piece that is not in the bag yet.
let suggestionsPromise = null;
function loadSuggestions() {
  suggestionsPromise ??= fetchJson('/api/products?featured=true&limit=4').catch((err) => {
    suggestionsPromise = null;
    throw err;
  });
  return suggestionsPromise;
}

function Suggestion({ inBagIds, onNavigate }) {
  const { add } = useCart();
  const [products, setProducts] = useState([]);

  useEffect(() => {
    let alive = true;
    loadSuggestions()
      .then((data) => alive && setProducts((data.items || []).map(toProduct).filter(Boolean)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const pick = products.find((p) => !inBagIds.has(p.id) && totalStock(p) > 0);
  if (!pick) return null;
  const oneSize = pick.sizes.length === 1;
  const action = 'shrink-0 border-b border-black pb-0.5 text-[12px] font-semibold uppercase tracking-[0.14em] hover:text-signal';

  return (
    <section aria-labelledby="bag-suggest" className="mt-8 hidden lg:block">
      <h3 id="bag-suggest" className="t-caption">
        You may also like
      </h3>
      <div className="mt-3 flex items-center gap-3 bg-white p-2">
        <Link to={`/product/${pick.slug}`} onClick={onNavigate} tabIndex={-1} aria-hidden="true" className="block aspect-[3/4] w-14 shrink-0 bg-ash">
          {(pick.thumb || pick.images[0]) && (
            <img src={pick.thumb || pick.images[0]} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
          )}
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold">{pick.name}</p>
          <p className="text-[13px]">{formatMoney(pick.priceCents)}</p>
        </div>
        {oneSize ? (
          <button type="button" className={action} onClick={() => add({ productId: pick.id, variantId: pick.sizes[0].id, quantity: 1 })}>
            Add +
          </button>
        ) : (
          <Link to={`/product/${pick.slug}`} onClick={onNavigate} className={action}>
            View
          </Link>
        )}
      </div>
    </section>
  );
}

function Panel() {
  const cart = useCart();
  const ref = useRef(null);
  const { stop, start } = useSmoothScroll();
  useFocusTrap(true, ref, { onEscape: cart.closeBag });

  useEffect(() => {
    stop();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      start();
      document.body.style.overflow = previous;
    };
  }, [stop, start]);

  const { view, count, status, notice, subtotalCents, thresholdCents, closeBag, dismissNotice, refresh } = cart;
  const ship = freeShipping(subtotalCents, thresholdCents);
  const empty = view.length === 0;
  const inBagIds = new Set(view.map((v) => v.productId));

  return (
    <motion.aside
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
      className="fixed inset-y-0 right-0 z-[56] flex w-full max-w-[1000px] flex-col bg-white lg:flex-row"
      initial={{ x: '100%' }}
      animate={{ x: '0%' }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', stiffness: 260, damping: 30 }}
    >
      {/* Bag list */}
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-black/15 px-5 lg:px-8">
          <h2 className="t-caption">Bag ({count})</h2>
          <button type="button" onClick={closeBag} aria-label="Close bag" className="-mr-2 p-2 lg:hidden">
            <CloseIcon width={22} height={22} />
          </button>
        </div>

        <div data-lenis-prevent className="flex-1 overflow-y-auto px-5 py-5 lg:px-8">
          {!empty && (
            <div className="mb-5">
              <p className="text-[15px] font-semibold">
                {ship.free ? 'You have free shipping' : `You are ${formatMoney(ship.remainingCents)} away from free shipping`}
              </p>
              <div className="mt-2 h-1 bg-black/10" aria-hidden="true">
                <motion.div
                  className="h-full origin-left bg-signal"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: ship.ratio }}
                  transition={{ duration: 0.6, ease: EASE }}
                />
              </div>
            </div>
          )}

          {notice && (
            <div role="status" className="mb-4 flex items-start justify-between gap-3 bg-ash p-3 text-[13px]">
              <p>{notice}</p>
              <button type="button" onClick={dismissNotice} aria-label="Dismiss message" className="shrink-0 p-1">
                <CloseIcon width={14} height={14} />
              </button>
            </div>
          )}

          {status === 'error' && !empty && (
            <div role="alert" className="mb-4 bg-ash p-3 text-[13px]">
              <p>We could not refresh prices and stock.</p>
              <button type="button" onClick={refresh} className="mt-1 underline underline-offset-4">
                Try again
              </button>
            </div>
          )}

          {empty ? (
            <div className="py-16 text-center">
              <p className="t-sub">Your bag is empty.</p>
              <p className="mt-2 text-neutral-600">Pieces you add will wait for you here.</p>
              <Button as={Link} to="/shop" variant="outline" className="mt-6" onClick={closeBag}>
                Browse the shop
              </Button>
            </div>
          ) : (
            <ul>
              <AnimatePresence initial={false}>
                {view.map((entry, index) => (
                  <BagRow key={entry.key} entry={entry} index={index} onNavigate={closeBag} />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </div>

      {/* Order summary */}
      <div className="flex shrink-0 flex-col border-t border-black/15 bg-ash p-5 lg:w-[360px] lg:border-l lg:border-t-0 lg:p-8">
        <div className="mb-6 hidden items-center justify-between lg:flex">
          <h2 className="text-[20px] font-semibold uppercase tracking-[0.02em]">Order summary</h2>
          <button type="button" onClick={closeBag} aria-label="Close bag" className="-mr-2 p-2">
            <CloseIcon width={22} height={22} />
          </button>
        </div>

        <dl className="space-y-2.5 text-[14px]">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>
              <Roll value={money(subtotalCents)} />
            </dd>
          </div>
          <div className="flex justify-between">
            <dt>Taxes</dt>
            <dd className="text-neutral-600">-</dd>
          </div>
          <div className="flex justify-between">
            <dt>Est. shipping</dt>
            <dd className="text-neutral-600">At checkout</dd>
          </div>
          <div className="flex items-baseline justify-between border-t border-black/15 pt-3 text-[15px] font-semibold uppercase">
            <dt>Estimated total</dt>
            <dd>
              <Roll value={money(subtotalCents)} />
            </dd>
          </div>
        </dl>

        {!empty && <Suggestion inBagIds={inBagIds} onNavigate={closeBag} />}

        <div className="mt-6 lg:mt-auto lg:pt-8">
          {/* Phase 7: this becomes the real checkout link once payments are decided. */}
                    {empty || status !== 'ready' ? (
            <Button size="lg" className="w-full" disabled>
              Checkout
            </Button>
          ) : (
            <Button as={Link} to="/checkout" size="lg" className="w-full" onClick={closeBag}>
              Checkout
            </Button>
          )}
          <p className="mt-3 text-center text-[13px] text-neutral-600">
            Secure checkout. Your bag is saved on this device.
          </p>
        </div>
      </div>
    </motion.aside>
  );
}

export default function BagDrawer() {
  const { open, closeBag } = useCart();
  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            key="overlay"
            aria-hidden="true"
            className="fixed inset-0 z-[55] bg-black/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            onClick={closeBag}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>{open && <Panel key="panel" />}</AnimatePresence>
    </>
  );
}
