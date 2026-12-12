import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE } from '../../lib/motion.js';
import { useFocusTrap } from '../../hooks/useFocusTrap.js';
import { useSmoothScroll } from '../motion/SmoothScroll.jsx';
import { CloseIcon } from '../icons.jsx';
import Button from '../ui/Button.jsx';
import FilterPanel from './FilterPanel.jsx';

// Full-height filter sheet for phones (prototype page 8). Focus stays inside,
// Escape closes, and focus returns to the Filter button.
function Sheet({ filters, onChange, counts, total, status, onClose, onClearAll, returnFocusRef }) {
  const ref = useRef(null);
  const { stop, start } = useSmoothScroll();
  useFocusTrap(true, ref, { onEscape: onClose, returnFocusRef });

  useEffect(() => {
    stop();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      start();
      document.body.style.overflow = previous;
    };
  }, [stop, start]);

  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label="Filters"
      className="fixed inset-0 z-50 flex flex-col bg-white lg:hidden"
      initial={{ y: '100%' }}
      animate={{ y: '0%' }}
      exit={{ y: '100%' }}
      transition={{ duration: 0.45, ease: EASE }}
    >
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-black/15 px-5">
        <h2 className="t-caption">Filters</h2>
        <div className="flex items-center gap-4">
          <button type="button" onClick={onClearAll} className="text-[13px] text-signal underline underline-offset-4">
            Clear all
          </button>
          <button type="button" onClick={onClose} aria-label="Close filters" className="-mr-2 p-2">
            <CloseIcon width={22} height={22} />
          </button>
        </div>
      </div>
      <div data-lenis-prevent className="flex-1 overflow-y-auto px-5 pb-6">
        <FilterPanel filters={filters} onChange={onChange} counts={counts} idPrefix="m" />
      </div>
      <div className="shrink-0 border-t border-black/15 p-5">
        <Button onClick={onClose} className="w-full">
          {status === 'ready' ? `Show ${total} ${total === 1 ? 'piece' : 'pieces'}` : 'Show results'}
        </Button>
      </div>
    </motion.div>
  );
}

export default function MobileFilters({ open, ...props }) {
  return <AnimatePresence>{open && <Sheet {...props} />}</AnimatePresence>;
}
