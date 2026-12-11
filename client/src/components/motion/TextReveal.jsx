import { Fragment } from 'react';
import { motion } from 'motion/react';
import { EASE } from '../../lib/motion.js';

const container = { hidden: {}, visible: { transition: { staggerChildren: 0.06 } } };

// Section titles (M4): words rise out of a mask, staggered 0.06 s, once.
// Use "\n" in `text` for line breaks. The prototype mentions a light blur;
// blur is not on the transform/opacity/clip-path list, so it is off by default.
export default function TextReveal({ as = 'h2', text, blur = false, className = '', ...rest }) {
  const Tag = motion[as] ?? motion.h2;
  const hidden = { opacity: 0, y: '0.7em', ...(blur ? { filter: 'blur(4px)' } : {}) };
  const visible = {
    opacity: 1,
    y: 0,
    ...(blur ? { filter: 'blur(0px)' } : {}),
    transition: { duration: 0.7, ease: EASE },
  };
  const lines = String(text).split('\n');

  return (
    <Tag
      aria-label={String(text).replace(/\n/g, ' ')}
      className={className}
      variants={container}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      {...rest}
    >
      {lines.map((line, lineIndex) => {
        const words = line.split(' ');
        return (
          <span key={lineIndex} aria-hidden="true" className="block">
            {words.map((word, wordIndex) => (
              <Fragment key={wordIndex}>
                <span className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em] align-bottom">
                  <motion.span className="inline-block" variants={{ hidden, visible }}>
                    {word}
                  </motion.span>
                </span>
                {wordIndex < words.length - 1 ? ' ' : null}
              </Fragment>
            ))}
          </span>
        );
      })}
    </Tag>
  );
}
