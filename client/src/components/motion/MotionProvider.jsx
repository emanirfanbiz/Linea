import { MotionConfig } from 'motion/react';
import { EASE } from '../../lib/motion.js';

// reducedMotion="user": when the OS asks for less motion, transform and layout
// animations are skipped and only opacity changes remain (plain fades).
export default function MotionProvider({ children }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.6, ease: EASE }}>
      {children}
    </MotionConfig>
  );
}
