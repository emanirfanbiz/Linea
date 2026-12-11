import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';

// Moves its content slower or faster than the page. `from` and `to` are
// pixels (-40) or percentages ('-12%'), used as the start and end offset.
// With reduced motion the content simply stays still.
export default function Parallax({ from = -40, to = 40, className = '', children }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [from, to]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={reduce ? undefined : { y }}>{children}</motion.div>
    </div>
  );
}
