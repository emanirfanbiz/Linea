import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { NAV_LINKS } from '../../config/nav.js';
import { EASE } from '../../lib/motion.js';
import { useFocusTrap } from '../../hooks/useFocusTrap.js';
import { useSmoothScroll } from '../motion/SmoothScroll.jsx';
import { CloseIcon } from '../icons.jsx';
import Wordmark from './Wordmark.jsx';

// Mounted only while the menu is open, so the focus trap and the scroll lock
// start and stop with it. Escape closes, Tab stays inside, focus returns to
// the hamburger button.
function Panel({ onClose, returnFocusRef }) {
  const ref = useRef(null);
  const { stop, start } = useSmoothScroll();

  useFocusTrap(true, ref, { onEscape: onClose, returnFocusRef });

  useEffect(() => {
    stop();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      start();
      document.body.style.overflow = previousOverflow;
    };
  }, [stop, start]);

  return (
    <motion.div
      id="mobile-menu"
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      data-surface="dark"
      className="fixed inset-0 z-50 flex flex-col bg-black text-white lg:hidden"
      initial={{ clipPath: 'inset(0 0 100% 0)' }}
      animate={{ clipPath: 'inset(0 0 0% 0)' }}
      exit={{ clipPath: 'inset(0 0 100% 0)' }}
      transition={{ duration: 0.5, ease: EASE }}
    >
      <div className="flex h-[var(--nav-h)] items-center justify-between px-5">
        <Wordmark />
        <button type="button" onClick={onClose} aria-label="Close menu" className="-mr-2 p-2">
          <CloseIcon width={22} height={22} />
        </button>
      </div>
      <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 pb-10 pt-6">
        <ul className="flex flex-col">
          {NAV_LINKS.map((link) => (
            <li key={link.label} className="border-b border-white/10">
              <Link to={link.to} className="t-heading block py-4">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </motion.div>
  );
}

export default function MobileMenu({ open, onClose, returnFocusRef }) {
  return <AnimatePresence>{open && <Panel onClose={onClose} returnFocusRef={returnFocusRef} />}</AnimatePresence>;
}
