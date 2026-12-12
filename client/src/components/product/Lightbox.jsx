import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { EASE } from '../../lib/motion.js';
import { useFocusTrap } from '../../hooks/useFocusTrap.js';
import { useSmoothScroll } from '../motion/SmoothScroll.jsx';
import { CloseIcon } from '../icons.jsx';
import { ArrowIcon } from './GalleryIcons.jsx';

// Zoom view (M13). Scale and fade only. Escape closes, arrow keys move
// between photos, Tab stays inside, focus returns to the zoom button.
export default function Lightbox({ images, index, onIndex, onClose, name, returnFocusRef }) {
  const ref = useRef(null);
  const { stop, start } = useSmoothScroll();
  const count = images.length;
  useFocusTrap(true, ref, { onEscape: onClose, returnFocusRef });

  useEffect(() => {
    stop();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      start();
      document.body.style.overflow = previous;
    };
  }, [stop, start]);

  useEffect(() => {
    if (count < 2) return undefined;
    function onKey(event) {
      if (event.key === 'ArrowRight') onIndex((index + 1) % count);
      if (event.key === 'ArrowLeft') onIndex((index - 1 + count) % count);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [index, count, onIndex]);

  return createPortal(
    <motion.div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={`${name}, enlarged photos`}
      data-surface="dark"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: EASE }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.img
        key={index}
        src={images[index]}
        alt={`${name}, photo ${index + 1} of ${count}`}
        className="max-h-[88vh] max-w-[92vw] object-contain"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: EASE }}
      />
      <button type="button" onClick={onClose} aria-label="Close enlarged photo" className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-full border border-white/60 text-white hover:bg-white hover:text-black">
        <CloseIcon width={20} height={20} />
      </button>
      {count > 1 && (
        <>
          <button type="button" onClick={() => onIndex((index - 1 + count) % count)} aria-label="Previous photo" className="absolute left-4 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 text-white hover:bg-white hover:text-black">
            <ArrowIcon className="rotate-180" />
          </button>
          <button type="button" onClick={() => onIndex((index + 1) % count)} aria-label="Next photo" className="absolute right-4 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 text-white hover:bg-white hover:text-black">
            <ArrowIcon />
          </button>
        </>
      )}
    </motion.div>,
    document.body
  );
}
