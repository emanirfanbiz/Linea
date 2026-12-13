import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, api, useAdminLoad } from '../../lib/adminApi.js';
import { money, sizeText } from '../../lib/checkout.js';
import { StatusPill, btnCls, btnOutlineCls, formatDate } from '../../components/admin/ui.jsx';

const LABEL = { SHIPPED: 'Mark as shipped', DELIVERED: 'Mark as delivered', REFUNDED: 'Refund (demo)', CANCELLED: 'Cancel and release stock' };
const CONFIRM = {
  REFUNDED: 'Mark this order as refunded? No stock is added back automatically.',
  CANCELLED: 'Cancel this order and release its held stock?',
};

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useAdminLoad(`/orders/${id}`);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function change(status) {
    if (CONFIRM[status] && !window.confirm(CONFIRM[status])) return;
    setBusy(true);
    setMessage('');
    try {
      await api(`/orders/${id}/status`, { method: 'POST', body: { status } });
      reload();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return navigate('/admin/login', { replace: true });
      setMessage(err instanceof ApiError && err.status === 409 ? 'That change is no longer possible. The order was updated elsewhere.' : 'Could not change the status. Please try again.');
      reload();
    } finally {
      setBusy(false);
    }
  }

  if (loading && !data) return <p className="text-neutral-600">Loading...</p>;
  if (error || !data) return <p role="alert">{error || 'Not found.'} <Link to="/admin/orders" className="underline">Back to orders</Link></p>;

  const a = data.address;
  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-3 text-[24px] font-semibold">Order #{data.number} <StatusPill status={data.status} /></h1>
        <Link to="/admin/orders" className="text-[13px] underline underline-offset-4">Back to orders</Link>
      </div>

      <section className="bg-white p-5">
        <h2 className="mb-3 text-[14px] font-semibold uppercase tracking-[0.08em]">Status</h2>
        <dl className="grid gap-x-6 gap-y-1 text-[13px] sm:grid-cols-2">
          <div className="flex justify-between"><dt className="text-neutral-600">Placed</dt><dd>{formatDate(data.createdAt)}</dd></div>
          <div className="flex justify-between"><dt className="text-neutral-600">Paid</dt><dd>{formatDate(data.paidAt)}</dd></div>
          <div className="flex justify-between"><dt className="text-neutral-600">Shipped</dt><dd>{formatDate(data.shippedAt)}</dd></div>
          <div className="flex justify-between"><dt className="text-neutral-600">Delivered</dt><dd>{formatDate(data.deliveredAt)}</dd></div>
          {data.status === 'PENDING' && <div className="flex justify-between"><dt className="text-neutral-600">Held until</dt><dd>{formatDate(data.expiresAt)}</dd></div>}
        </dl>
        <div className="mt-4 flex flex-wrap gap-3">
          {data.allowedNext.length === 0 && <p className="text-[13px] text-neutral-600">No further changes are possible for this status.</p>}
          {data.allowedNext.map((s) => (
            <button key={s} type="button" disabled={busy} onClick={() => change(s)} className={s === 'SHIPPED' || s === 'DELIVERED' ? btnCls : btnOutlineCls}>
              {LABEL[s] ?? s}
            </button>
          ))}
        </div>
        {message && <p role="alert" className="mt-3 text-[13px] text-signal">{message}</p>}
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="bg-white p-5 text-[14px]">
          <h2 className="mb-2 text-[14px] font-semibold uppercase tracking-[0.08em]">Customer</h2>
          <p>{data.name}</p>
          <p>{data.email}</p>
          {data.phone && <p>{data.phone}</p>}
        </div>
        <div className="bg-white p-5 text-[14px]">
          <h2 className="mb-2 text-[14px] font-semibold uppercase tracking-[0.08em]">Ship to</h2>
          <p>{a.line1}</p>
          {a.line2 && <p>{a.line2}</p>}
          <p>{a.city}, {a.state} {a.postalCode}</p>
          <p>{a.country}</p>
        </div>
      </section>

      <section className="bg-white">
        <ul className="divide-y divide-black/10">
          {data.lines.map((l, i) => (
            <li key={`${l.slug}-${i}`} className="grid grid-cols-[56px_1fr_auto] items-center gap-4 p-4">
              <div className="aspect-[3/4] bg-ash">{l.image && <img src={l.image} alt="" className="h-full w-full object-cover" />}</div>
              <div className="min-w-0">
                <p className="text-[14px] font-semibold">{l.name}</p>
                <p className="text-[13px] text-neutral-600">{[l.materialLabel, sizeText(l.sizeLabel), `Qty ${l.quantity}`].filter(Boolean).join(' / ')}</p>
              </div>
              <p className="text-[14px] font-semibold">{money(l.priceCents * l.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="space-y-1 border-t border-black/15 bg-ash p-4 text-[14px]">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(data.subtotalCents)}</dd></div>
          <div className="flex justify-between"><dt>Shipping</dt><dd>{money(data.shippingCents)}</dd></div>
          <div className="flex justify-between text-[16px] font-semibold"><dt>Total</dt><dd>{money(data.totalCents)}</dd></div>
        </dl>
      </section>
    </div>
  );
}
