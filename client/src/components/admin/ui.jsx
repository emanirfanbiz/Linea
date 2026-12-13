// Small plain pieces shared by the admin pages. No animation.
export const inputCls =
  'block w-full border border-black/25 bg-white px-3 py-2 text-base text-black outline-none focus:border-black sm:text-[14px]';

export const btnCls =
  'inline-flex items-center justify-center border border-black bg-black px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-white hover:bg-signal hover:border-signal disabled:cursor-not-allowed disabled:opacity-50';
export const btnOutlineCls =
  'inline-flex items-center justify-center border border-black bg-white px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-black hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:opacity-50';

export function Field({ label, hint, error, className = '', children }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-[12px] font-semibold uppercase tracking-[0.08em] text-neutral-600">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="mt-1 block text-[12px] text-signal">
          {error}
        </span>
      ) : hint ? (
        <span className="mt-1 block text-[12px] text-neutral-500">{hint}</span>
      ) : null}
    </label>
  );
}

const PILL = {
  PENDING: 'bg-amber-100 text-amber-900',
  PAID: 'bg-emerald-100 text-emerald-900',
  SHIPPED: 'bg-sky-100 text-sky-900',
  DELIVERED: 'bg-black text-white',
  EXPIRED: 'bg-neutral-200 text-neutral-700',
  CANCELLED: 'bg-neutral-200 text-neutral-700',
  REFUNDED: 'bg-red-100 text-red-900',
};

export function StatusPill({ status }) {
  return (
    <span className={`inline-block px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${PILL[status] ?? 'bg-neutral-200'}`}>
      {status}
    </span>
  );
}

export function Pager({ page, pages, onPage }) {
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-[13px]">
      <button type="button" className={btnOutlineCls} disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </button>
      <span>
        Page {page} of {pages}
      </span>
      <button type="button" className={btnOutlineCls} disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </button>
    </div>
  );
}

export const formatDate = (value) => (value ? new Date(value).toLocaleString() : '-');
