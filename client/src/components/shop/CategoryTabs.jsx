import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { CATEGORIES, toSearchParams } from '../../lib/catalog.js';
import { EASE } from '../../lib/motion.js';

// ALL JEWELRY / RINGS / ... tabs. Picking a tab keeps the other filters and
// replaces the category. The active underline slides between tabs (M6).
export default function CategoryTabs({ filters }) {
  const activeSlug = filters.category.length === 1 ? filters.category[0] : null;

  const tabs = [{ slug: null, name: 'All jewelry' }, ...CATEGORIES];

  return (
    <nav aria-label="Categories" className="border-b border-black/15">
      <ul className="-mb-px flex gap-7 overflow-x-auto">
        {tabs.map((tab) => {
          const next = { ...filters, category: tab.slug ? [tab.slug] : [] };
          const qs = toSearchParams(next).toString();
          const active = tab.slug === activeSlug;
          return (
            <li key={tab.slug ?? 'all'} className="relative shrink-0">
              <Link
                to={qs ? `/shop?${qs}` : '/shop'}
                aria-current={active ? 'page' : undefined}
                className={`block py-3 text-[12px] font-semibold uppercase tracking-[0.14em] ${active ? 'text-black' : 'text-neutral-600 hover:text-black'}`}
              >
                {tab.name}
              </Link>
              {active && (
                <motion.span
                  layoutId="shop-tab-underline"
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-black"
                  transition={{ duration: 0.3, ease: EASE }}
                />
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
