import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { EASE } from '../../lib/motion.js';
import PillLink from './PillLink.jsx';

const LETTERS = 'LINEA'.split('');

function Panel({ children, delay, drift, reduce, overhang }) {
  // overhang is on the side the layer drifts away from, so no edge ever shows
  const layer = overhang === 'top' ? '-top-10 bottom-0' : 'top-0 -bottom-10';
  return (
    <div className="relative overflow-hidden bg-black">
      <motion.div className={`absolute inset-x-0 ${layer}`} style={{ y: drift }}>
        {children}
      </motion.div>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-burgundy"
        initial={reduce ? { opacity: 1 } : { y: '0%' }}
        animate={reduce ? { opacity: 0 } : { y: '-101%' }}
        transition={{ duration: reduce ? 0.3 : 0.9, ease: EASE, delay }}
      />
    </div>
  );
}

export default function Cover() {
  const ref = useRef(null);
  const reduce = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const amount = reduce ? 0 : 40;
 const leftY = useTransform(scrollYProgress, [0, 1], [0, amount]);
const rightY = useTransform(scrollYProgress, [0, 1], [0, -amount]);
  const wordY = useTransform(scrollYProgress, [0, 1], ['0%', reduce ? '0%' : '-12%']);

  return (
    <section
      ref={ref}
      data-surface="dark"
      className="relative grid h-[100svh] min-h-[560px] grid-cols-2 overflow-hidden bg-black text-white"
    >
      <Panel delay={0} drift={leftY} reduce={reduce} overhang="top">
        <img
          src="/products/rings/open-halo-ring-1.webp"
          alt="Open halo ring resting on dark stone"
          className="h-full w-full object-cover"
          fetchPriority="high"
          decoding="async"
        />
      </Panel>
      <Panel delay={0.15} drift={rightY} reduce={reduce} overhang="bottom">
        <img
          src="/covers/dolphin-set-on-model-portrait-1600.webp"
          srcSet="/covers/dolphin-set-on-model-portrait-800.webp 800w, /covers/dolphin-set-on-model-portrait-1600.webp 1600w"
          sizes="50vw"
          className="h-full w-full object-cover object-top"
          alt="Model wearing the dolphin jewelry set"
          fetchPriority="high"
          decoding="async"
        />
      </Panel>

      {/* legibility for the transparent header (top) and the headline (bottom) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/50 to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/60 to-transparent" />

      <div className="absolute bottom-[min(28vw,11rem)] left-5 z-10 lg:bottom-24 lg:left-10">
        <p className="t-caption mb-3 text-gold">New season</p>
        <h1 className="t-display">
          Fine lines.
          <br />
          Everyday gold.
        </h1>
        <PillLink to="/shop" className="mt-6">
          Shop the collection <span aria-hidden="true">→</span>
        </PillLink>
      </div>

      <motion.div
        aria-hidden="true"
        style={{ y: wordY }}
        className="pointer-events-none absolute bottom-0 left-4 z-10 flex select-none text-[24vw] font-extrabold leading-[0.78] tracking-tighter lg:left-auto lg:right-2 lg:text-[min(16vw,15rem)]"
      >
        {LETTERS.map((letter, i) => (
          <span key={i} className="inline-block overflow-hidden pb-[0.04em]">
            <motion.span
              className="inline-block"
              initial={reduce ? { opacity: 0 } : { y: '110%' }}
              animate={reduce ? { opacity: 1 } : { y: '0%' }}
              transition={{ duration: 0.9, ease: EASE, delay: 0.6 + i * 0.05 }}
            >
              {letter}
            </motion.span>
          </span>
        ))}
      </motion.div>
    </section>
  );
}