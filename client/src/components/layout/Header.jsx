import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { NAV_LINKS } from '../../config/nav.js';
import { EASE } from '../../lib/motion.js';
import { underlineLink } from '../../lib/classes.js';
import { BagIcon, MenuIcon } from '../icons.jsx';
import AnnouncementBar from './AnnouncementBar.jsx';
import MobileMenu from './MobileMenu.jsx';
import Wordmark from './Wordmark.jsx';
import SearchBar from './SearchBar.jsx';

// M1. variant="transparent" sits over a cover image and turns solid black
// after 60 px of scroll. variant="solid" is always black (inner pages).
// The whole block (announcement bar + header) hides when scrolling down
// and returns when scrolling up. Only transform and opacity animate.
//
// bagCount and onBagClick are wired to the cart in Phase 6.
export default function Header({ variant = 'solid', bagCount = 0, onBagClick }) {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const { pathname, search } = useLocation();

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const previous = scrollY.getPrevious() ?? 0;
    setScrolled(latest > 60);
    setHidden(latest > previous && latest > 120);
  });

  // Close the mobile menu after navigating.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname, search]);

  const solid = variant === 'solid' || scrolled || menuOpen;
  const current = pathname + search;
  const activeIndex = NAV_LINKS.findIndex((link) => link.to === current);

  return (
    <>
      <motion.div
        className="fixed inset-x-0 top-0 z-40"
        animate={{ y: hidden && !menuOpen ? '-100%' : '0%' }}
        transition={{ duration: 0.4, ease: EASE }}
        onFocusCapture={() => setHidden(false)}
      >
        <AnnouncementBar />
        <div data-surface="dark" className="relative text-white">
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 bg-black"
            initial={false}
            animate={{ opacity: solid ? 1 : 0 }}
            transition={{ duration: 0.3, ease: EASE }}
          />
          <nav
            aria-label="Main"
            className="relative mx-auto flex h-[var(--nav-h)] max-w-[1440px] items-center justify-between gap-8 px-5 lg:px-10"
          >
            <div className="flex items-center gap-10">
              <button
                ref={menuButtonRef}
                type="button"
                aria-label="Open menu"
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                onClick={() => setMenuOpen(true)}
                className="-ml-2 p-2 lg:hidden"
              >
                <MenuIcon width={22} height={22} />
              </button>

              <Wordmark className="hidden lg:block" />

              <ul className="hidden items-center gap-7 lg:flex">
                {NAV_LINKS.map((link, index) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      aria-current={index === activeIndex ? 'page' : undefined}
                      className={`${underlineLink} text-[13.5px] font-medium ${index === activeIndex ? 'after:scale-x-100' : ''}`}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <Wordmark className="absolute left-1/2 -translate-x-1/2 lg:hidden" />

                        <div className="flex items-center gap-5">
              <SearchBar variant="header" className="hidden lg:flex" />
              <button
                type="button"
                onClick={onBagClick}
                aria-label={bagCount > 0 ? `Open bag, ${bagCount} items` : 'Open bag'}
                className="relative -mr-2 p-2"
              >
                <BagIcon width={22} height={22} />
                {bagCount > 0 && (
                  <motion.span
                    key={bagCount}
                    animate={{ scale: [1, 1.25, 1] }}
                    transition={{ duration: 0.4, ease: EASE }}
                    className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-signal px-1 text-[10px] font-semibold leading-none text-white"
                  >
                    {bagCount}
                  </motion.span>
                )}
              </button>
            </div>
          </nav>
        </div>
      </motion.div>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} returnFocusRef={menuButtonRef} />
    </>
  );
}
