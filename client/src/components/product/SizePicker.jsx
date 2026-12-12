import { useId } from 'react';
import { motion } from 'motion/react';
import { EASE } from '../../lib/motion.js';

// Size pills (M14): a black background slides to the chosen size, sold-out
// sizes are disabled and struck through. Built on radio inputs, so arrow
// keys work and screen readers announce it as a group.
export default function SizePicker({ sizes, value, onChange }) {
  const name = useId();
  const selected = sizes.find((s) => s.id === value);

  return (
    <fieldset>
      <legend className="t-caption mb-3">
        {sizes.length === 1 ? 'Size' : 'Size:'} <span className="font-medium normal-case tracking-normal">{selected ? selected.label : 'Select a size'}</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {sizes.map((size) => {
          const soldOut = size.stock <= 0;
          const checked = size.id === value;
          return (
            <label
              key={size.id}
              className={`relative flex h-11 min-w-11 items-center justify-center border px-3 text-[14px] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-black ${
                soldOut ? 'cursor-not-allowed border-black/15 text-neutral-400' : `cursor-pointer ${checked ? 'border-black' : 'border-black/30 hover:border-black'}`
              }`}
            >
              <input
                type="radio"
                name={name}
                value={size.id}
                checked={checked}
                disabled={soldOut}
                onChange={() => onChange(size.id)}
                className="sr-only"
              />
              {checked && (
                <motion.span layoutId={`${name}-indicator`} aria-hidden="true" className="absolute inset-0 bg-black" transition={{ duration: 0.3, ease: EASE }} />
              )}
              <span className={`relative z-10 ${checked ? 'text-white' : ''} ${soldOut ? 'line-through' : ''}`}>
                {size.label}
                {soldOut && <span className="sr-only"> (sold out)</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
