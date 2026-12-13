import { MinusIcon, PlusIcon } from './GalleryIcons.jsx';

// `compact` is the smaller version used inside the bag drawer.
export default function QuantityStepper({ value, min = 1, max, onChange, compact = false, label = 'Quantity' }) {
  const box = compact ? 'size-9' : 'size-12';
  const btn = `flex ${box} items-center justify-center text-black hover:bg-ash disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:bg-transparent`;
  return (
    <div className={`inline-flex ${compact ? 'h-9' : 'h-12'} items-center border border-black/30`} role="group" aria-label={label}>
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Decrease quantity">
        <MinusIcon width={14} height={14} />
      </button>
      <output aria-live="polite" className="w-8 text-center text-[14px] font-medium">
        {value}
      </output>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity">
        <PlusIcon width={14} height={14} />
      </button>
    </div>
  );
}
