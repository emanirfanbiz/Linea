import { MinusIcon, PlusIcon } from './GalleryIcons.jsx';

export default function QuantityStepper({ value, min = 1, max, onChange }) {
  const btn =
    'flex size-12 items-center justify-center text-black hover:bg-ash disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:bg-transparent';
  return (
    <div className="inline-flex h-12 items-center border border-black/30" role="group" aria-label="Quantity">
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Decrease quantity">
        <MinusIcon width={16} height={16} />
      </button>
      <output aria-live="polite" className="w-8 text-center text-[14px] font-medium">
        {value}
      </output>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity">
        <PlusIcon width={16} height={16} />
      </button>
    </div>
  );
}
