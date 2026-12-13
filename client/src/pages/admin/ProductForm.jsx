import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, api, useAdminLoad } from '../../lib/adminApi.js';
import { Field, btnCls, btnOutlineCls, inputCls } from '../../components/admin/ui.jsx';

const slugify = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

const toCents = (text) => (/^\d{1,5}(\.\d{1,2})?$/.test(text.trim()) ? Math.round(Number(text) * 100) : null);
const toDollars = (cents) => (cents === null || cents === undefined ? '' : (cents / 100).toFixed(2));

export default function ProductForm() {
  const { id } = useParams();
  const creating = !id;
  const navigate = useNavigate();
  const meta = useAdminLoad('/meta');
  const existing = useAdminLoad(creating ? null : `/products/${id}`);

  const [form, setForm] = useState(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  // Fill the form once the option lists (and the product, when editing) are loaded.
  useEffect(() => {
    if (!meta.data || form) return;
    if (creating) {
      setForm({
        name: '', slug: '', category: meta.data.categories[0], description: '',
        material: meta.data.materials[0]?.slug ?? '', stone: 'none', color: meta.data.colors[0],
        price: '', compareAt: '', badge: '', featured: false, rank: '100', photoSet: '',
        sizes: [{ id: null, label: 'One size', stock: '5' }],
      });
    } else if (existing.data) {
      const p = existing.data;
      setSlugTouched(true);
      setForm({
        name: p.name, slug: p.slug, category: p.category, description: p.description ?? '',
        material: p.material, stone: p.stone, color: p.color,
        price: toDollars(p.priceCents), compareAt: toDollars(p.compareAtCents), badge: p.badge ?? '',
        featured: p.featured, rank: String(p.rank), photoSet: p.photoSet ?? '',
        sizes: p.sizes.map((s) => ({ id: s.id, label: s.label, stock: String(s.stock) })),
      });
    }
  }, [meta.data, existing.data, creating, form]);

  const set = (name) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setSaved(false);
    setForm((f) => {
      const next = { ...f, [name]: value };
      if (name === 'name' && creating && !slugTouched) next.slug = slugify(value);
      return next;
    });
  };
  const setSize = (index, key, value) => {
    setSaved(false);
    setForm((f) => ({ ...f, sizes: f.sizes.map((s, i) => (i === index ? { ...s, [key]: value } : s)) }));
  };

  const sets = meta.data?.photoSets ?? [];
  const currentSet = useMemo(() => sets.find((s) => s.set === form?.photoSet), [sets, form?.photoSet]);
  const previewImage = currentSet?.thumb ?? existing.data?.images?.[0] ?? '';

  async function submit(e) {
    e.preventDefault();
    const found = {};
    const price = toCents(form.price);
    const compareAt = form.compareAt.trim() === '' ? null : toCents(form.compareAt);
    const rank = /^\d{1,4}$/.test(form.rank) ? Number(form.rank) : null;
    if (form.name.trim().length < 2) found.name = 'Enter a name.';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) found.slug = 'Use lowercase letters, numbers and hyphens.';
    if (price === null || price < 100) found.priceCents = 'Enter a price of at least $1.00, for example 96 or 96.50.';
    if (form.compareAt.trim() !== '' && (compareAt === null || (price !== null && compareAt <= price))) found.compareAtCents = 'Must be higher than the price, or empty.';
    if (rank === null) found.rank = 'Enter a whole number from 0 to 9999.';
    if (creating && !form.photoSet) found.photoSet = 'Choose a photo set.';
    const sizes = form.sizes.map((s) => ({ id: s.id, label: s.label.trim(), stock: /^\d{1,4}$/.test(s.stock) ? Number(s.stock) : null }));
    if (sizes.length === 0 || sizes.some((s) => !/^[A-Za-z0-9 ./-]{1,12}$/.test(s.label) || s.stock === null) || new Set(sizes.map((s) => s.label.toLowerCase())).size !== sizes.length) {
      found.sizes = 'Each size needs a unique label (up to 12 characters) and a stock number.';
    }
    setErrors(found);
    if (Object.keys(found).length) return setMessage('Please fix the highlighted fields.');

    setBusy(true);
    setMessage('');
    try {
      const body = {
        name: form.name.trim(), slug: form.slug, category: form.category, description: form.description,
        material: form.material, stone: form.stone.trim() || 'none', color: form.color,
        priceCents: price, compareAtCents: compareAt, badge: form.badge || null, featured: form.featured,
        rank, photoSet: form.photoSet || null, sizes,
      };
      if (creating) {
        const created = await api('/products', { method: 'POST', body });
        navigate(`/admin/products/${created.id}`, { replace: true });
      } else {
        const updated = await api(`/products/${id}`, { method: 'PUT', body });
        setForm((f) => ({ ...f, sizes: updated.sizes.map((s) => ({ id: s.id, label: s.label, stock: String(s.stock) })) }));
        setSaved(true);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return navigate('/admin/login', { replace: true });
      if (err instanceof ApiError && (err.status === 400 || err.status === 409)) {
        const next = {};
        for (const name of err.body?.fields ?? []) next[name] = err.status === 409 ? 'That slug is already used by another product.' : 'Please check this field.';
        setErrors(next);
        setMessage(err.status === 409 ? 'That slug is already in use.' : 'The server rejected some fields.');
      } else setMessage('Could not save. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (meta.error || existing.error) return <p role="alert">{meta.error || existing.error}</p>;
  if (!form) return <p className="text-neutral-600">Loading...</p>;

  const m = meta.data;
  return (
    <form onSubmit={submit} noValidate className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[24px] font-semibold">{creating ? 'New product' : 'Edit product'}</h1>
        <Link to="/admin/products" className="text-[13px] underline underline-offset-4">Back to products</Link>
      </div>
      {!creating && existing.data?.archived && (
        <p className="bg-white p-3 text-[13px]">This product is archived, so it is hidden from the shop. Restore it from the products list.</p>
      )}

      <section className="grid gap-4 bg-white p-5 sm:grid-cols-2">
        <Field label="Name" error={errors.name} className="sm:col-span-2">
          <input className={inputCls} value={form.name} onChange={set('name')} maxLength={120} />
        </Field>
        <Field label="Slug (web address)" error={errors.slug} hint="Lowercase, hyphens only.">
          <input className={inputCls} value={form.slug} onChange={(e) => { setSlugTouched(true); set('slug')(e); }} maxLength={80} />
        </Field>
        <Field label="Category">
          <select className={inputCls} value={form.category} onChange={set('category')}>
            {m.categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Material">
          <select className={inputCls} value={form.material} onChange={set('material')}>
            {m.materials.map((x) => <option key={x.slug} value={x.slug}>{x.label}</option>)}
          </select>
        </Field>
        <Field label="Metal colour">
          <select className={inputCls} value={form.color} onChange={set('color')}>
            {m.colors.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Stone">
          <input className={inputCls} value={form.stone} onChange={set('stone')} maxLength={30} />
        </Field>
        <Field label="Badge">
          <select className={inputCls} value={form.badge} onChange={set('badge')}>
            <option value="">None</option>
            {m.badges.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </Field>
        <Field label="Description" className="sm:col-span-2" error={errors.description}>
          <textarea className={`${inputCls} min-h-28`} value={form.description} onChange={set('description')} maxLength={2000} />
        </Field>
      </section>

      <section className="grid gap-4 bg-white p-5 sm:grid-cols-4">
        <Field label="Price (USD)" error={errors.priceCents}>
          <input className={inputCls} inputMode="decimal" placeholder="96.00" value={form.price} onChange={set('price')} />
        </Field>
        <Field label="Compare-at (USD)" error={errors.compareAtCents} hint="Old price, for a sale. Optional.">
          <input className={inputCls} inputMode="decimal" value={form.compareAt} onChange={set('compareAt')} />
        </Field>
        <Field label="Sort rank" error={errors.rank} hint="Lower shows first.">
          <input className={inputCls} inputMode="numeric" value={form.rank} onChange={set('rank')} />
        </Field>
        <label className="flex items-end gap-2 pb-2 text-[14px]">
          <input type="checkbox" checked={form.featured} onChange={set('featured')} className="h-4 w-4" />
          Featured
        </label>
      </section>

      <section className="bg-white p-5">
        <h2 className="mb-3 text-[14px] font-semibold uppercase tracking-[0.08em]">Photos</h2>
        <div className="flex flex-wrap items-start gap-4">
          <div className="h-32 w-24 shrink-0 bg-ash">
            {previewImage && <img src={previewImage} alt="" className="h-full w-full object-cover" />}
          </div>
          <Field label="Photo set" error={errors.photoSet} hint={creating ? 'Pick from the photos already in the project.' : 'Leave as is to keep the current photos.'} className="min-w-[16rem] flex-1">
            <select className={inputCls} value={form.photoSet} onChange={set('photoSet')}>
              <option value="">{creating ? 'Choose...' : 'Keep current photos'}</option>
              {m.categories.map((cat) => (
                <optgroup key={cat} label={cat}>
                  {sets.filter((s) => s.category === cat).map((s) => <option key={s.set} value={s.set}>{s.name}</option>)}
                </optgroup>
              ))}
            </select>
          </Field>
        </div>
      </section>

      <section className="bg-white p-5">
        <h2 className="mb-1 text-[14px] font-semibold uppercase tracking-[0.08em]">Sizes and stock</h2>
        <p className="mb-3 text-[12px] text-neutral-500">Existing sizes keep their identity, so bags that already contain them stay valid. Stock here is an exact number: it replaces the current count.</p>
        <div className="space-y-2">
          {form.sizes.map((s, i) => (
            <div key={s.id ?? `new-${i}`} className="grid grid-cols-[1fr_6rem_auto] items-center gap-2">
              <input className={inputCls} aria-label={`Size ${i + 1} label`} value={s.label} maxLength={12} onChange={(e) => setSize(i, 'label', e.target.value)} />
              <input className={inputCls} aria-label={`Size ${i + 1} stock`} inputMode="numeric" value={s.stock} onChange={(e) => setSize(i, 'stock', e.target.value)} />
              <button type="button" className="px-2 text-[13px] underline underline-offset-4 disabled:opacity-40" disabled={form.sizes.length === 1}
                onClick={() => setForm((f) => ({ ...f, sizes: f.sizes.filter((_, j) => j !== i) }))}>
                Remove
              </button>
            </div>
          ))}
        </div>
        {errors.sizes && <p role="alert" className="mt-2 text-[12px] text-signal">{errors.sizes}</p>}
        <button type="button" className={`${btnOutlineCls} mt-3`} disabled={form.sizes.length >= 10}
          onClick={() => setForm((f) => ({ ...f, sizes: [...f.sizes, { id: null, label: '', stock: '0' }] }))}>
          Add size
        </button>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className={btnCls} disabled={busy}>{busy ? 'Saving' : creating ? 'Create product' : 'Save changes'}</button>
        {saved && <span role="status" className="text-[13px] text-emerald-800">Saved.</span>}
        {message && <span role="alert" className="text-[13px] text-signal">{message}</span>}
      </div>
    </form>
  );
}
