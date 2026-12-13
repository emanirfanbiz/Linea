import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, useAnimationControls, useReducedMotion } from 'motion/react';
import { EASE } from '../../lib/motion.js';
import { useSmoothScroll } from './SmoothScroll.jsx';

const STEP = 0.35; // seconds, M10

// Burgundy wipe between routes (M10): the panel slides up over the page,
// the route swaps while the page is covered, then the panel slides away.
// Changing only the query string (filters, sort) never plays the wipe.
// Reduced motion: a plain fade instead of the wipe.
//
// Usage: <PageTransition>{(location) => <Routes location={location}>...</Routes>}</PageTransition>
export default function PageTransition({ children }) {
  const location = useLocation();
  const [shown, setShown] = useState(location);
  const controls = useAnimationControls();
  const reduce = Boolean(useReducedMotion());
  const { scrollToTop } = useSmoothScroll();
  const busy = useRef(false);

  useEffect(() => {
    // Admin pages: plain navigation, no curtain.
    if (location.pathname.startsWith('/admin') || shown.pathname.startsWith('/admin')) {
      if (location !== shown) setShown(location);
      return undefined;
    }

    const transition = { duration: reduce ? 0.2 : STEP, ease: EASE };
    const cover = reduce ? { opacity: 1 } : { y: '0%' };
    const reveal = reduce ? { opacity: 0 } : { y: '-100%' };
    const rest = reduce ? { opacity: 0 } : { y: '100%' };

    if (location.pathname === shown.pathname) {
      // Same page (filters, sort, hash): no wipe.
      if (location !== shown) setShown(location);
      if (busy.current) {
        // A wipe was cancelled halfway (user went back); clear the screen.
        busy.current = false;
        controls.start({ ...reveal, transition }).then(() => controls.set(rest));
      }
      return undefined;
    }

    let cancelled = false;
    busy.current = true;

    (async () => {
      await controls.start({ ...cover, transition });
      if (cancelled) return;
      setShown(location);
      scrollToTop();
      await controls.start({ ...reveal, transition });
      if (cancelled) return;
      controls.set(rest);
      busy.current = false;
    })();

    return () => {
      cancelled = true;
    };
    // `shown` is read as a snapshot when the location changes, on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  return (
    <>
      {children(shown)}
      <motion.div
        aria-hidden="true"
        animate={controls}
        initial={reduce ? { opacity: 0 } : { y: '100%' }}
        className="pointer-events-none fixed inset-0 z-[60] bg-burgundy"
      />
    </>
  );
}
