import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronIcon } from '../icons.jsx';
import { EASE } from '../../lib/motion.js';

// Height animates here on purpose: accordions are the one exception (M11).

export function AccordionItem({ title, open, onToggle, children }) {
  const id = useId();
  return (
    <div className="border-b border-black/15">
      <h3>
        <button
          type="button"
          id={`${id}-button`}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={onToggle}
          className="flex w-full items-center justify-between gap-4 py-5 text-left text-[12px] font-semibold uppercase tracking-[0.14em]"
        >
          <span>{title}</span>
          <motion.span
            aria-hidden="true"
            className="flex"
            animate={{ rotate: open ? 180 : 0 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <ChevronIcon width={16} height={16} />
          </motion.span>
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="panel"
            id={`${id}-panel`}
            role="region"
            aria-labelledby={`${id}-button`}
            className="overflow-hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <div className="pb-5 text-[15px] leading-relaxed text-neutral-700">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// items: [{ id, title, content }]. `multiple` allows several open at once.
export default function Accordion({ items, multiple = false, defaultOpen = [] }) {
  const [openIds, setOpenIds] = useState(() => new Set(defaultOpen));

  function toggle(id) {
    setOpenIds((prev) => {
      const next = new Set(multiple ? prev : []);
      if (prev.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="border-t border-black/15">
      {items.map((item) => (
        <AccordionItem
          key={item.id}
          title={item.title}
          open={openIds.has(item.id)}
          onToggle={() => toggle(item.id)}
        >
          {item.content}
        </AccordionItem>
      ))}
    </div>
  );
}
