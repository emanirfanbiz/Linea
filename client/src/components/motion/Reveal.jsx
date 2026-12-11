import { motion } from 'motion/react';
import { EASE } from '../../lib/motion.js';

// Fade-up once when the element enters the screen. Use `delay` to stagger
// siblings (0.08 s steps for product cards, M7).
export default function Reveal({ as = 'div', delay = 0, y = 24, once = true, className, children, ...rest }) {
  const Tag = motion[as] ?? motion.div;
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: '0px 0px -10% 0px' }}
      transition={{ duration: 0.7, ease: EASE, delay }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
