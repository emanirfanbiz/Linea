import { Link } from 'react-router-dom';
import { useAdminLoad } from '../../lib/adminApi.js';
import { money } from '../../lib/checkout.js';
import { StatusPill } from '../../components/admin/ui.jsx';

function Card({ label, value, sub }) {
  return (
    <div className="bg-white p-5">
      <p className="text-[12px] uppercase tracking-[0.1em] text-neutral-600">{label}</p>
      <p className="mt-2 text-[28px] font-semibold leading-none">{value}</p>
      {sub && <p className="mt-2 text-[12px] text-neutral-500">{sub}</p>}
    </div>
  );
}

export default function Dashboard() {
  const { data, error, loading, reload } = useAdminLoad('/stats');
  if (loading) return <p className="text-neutral-600">Loading...</p>;
  if (error || !data) {
    return (
      <p role="alert">
        {error || 'Could not load.'}{' '}
        <button type="button" onClick={reload} className="underline">Try again</button>
      </p>
    );
  }

  const open = (data.ordersByStatus.PAID ?? 0) + (data.ordersByStatus.PENDING ?? 0);
  const maxRevenue = Math.max(1, ...data.lastSevenDays.map((d) => d.revenueCents));

  return (
    <div className="space-y-8">
      <h1 className="text-[24px] font-semibold">Dashboard</h1>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card label="Revenue" value={money(data.revenueCents)} sub={`${data.paidOrders} paid orders (demo)`} />
        <Card label="To ship" value={data.ordersByStatus.PAID ?? 0} sub="paid, not shipped yet" />
        <Card label="Active products" value={data.products.active} sub={`${data.products.archived} archived`} />
        <Card label="Open orders" value={open} sub="paid or pending" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="bg-white p-5">
          <h2 className="mb-3 text-[14px] font-semibold uppercase tracking-[0.08em]">Last 7 days</h2>
          {data.lastSevenDays.length === 0 ? (
            <p className="text-[14px] text-neutral-600">No paid orders in the last 7 days.</p>
          ) : (
            <ul className="space-y-2">
              {data.lastSevenDays.map((d) => (
                <li key={d.day} className="grid grid-cols-[90px_1fr_auto] items-center gap-3 text-[13px]">
                  <span>{d.day}</span>
                  <span className="h-2 bg-ash" aria-hidden="true">
                    <span className="block h-2 bg-burgundy" style={{ width: `${Math.round((d.revenueCents / maxRevenue) * 100)}%` }} />
                  </span>
                  <span>{d.orders} / {money(d.revenueCents)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-white p-5">
          <h2 className="mb-3 text-[14px] font-semibold uppercase tracking-[0.08em]">Orders by status</h2>
          <ul className="space-y-2 text-[13px]">
            {Object.entries(data.ordersByStatus).length === 0 && <li className="text-neutral-600">No orders yet.</li>}
            {Object.entries(data.ordersByStatus).map(([status, count]) => (
              <li key={status} className="flex items-center justify-between">
                <StatusPill status={status} />
                <Link to={`/admin/orders?status=${status}`} className="underline underline-offset-4">{count}</Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="bg-white p-5">
        <h2 className="mb-3 text-[14px] font-semibold uppercase tracking-[0.08em]">Low stock (3 or fewer)</h2>
        {data.lowStock.length === 0 ? (
          <p className="text-[14px] text-neutral-600">Nothing is running low.</p>
        ) : (
          <ul className="divide-y divide-black/10 text-[14px]">
            {data.lowStock.map((row, i) => (
              <li key={`${row.id}-${i}`} className="flex items-center justify-between py-2">
                <Link to={`/admin/products/${row.id}`} className="underline underline-offset-4">{row.name}</Link>
                <span>{row.size}: <strong className={row.stock === 0 ? 'text-signal' : ''}>{row.stock}</strong></span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
