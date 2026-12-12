import { useEffect, useState } from 'react';
import { AccordionItem } from '../ui/Accordion.jsx';
import {
  CATEGORIES,
  COLORS,
  MATERIALS,
  SIZES,
  STONES,
  SWATCH,
  toggleInList,
} from '../../lib/catalog.js';

// The filter groups, shared by the desktop sidebar and the mobile sheet.
// `onChange(patch)` receives a partial filter state, for example { size: ['7'] }.

function CheckRow({ id, label, checked, onChange, count }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center gap-3 py-1.5 text-[14px] text-black">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 shrink-0 cursor-pointer appearance-none border border-black/60 bg-white checked:border-black checked:bg-black"
      />
      <span className="flex-1">{label}</span>
      {count !== undefined && <span className="text-[13px] text-neutral-500">{count}</span>}
    </label>
  );
}

function PriceFilter({ minPrice, maxPrice, onChange }) {
  const [min, setMin] = useState(minPrice ?? '');
  const [max, setMax] = useState(maxPrice ?? '');

  // Follow the URL when filters are cleared or changed elsewhere.
  useEffect(() => {
    setMin(minPrice ?? '');
    setMax(maxPrice ?? '');
  }, [minPrice, maxPrice]);

  const toInt = (value) => {
    if (value === '') return null;
    const n = Number(value);
    return Number.isInteger(n) && n >= 0 && n <= 100000 ? n : null;
  };

  function commit() {
    let lo = toInt(min);
    let hi = toInt(max);
    if (lo !== null && hi !== null && lo > hi) [lo, hi] = [hi, lo];
    if (lo !== minPrice || hi !== maxPrice) onChange({ minPrice: lo, maxPrice: hi });
    else {
      setMin(lo ?? '');
      setMax(hi ?? '');
    }
  }

  const field =
    'h-10 w-full border border-black/25 bg-white px-3 text-[14px] outline-none transition-colors duration-300 hover:border-black/50 focus:border-black';
  const onKey = (e) => {
    if (e.key === 'Enter') commit();
  };

  return (
    <div className="flex items-center gap-3">
      <label className="flex-1 text-[12px] text-neutral-600">
        <span className="mb-1 block">Min ($)</span>
        <input type="number" inputMode="numeric" min="0" max="100000" step="1" value={min} onChange={(e) => setMin(e.target.value)} onBlur={commit} onKeyDown={onKey} className={field} />
      </label>
      <label className="flex-1 text-[12px] text-neutral-600">
        <span className="mb-1 block">Max ($)</span>
        <input type="number" inputMode="numeric" min="0" max="100000" step="1" value={max} onChange={(e) => setMax(e.target.value)} onBlur={commit} onKeyDown={onKey} className={field} />
      </label>
    </div>
  );
}

export default function FilterPanel({ filters, onChange, counts = {}, idPrefix = 'filter' }) {
  const [open, setOpen] = useState(() => {
    const initial = new Set(['category', 'material', 'price']);
    if (filters.availability) initial.add('availability');
    if (filters.stone.length) initial.add('stone');
    if (filters.color.length) initial.add('color');
    if (filters.size.length) initial.add('size');
    return initial;
  });

  const toggle = (id) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const item = (id, title, children) => (
    <AccordionItem key={id} title={title} open={open.has(id)} onToggle={() => toggle(id)}>
      {children}
    </AccordionItem>
  );

  return (
    <div className="border-t border-black/15">
      {item(
        'availability',
        'Availability',
        <CheckRow id={`${idPrefix}-instock`} label="In stock only" checked={filters.availability} onChange={(v) => onChange({ availability: v })} />
      )}

      {item(
        'category',
        'Category',
        CATEGORIES.map((c) => (
          <CheckRow
            key={c.slug}
            id={`${idPrefix}-cat-${c.slug}`}
            label={c.name}
            count={counts[c.slug]}
            checked={filters.category.includes(c.slug)}
            onChange={() => onChange({ category: toggleInList(filters.category, c.slug) })}
          />
        ))
      )}

      {item(
        'material',
        'Material',
        Object.entries(MATERIALS).map(([slug, label]) => (
          <CheckRow
            key={slug}
            id={`${idPrefix}-mat-${slug}`}
            label={label}
            checked={filters.material.includes(slug)}
            onChange={() => onChange({ material: toggleInList(filters.material, slug) })}
          />
        ))
      )}

      {item(
        'stone',
        'Stone',
        Object.entries(STONES).map(([slug, label]) => (
          <CheckRow
            key={slug}
            id={`${idPrefix}-stone-${slug}`}
            label={label}
            checked={filters.stone.includes(slug)}
            onChange={() => onChange({ stone: toggleInList(filters.stone, slug) })}
          />
        ))
      )}

      {item(
        'color',
        'Colour',
        <div className="flex gap-3">
          {Object.entries(COLORS).map(([slug, label]) => {
            const on = filters.color.includes(slug);
            return (
              <button
                key={slug}
                type="button"
                aria-pressed={on}
                aria-label={label}
                title={label}
                onClick={() => onChange({ color: toggleInList(filters.color, slug) })}
                className={`size-7 rounded-full ring-offset-2 ${SWATCH[slug]} ${on ? 'ring-2 ring-black' : 'ring-1 ring-black/20 hover:ring-black/50'}`}
              />
            );
          })}
        </div>
      )}

      {item(
        'size',
        'Size',
        <div className="flex flex-wrap gap-2">
          {SIZES.map((size) => {
            const on = filters.size.includes(size);
            return (
              <button
                key={size}
                type="button"
                aria-pressed={on}
                onClick={() => onChange({ size: toggleInList(filters.size, size) })}
                className={`h-10 min-w-10 border px-3 text-[14px] ${on ? 'border-black bg-black text-white' : 'border-black/30 bg-white text-black hover:border-black'}`}
              >
                {size}
              </button>
            );
          })}
        </div>
      )}

      {item(
        'price',
        'Price',
        <PriceFilter minPrice={filters.minPrice} maxPrice={filters.maxPrice} onChange={onChange} />
      )}
    </div>
  );
}
