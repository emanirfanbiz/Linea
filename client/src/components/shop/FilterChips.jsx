import { motion } from 'motion/react';
import { CloseIcon } from '../icons.jsx';
import { EASE } from '../../lib/motion.js';

// Removable chips for active filters (M11: they pop in with a small scale).
export default function FilterChips({ chips, onRemove, onClearAll }) {
  if (chips.length === 0) return null;
  return (
    <ul className="flex flex-wrap items-center gap-2" aria-label="Active filters">
      {chips.map((chip) => (
        <motion.li
          key={chip.id}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.25, ease: EASE }}
        >
          <button
            type="button"
            onClick={() => onRemove(chip)}
            aria-label={`Remove filter: ${chip.label}`}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-black bg-white px-4 text-[13px] hover:bg-black hover:text-white"
          >
            {chip.label}
            <CloseIcon width={12} height={12} />
          </button>
        </motion.li>
      ))}
      <li>
        <button type="button" onClick={onClearAll} className="px-2 text-[13px] text-signal underline underline-offset-4">
          Clear all
        </button>
      </li>
    </ul>
  );
}
