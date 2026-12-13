import { money, sizeText } from '../../lib/checkout.js';

// Lines: [{ key, name, image, materialLabel, sizeLabel, quantity, priceCents }]
export default function OrderSummary({ lines, subtotalCents, shippingCents, totalCents, children }) {
  return (
    <div>
      <ul className="space-y-4">
        {lines.map((l) => (
          <li key={l.key} className="grid grid-cols-[64px_1fr_auto] items-center gap-4">
            <div className="relative aspect-[3/4] bg-white">
              {l.image && <img src={l.image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />}
              <span className="absolute -left-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center bg-black px-1 text-[11px] font-semibold text-white">
                {l.quantity}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-[14px] font-semibold">{l.name}</p>
              <p className="text-[13px] text-neutral-600">
                {[l.materialLabel, sizeText(l.sizeLabel)].filter(Boolean).join(' / ')}
              </p>
            </div>
            <p className="text-[14px] font-semibold">{money(l.priceCents * l.quantity)}</p>
          </li>
        ))}
      </ul>

      <dl className="mt-6 space-y-2.5 border-t border-black/15 pt-6 text-[14px]">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>{money(subtotalCents)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Shipping</dt>
          <dd>
            {money(shippingCents)} <span className="text-[12px] text-neutral-600">(free over $100)</span>
          </dd>
        </div>
        <div className="flex items-baseline justify-between border-t border-black/15 pt-3 text-[18px] font-semibold">
          <dt>Total</dt>
          <dd>
            <span className="mr-1 text-[12px] font-normal text-neutral-600">USD</span>
            {money(totalCents)}
          </dd>
        </div>
      </dl>
      {children}
    </div>
  );
}
