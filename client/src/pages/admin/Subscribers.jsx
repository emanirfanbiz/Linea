import { useSearchParams } from 'react-router-dom';
import { useAdminLoad } from '../../lib/adminApi.js';
import { Pager, formatDate } from '../../components/admin/ui.jsx';

// Newsletter list.
export default function Subscribers() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const { data, error, loading, reload } = useAdminLoad(`/inbox/subscribers?page=${page}`);

  const goTo = (n) => {
    const merged = new URLSearchParams(params);
    if (n === 1) merged.delete('page');
    else merged.set('page', String(n));
    setParams(merged, { replace: true });
  };

  return (
    <div>
      <h1 className="mb-5 text-[24px] font-semibold">Subscribers{data ? ` (${data.total})` : ''}</h1>

      {loading && <p className="text-neutral-600">Loading...</p>}
      {error && <p role="alert">{error} <button type="button" onClick={reload} className="underline">Try again</button></p>}

      {data && (
        <>
          <div className="overflow-x-auto bg-white">
            <table className="w-full min-w-[420px] text-left text-[14px]">
              <thead className="border-b border-black/15 text-[12px] uppercase tracking-[0.08em] text-neutral-600">
                <tr>
                  <th className="p-3">Email</th>
                  <th className="p-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10">
                {data.items.length === 0 && <tr><td colSpan={2} className="p-6 text-center text-neutral-600">No subscribers yet.</td></tr>}
                {data.items.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3">{s.email}</td>
                    <td className="p-3 text-[13px]">{formatDate(s.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={data.page} pages={data.pages} onPage={goTo} />
        </>
      )}
    </div>
  );
}