import { useEffect, useState } from 'react';

// Admin list of newsletter subscribers. Drop it into any admin page:  <InboxSubscribers />
export default function InboxSubscribers() {
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ status: 'loading', data: null });

  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ ...s, status: 'loading' }));
    fetch(`/api/admin/inbox/subscribers?page=${page}`, { credentials: 'same-origin', signal: controller.signal })
      .then((res) => {
        if (res.status === 401) throw Object.assign(new Error('auth'), { code: 'auth' });
        if (!res.ok) throw new Error('failed');
        return res.json();
      })
      .then((data) => setState({ status: 'ready', data }))
      .catch((err) => {
        if (err.name !== 'AbortError') setState({ status: err.code === 'auth' ? 'auth' : 'error', data: null });
      });
    return () => controller.abort();
  }, [page]);

  const { status, data } = state;

  return (
    <section aria-labelledby="subs-title">
      <h2 id="subs-title" className="text-xl font-semibold">
        Subscribers {data ? `(${data.total})` : ''}
      </h2>

      {status === 'loading' && <p className="mt-6 text-sm text-neutral-600">Loading</p>}
      {status === 'auth' && <p role="alert" className="mt-6 text-sm text-signal">Your session ended. Please sign in again.</p>}
      {status === 'error' && <p role="alert" className="mt-6 text-sm text-signal">Could not load subscribers.</p>}
      {status === 'ready' && data.items.length === 0 && <p className="mt-6 text-sm text-neutral-600">No subscribers yet.</p>}

      {status === 'ready' && data.items.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-96 text-left text-sm">
            <thead>
              <tr className="border-b border-black/20">
                <th className="py-2 pr-4 font-semibold">Email</th>
                <th className="py-2 pr-4 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((s) => (
                <tr key={s.id} className="border-b border-black/10">
                  <td className="py-2 pr-4">{s.email}</td>
                  <td className="py-2 pr-4 text-neutral-600">{new Date(s.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {status === 'ready' && data.pages > 1 && (
        <div className="mt-6 flex items-center gap-4 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="underline underline-offset-4 disabled:opacity-40">
            Previous
          </button>
          <span>
            Page {data.page} of {data.pages}
          </span>
          <button type="button" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)} className="underline underline-offset-4 disabled:opacity-40">
            Next
          </button>
        </div>
      )}
    </section>
  );
}
