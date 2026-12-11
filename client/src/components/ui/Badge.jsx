// Prototype page 1: SALE (red), TRENDING (outlined). `tag` is the small
// label that sits on product photos ("Trending", "Best seller", "New in").
const variants = {
  sale: 'bg-signal text-white text-[10px] font-semibold uppercase tracking-[0.1em]',
  outline: 'border border-black bg-white text-black text-[10px] font-semibold uppercase tracking-[0.1em]',
  tag: 'bg-white text-black text-[11px] font-medium',
  low: 'bg-white text-signal text-[11px] font-medium',
};

export default function Badge({ variant = 'outline', className = '', children }) {
  return (
    <span className={`inline-flex items-center px-2 py-1 leading-none ${variants[variant] ?? variants.outline} ${className}`}>
      {children}
    </span>
  );
}

// "● In stock", "● Only 3 left", "● Sold out"
const tones = {
  in: { dot: 'bg-instock', text: 'text-instock', label: 'In stock' },
  low: { dot: 'bg-signal', text: 'text-signal', label: 'Low stock' },
  out: { dot: 'bg-neutral-400', text: 'text-neutral-500', label: 'Sold out' },
};

export function StockBadge({ tone = 'in', children, className = '' }) {
  const t = tones[tone] ?? tones.in;
  return (
    <span className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${t.text} ${className}`}>
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${t.dot}`} />
      {children ?? t.label}
    </span>
  );
}
