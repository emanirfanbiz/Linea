import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { NAV_LINKS } from '../../config/nav.js';
import { EASE } from '../../lib/motion.js';
import { useFocusTrap } from '../../hooks/useFocusTrap.js';
import { useSmoothScroll } from '../motion/SmoothScroll.jsx';
import { CloseIcon } from '../icons.jsx';
import Wordmark from './Wordmark.jsx';
import SearchBar from './SearchBar.jsx';

// Mounted only while the menu is open, so the focus trap and the scroll lock
// start and stop with it. A slim drawer from the left over a dimmed backdrop.
// Escape or a tap on the backdrop closes, Tab stays inside the drawer, and
// focus returns to the hamburger button.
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
    <>
      <motion.div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/60 lg:hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3, ease: EASE }}
      />
      <motion.div
        id="mobile-menu"
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        data-surface="dark"
        className="fixed inset-y-0 left-0 z-50 flex w-[min(80vw,20rem)] flex-col bg-black text-white lg:hidden"
        initial={{ x: '-100%' }}
        animate={{ x: '0%' }}
        exit={{ x: '-100%' }}
        transition={{ duration: 0.4, ease: EASE }}
      >
        <div className="flex h-[var(--nav-h)] items-center justify-between px-5">
          <Wordmark />
          <button type="button" onClick={onClose} aria-label="Close menu" className="-mr-2 p-2">
            <CloseIcon width={22} height={22} />
          </button>
        </div>
                <div className="px-5 pb-4 pt-2">
          <SearchBar variant="drawer" onDone={onClose} />
        </div>
        <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 pb-8 pt-2">
          <ul className="flex flex-col">
            {NAV_LINKS.map((link) => (
              <li key={link.label} className="border-b border-white/10">
                <Link
                  to={link.to}
                  onClick={onClose}
                  className="block py-3.5 text-[17px] font-medium"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </motion.div>
    </>
  );
}

export default function MobileMenu({ open, onClose, returnFocusRef }) {
  return <AnimatePresence>{open && <Panel onClose={onClose} returnFocusRef={returnFocusRef} />}</AnimatePresence>;
}