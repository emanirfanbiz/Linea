import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE } from '../../lib/motion.js';
import {
  BADGE_LABELS,
  SWATCH,
  firstAvailableSize,
  formatMoney,
  totalStock,
} from '../../lib/catalog.js';
import Badge, { StockBadge } from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import { CheckIcon } from '../icons.jsx';
import SizePicker from './SizePicker.jsx';
import QuantityStepper from './QuantityStepper.jsx';

const LOW_AT = 5;

// Right-hand column of the product page. `onAdd({ product, size, quantity })`
// is connected to the bag in Phase 6. Until then the button stays disabled.
export default function ProductInfo({ product, onAdd }) {
  const [sizeId, setSizeId] = useState(() => firstAvailableSize(product)?.id ?? null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const timer = useRef(null);

  const size = product.sizes.find((s) => s.id === sizeId) ?? null;
  const oneSize = product.sizes.length === 1;
  const soldOutAll = totalStock(product) === 0;
  const maxQuantity = size ? Math.min(size.stock, 10) : 1;

  useEffect(() => {
    if (quantity > maxQuantity) setQuantity(Math.max(1, maxQuantity));
  }, [quantity, maxQuantity]);
  useEffect(() => () => clearTimeout(timer.current), []);

  let stock;
  if (soldOutAll || (size && size.stock <= 0)) stock = { tone: 'out', text: 'Sold out' };
  else if (size && size.stock <= LOW_AT) {
    stock = { tone: 'low', text: oneSize ? `Only ${size.stock} left` : `Only ${size.stock} left in size ${size.label}` };
  } else stock = { tone: 'in', text: 'In stock' };

  async function handleAdd() {
    if (!onAdd || !size || size.stock <= 0) return;
    const result = await onAdd({ product, size, quantity });
    if (result === false) return;
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1200);
  }

  const canAdd = Boolean(onAdd) && Boolean(size) && size.stock > 0;

  return (
    <div>
      {product.badge && BADGE_LABELS[product.badge] && <Badge variant="outline">{BADGE_LABELS[product.badge]}</Badge>}

      <h1 className="t-heading mt-3 uppercase tracking-[0.02em]">{product.name}</h1>

      <p className="mt-3 flex flex-wrap items-baseline gap-x-3 text-[22px] font-semibold">
        <span>{formatMoney(product.priceCents)}</span>
        {product.onSale && product.compareAtCents !== null && (
          <>
            <span className="text-[17px] font-normal text-neutral-500 line-through">
              <span className="sr-only">Was </span>
              {formatMoney(product.compareAtCents)}
            </span>
            <span className="text-[12px] font-semibold uppercase tracking-[0.1em] text-signal">Sale</span>
          </>
        )}
      </p>

      <div className="mt-5 flex items-center gap-3 text-[14px]">
        <span className={`size-5 rounded-full ring-1 ring-black ring-offset-2 ${SWATCH[product.color] ?? 'bg-neutral-300'}`} aria-hidden="true" />
        <span>
          <span className="sr-only">Metal: </span>
          {product.materialLabel}
        </span>
      </div>

      <div className="mt-6">
        <SizePicker sizes={product.sizes} value={sizeId} onChange={setSizeId} />
        <p className="mt-3 min-h-6">
          <StockBadge tone={stock.tone}>{stock.text}</StockBadge>
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <QuantityStepper value={quantity} max={maxQuantity} onChange={setQuantity} />
        <Button
          size="lg"
          className="min-w-0 flex-1"
          disabled={!canAdd}
          onClick={handleAdd}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={added ? 'added' : 'add'}
              className="inline-flex items-center gap-2"
              initial={{ y: '60%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              exit={{ y: '-60%', opacity: 0 }}
              transition={{ duration: 0.25, ease: EASE }}
            >
              {added ? (
                <>
                  <CheckIcon width={16} height={16} /> Added
                </>
              ) : (
                'Add to bag'
              )}
            </motion.span>
          </AnimatePresence>
        </Button>
      </div>

      <p className="mt-5 text-[13px] text-neutral-600">Free shipping on orders $100+. 30-day returns.</p>
    </div>
  );
}
