import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAdminLoad } from '../../lib/adminApi.js';
import { Pager, formatDate, inputCls } from '../../components/admin/ui.jsx';
import { TOPICS } from '../../lib/forms.js';

const FILTERS = ['new', 'read'];
const topicLabel = (value) => TOPICS.find((t) => t.value === value)?.label ?? value;

// Contact-form messages. The text is shown as plain text (React escapes it).
export default function Messages() {
  const [params, setParams] = useSearchParams();
  const status = FILTERS.includes(params.get('status')) ? params.get('status') : 'all';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [actionError, setActionError] = useState('');

  const query = new URLSearchParams({ page: String(page) });
  if (status !== 'all') query.set('status', status);
  const { data, error, loading, reload } = useAdminLoad(`/inbox/messages?${query}`);

  const update = (next) => {
    const merged = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) {
      if (v === 'all' || (k === 'page' && v === 1)) merged.delete(k);
      else merged.set(k, String(v));
    }
    setParams(merged, { replace: true });
  };

  async function toggle(message) {
    setActionError('');
    try {
      const res = await fetch(`/api/admin/inbox/messages/${message.id}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: message.status === 'new' ? 'read' : 'new' }),
      });
      if (!res.ok) throw new Error('failed');
      reload();
    } catch {
      setActionError('Could not update that message.');
    }
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[24px] font-semibold">
          Messages{data ? ` (${data.unread} unread)` : ''}
        </h1>
        <select className={`${inputCls} max-w-[11rem]`} value={status} onChange={(e) => update({ status: e.target.value, page: 1 })} aria-label="Filter messages">
          <option value="all">All messages</option>
          <option value="new">Unread</option>
          <option value="read">Read</option>
        </select>
      </div>

      {loading && <p className="text-neutral-600">Loading...</p>}
      {error && <p role="alert">{error} <button type="button" onClick={reload} className="underline">Try again</button></p>}
      {actionError && <p role="alert" className="mb-3 text-signal">{actionError}</p>}

      {data && (
        <>
          {data.items.length === 0 && <p className="bg-white p-6 text-center text-neutral-600">No messages here.</p>}
          <ul className="space-y-3">
            {data.items.map((m) => (
              <li key={m.id} className={`bg-white p-4 ${m.status === 'new' ? 'border-l-4 border-black' : 'border-l-4 border-transparent'}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-[14px]">
                  <p>
                    <strong>{m.name}</strong> ·{' '}
                    <a href={`mailto:${m.email}`} className="underline underline-offset-4">{m.email}</a>
                  </p>
                  <p className="text-[13px] text-neutral-600">{topicLabel(m.topic)} · {formatDate(m.createdAt)}</p>
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-[15px]">{m.message}</p>
                <button type="button" onClick={() => toggle(m)} className="mt-3 text-[13px] underline underline-offset-4">
                  Mark as {m.status === 'new' ? 'read' : 'unread'}
                </button>
              </li>
            ))}
          </ul>
          <Pager page={data.page} pages={data.pages} onPage={(n) => update({ page: n })} />
        </>
      )}
    </div>
  );
}