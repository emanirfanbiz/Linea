import { useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import Lightbox from './Lightbox.jsx';
import { ArrowIcon, PlusIcon } from './GalleryIcons.jsx';

// Product photos (M13): dots, a crossfade between photos (0.4 s) and a zoom
// button. Photos are stacked so the change is a pure opacity fade.
export default function ProductGallery({ images, name }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const zoomRef = useRef(null);
  const count = images.length;

  if (count === 0) {
    return <div className="aspect-[3/4] w-full bg-ash" role="img" aria-label={`${name}, no photo available`} />;
  }

  const go = (i) => setIndex((i + count) % count);
  const arrow =
    'absolute top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-black bg-white hover:bg-black hover:text-white';

  return (
    <div className="flex flex-col-reverse gap-4 lg:flex-row lg:gap-5">
      {count > 1 && (
        <ul className="flex justify-center gap-3 lg:flex-col lg:justify-start lg:pt-1" aria-label="Photos">
          {images.map((_, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1} of ${count}`}
                aria-current={i === index ? 'true' : undefined}
                className="flex size-5 items-center justify-center"
              >
                <span className={`block size-2 rounded-full transition-transform duration-300 ease-linea ${i === index ? 'scale-150 bg-black' : 'bg-black/25'}`} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative aspect-[3/4] w-full overflow-hidden bg-ash">
        {images.map((src, i) => (
          <img
            key={src}
            src={src}
            alt={i === index ? `${name}, photo ${i + 1} of ${count}` : ''}
            aria-hidden={i === index ? undefined : true}
            loading={i === 0 ? 'eager' : 'lazy'}
            fetchPriority={i === 0 ? 'high' : 'auto'}
            decoding="async"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[400ms] ease-linea ${i === index ? 'opacity-100' : 'opacity-0'}`}
          />
        ))}

        <button
          ref={zoomRef}
          type="button"
          onClick={() => setZoom(true)}
          aria-label="Enlarge photo"
          className="absolute left-4 top-4 flex size-11 items-center justify-center rounded-full border border-black bg-white hover:bg-black hover:text-white"
        >
          <PlusIcon />
        </button>

        {count > 1 && (
          <>
            <button type="button" onClick={() => go(index - 1)} aria-label="Previous photo" className={`${arrow} left-3`}>
              <ArrowIcon className="rotate-180" width={16} height={16} />
            </button>
            <button type="button" onClick={() => go(index + 1)} aria-label="Next photo" className={`${arrow} right-3`}>
              <ArrowIcon width={16} height={16} />
            </button>
            <p className="absolute bottom-4 left-4 bg-white px-2 py-1 text-[12px] font-medium" aria-hidden="true">
              {index + 1} / {count}
            </p>
          </>
        )}
      </div>

      <AnimatePresence>
        {zoom && (
          <Lightbox images={images} index={index} onIndex={setIndex} onClose={() => setZoom(false)} name={name} returnFocusRef={zoomRef} />
        )}
      </AnimatePresence>
    </div>
  );
}
