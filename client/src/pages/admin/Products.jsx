import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, useAdminLoad } from '../../lib/adminApi.js';
import { money } from '../../lib/checkout.js';
import { Pager, btnCls, btnOutlineCls, inputCls } from '../../components/admin/ui.jsx';

export default function Products() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const status = ['archived', 'all'].includes(params.get('status')) ? params.get('status') : 'active';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [draft, setDraft] = useState(q);
  const [message, setMessage] = useState('');

  const query = new URLSearchParams({ status, page: String(page), limit: '20' });
  if (q) query.set('q', q);
  const { data, error, loading, reload } = useAdminLoad(`/products?${query}`);

  const update = (next) => {
    const merged = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) {
      if (v === '' || v === null || (k === 'page' && v === 1) || (k === 'status' && v === 'active')) merged.delete(k);
      else merged.set(k, String(v));
    }
    setParams(merged, { replace: true });
  };

  async function toggle(product) {
    setMessage('');
    try {
      await api(`/products/${product.id}/${product.archived ? 'restore' : 'archive'}`, { method: 'POST' });
      reload();
    } catch {
      setMessage('That did not work. Please try again.');
    }
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[24px] font-semibold">Products</h1>
        <Link to="/admin/products/new" className={btnCls}>New product</Link>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          update({ q: draft.trim(), page: 1 });
        }}
        className="mb-5 flex flex-wrap gap-3"
      >
        <input className={`${inputCls} max-w-xs`} type="search" maxLength={60} placeholder="Search name or slug" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Search products" />
        <select className={`${inputCls} max-w-[10rem]`} value={status} onChange={(e) => update({ status: e.target.value, page: 1 })} aria-label="Filter by status">
          <option value="active">Active</option>
          <option value="archived">Archived</option>
          <option value="all">All</option>
        </select>
        <button type="submit" className={btnOutlineCls}>Search</button>
      </form>

      {message && <p role="alert" className="mb-3 text-[13px] text-signal">{message}</p>}
      {loading && <p className="text-neutral-600">Loading...</p>}
      {error && <p role="alert">{error} <button type="button" onClick={reload} className="underline">Try again</button></p>}

      {data && (
        <>
          <div className="overflow-x-auto bg-white">
            <table className="w-full min-w-[640px] text-left text-[14px]">
              <thead className="border-b border-black/15 text-[12px] uppercase tracking-[0.08em] text-neutral-600">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10">
                {data.items.length === 0 && (
                  <tr><td colSpan={5} className="p-6 text-center text-neutral-600">No products found.</td></tr>
                )}
                {data.items.map((p) => (
                  <tr key={p.id} className={p.archived ? 'opacity-60' : ''}>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-11 shrink-0 bg-ash">
                          {p.thumb && <img src={p.thumb} alt="" loading="lazy" className="h-full w-full object-cover" />}
                        </div>
                        <div>
                          <Link to={`/admin/products/${p.id}`} className="font-medium underline underline-offset-4">{p.name}</Link>
                          <p className="text-[12px] text-neutral-500">
                            {p.slug}{p.featured ? ' / featured' : ''}{p.archived ? ' / archived' : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 capitalize">{p.category}</td>
                    <td className="p-3">{money(p.priceCents)}</td>
                    <td className="p-3">
                      <span className={p.stock === 0 ? 'font-semibold text-signal' : ''}>{p.stock}</span>
                      <span className="text-[12px] text-neutral-500"> in {p.sizeCount} {p.sizeCount === 1 ? 'size' : 'sizes'}</span>
                    </td>
                    <td className="p-3 text-right">
                      <button type="button" onClick={() => toggle(p)} className="text-[13px] underline underline-offset-4">
                        {p.archived ? 'Restore' : 'Archive'}
                      </button>
                    </td>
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
