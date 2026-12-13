import { useEffect, useState } from 'react';
import { TOPICS } from '../../lib/forms.js';

// Admin list of contact messages. Drop it into any admin page:  <InboxMessages />
// Message text is rendered as plain text (React escapes it), never as HTML.
const topicLabel = (value) => TOPICS.find((t) => t.value === value)?.label ?? value;
const when = (iso) => new Date(iso).toLocaleString();

export default function InboxMessages() {
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [state, setState] = useState({ status: 'loading', data: null });

  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ ...s, status: 'loading' }));
    const qs = new URLSearchParams({ page: String(page) });
    if (filter !== 'all') qs.set('status', filter);
    fetch(`/api/admin/inbox/messages?${qs}`, { credentials: 'same-origin', signal: controller.signal })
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
  }, [filter, page, reload]);

  async function toggle(message) {
    const next = message.status === 'new' ? 'read' : 'new';
    await fetch(`/api/admin/inbox/messages/${message.id}`, {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: next }),
    });
    setReload((n) => n + 1);
  }

  const { status, data } = state;

  return (
    <section aria-labelledby="inbox-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="inbox-title" className="text-xl font-semibold">
          Messages {data ? `(${data.unread} unread)` : ''}
        </h2>
        <select
          aria-label="Filter messages"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
          }}
          className="border border-black/30 bg-white px-3 py-2 text-sm"
        >
          <option value="all">All</option>
          <option value="new">Unread</option>
          <option value="read">Read</option>
        </select>
      </div>

      {status === 'loading' && <p className="mt-6 text-sm text-neutral-600">Loading</p>}
      {status === 'auth' && <p role="alert" className="mt-6 text-sm text-signal">Your session ended. Please sign in again.</p>}
      {status === 'error' && <p role="alert" className="mt-6 text-sm text-signal">Could not load messages.</p>}
      {status === 'ready' && data.items.length === 0 && <p className="mt-6 text-sm text-neutral-600">No messages here.</p>}

      {status === 'ready' && data.items.length > 0 && (
        <ul className="mt-6 space-y-4">
          {data.items.map((m) => (
            <li key={m.id} className={`border p-4 ${m.status === 'new' ? 'border-black' : 'border-black/15'}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <p>
                  <strong>{m.name}</strong> ·{' '}
                  <a href={`mailto:${m.email}`} className="underline underline-offset-4">
                    {m.email}
                  </a>
                </p>
                <p className="text-neutral-600">
                  {topicLabel(m.topic)} · {when(m.createdAt)}
                </p>
              </div>
              <p className="mt-3 whitespace-pre-wrap break-words text-[15px]">{m.message}</p>
              <button type="button" onClick={() => toggle(m)} className="mt-3 text-sm underline underline-offset-4">
                Mark as {m.status === 'new' ? 'read' : 'unread'}
              </button>
            </li>
          ))}
        </ul>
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
