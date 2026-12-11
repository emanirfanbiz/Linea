import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import Lenis from 'lenis';
import { useReducedMotion } from 'motion/react';

const SmoothScrollContext = createContext({
  stop: () => {},
  start: () => {},
  scrollToTop: () => window.scrollTo(0, 0),
});

// Pause scrolling while a drawer or menu is open: const { stop, start } = useSmoothScroll()
export const useSmoothScroll = () => useContext(SmoothScrollContext);

// Lenis smooth scroll for the whole site. Not created for people who ask for
// reduced motion. Pass `disabled` for the admin area (Phase 8).
export default function SmoothScroll({ children, disabled = false }) {
  const lenisRef = useRef(null);
  const reduce = useReducedMotion();
  const off = disabled || Boolean(reduce);

  useEffect(() => {
    if (off) return undefined;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    let frame = 0;
    function raf(time) {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    }
    frame = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(frame);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [off]);

  const stop = useCallback(() => lenisRef.current?.stop(), []);
  const start = useCallback(() => lenisRef.current?.start(), []);
  const scrollToTop = useCallback(() => {
    if (lenisRef.current) lenisRef.current.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
  }, []);

  const value = useMemo(() => ({ stop, start, scrollToTop }), [stop, start, scrollToTop]);

  return <SmoothScrollContext.Provider value={value}>{children}</SmoothScrollContext.Provider>;
}
