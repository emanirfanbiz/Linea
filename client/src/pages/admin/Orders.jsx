import { Link, useSearchParams } from 'react-router-dom';
import { useAdminLoad } from '../../lib/adminApi.js';
import { money } from '../../lib/checkout.js';
import { Pager, StatusPill, formatDate, inputCls } from '../../components/admin/ui.jsx';

const STATUSES = ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'EXPIRED', 'CANCELLED', 'REFUNDED'];

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const status = STATUSES.includes(params.get('status')) ? params.get('status') : 'all';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const query = new URLSearchParams({ status, page: String(page), limit: '20' });
  const { data, error, loading, reload } = useAdminLoad(`/orders?${query}`);

  const update = (next) => {
    const merged = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) {
      if (v === 'all' || (k === 'page' && v === 1)) merged.delete(k);
      else merged.set(k, String(v));
    }
    setParams(merged, { replace: true });
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[24px] font-semibold">Orders</h1>
        <select className={`${inputCls} max-w-[11rem]`} value={status} onChange={(e) => update({ status: e.target.value, page: 1 })} aria-label="Filter by status">
          <option value="all">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {loading && <p className="text-neutral-600">Loading...</p>}
      {error && <p role="alert">{error} <button type="button" onClick={reload} className="underline">Try again</button></p>}

      {data && (
        <>
          <div className="overflow-x-auto bg-white">
            <table className="w-full min-w-[640px] text-left text-[14px]">
              <thead className="border-b border-black/15 text-[12px] uppercase tracking-[0.08em] text-neutral-600">
                <tr>
                  <th className="p-3">Order</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Total</th>
                  <th className="p-3">Placed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10">
                {data.items.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-neutral-600">No orders found.</td></tr>}
                {data.items.map((o) => (
                  <tr key={o.id}>
                    <td className="p-3"><Link to={`/admin/orders/${o.id}`} className="font-medium underline underline-offset-4">#{o.number}</Link></td>
                    <td className="p-3">{o.name}<p className="text-[12px] text-neutral-500">{o.email}</p></td>
                    <td className="p-3"><StatusPill status={o.status} /></td>
                    <td className="p-3">{money(o.totalCents)}</td>
                    <td className="p-3 text-[13px]">{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={data.page} pages={data.pages} onPage={(n) => update({ page: n })} />
        </>
      )}
    </div>
  );
}
