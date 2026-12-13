import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Wordmark from '../components/layout/Wordmark.jsx';
import Input, { Select } from '../components/ui/Input.jsx';
import Button from '../components/ui/Button.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import OrderSummary from '../components/checkout/OrderSummary.jsx';
import { useCart } from '../context/cartContext.js';
import { EMPTY_FORM, US_STATES, money, shippingFor, validateForm } from '../lib/checkout.js';

const heading = 'mb-4 text-[22px] font-bold uppercase tracking-[0.01em]';

export default function Checkout() {
  const { view, status, subtotalCents, thresholdCents, refresh } = useCart();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Checkout | LINEA';
  }, []);

  const lines = useMemo(
    () =>
      view
        .filter((e) => e.line)
        .map((e) => ({
          key: e.key,
          name: e.line.name,
          image: e.line.image,
          materialLabel: e.line.materialLabel,
          sizeLabel: e.line.sizeLabel,
          quantity: e.quantity,
          priceCents: e.line.priceCents,
        })),
    [view]
  );

  const shippingCents = shippingFor(subtotalCents, thresholdCents);
  const totalCents = subtotalCents + shippingCents;
  const empty = view.length === 0;
  const incomplete = !empty && lines.length !== view.length;
  const failed = incomplete && status === 'error';
  const loading = incomplete && !failed;

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));
  const field = (name, label, extra = {}) => (
    <Input id={`co-${name}`} name={name} label={label} value={form[name]} onChange={set(name)} error={errors[name]} {...extra} />
  );

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateForm(form);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`co-${first}`)?.focus();
      return;
    }

    setSubmitting(true);
    setServerError('');
    try {
      const customer = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          items: view.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })),
          customer,
        }),
      });

      if (res.status === 201) {
        const { token } = await res.json();
        navigate(`/checkout/pay/${token}`);
        return;
      }
      if (res.status === 409) {
        refresh();
        setServerError('Something in your bag just changed or sold out. Please review your bag and try again.');
      } else if (res.status === 429) {
        setServerError('Too many attempts. Please wait a few minutes and try again.');
      } else if (res.status === 400) {
        const body = await res.json().catch(() => ({}));
        const next = {};
        for (const name of Array.isArray(body.fields) ? body.fields : []) {
          if (name in EMPTY_FORM) next[name] = 'Please check this field.';
        }
        setErrors(next);
        setServerError('Please check the highlighted fields.');
      } else {
        setServerError('Something went wrong. Please try again.');
      }
    } catch {
      setServerError('We could not reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-black">
      <header className="border-b border-black/10">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 lg:px-10">
          <Wordmark />
          <p className="hidden text-[13px] sm:block">
            <span className="font-semibold">Information</span> <span className="text-neutral-500">/ Payment</span>
          </p>
          <p className="text-[13px] text-neutral-600">Secure checkout</p>
        </div>
      </header>

      {empty ? (
        <div className="mx-auto max-w-md px-5 py-24 text-center">
          <p className="t-sub">Your bag is empty.</p>
          <Button as={Link} to="/shop" variant="outline" className="mt-6">
            Browse the shop
          </Button>
        </div>
      ) : (
        <div className="lg:grid lg:grid-cols-[1fr_minmax(380px,34rem)]">
          <form onSubmit={handleSubmit} noValidate className="mx-auto w-full max-w-[560px] px-5 py-10 lg:justify-self-end lg:px-10">
            <h2 className={heading}>Contact</h2>
            {field('email', 'Email', { type: 'email', autoComplete: 'email', maxLength: 120 })}

            <h2 className={`${heading} mt-10`}>Delivery</h2>
            <div className="space-y-3">
              <Select id="co-country" label="Country / Region" value="US" disabled>
                <option value="US">United States</option>
              </Select>
              <div className="grid gap-3 sm:grid-cols-2">
                {field('firstName', 'First name', { autoComplete: 'given-name', maxLength: 50 })}
                {field('lastName', 'Last name', { autoComplete: 'family-name', maxLength: 50 })}
              </div>
              {field('address1', 'Address', { autoComplete: 'address-line1', maxLength: 100 })}
              {field('address2', 'Apartment, suite, etc. (optional)', { autoComplete: 'address-line2', maxLength: 100 })}
              <div className="grid gap-3 sm:grid-cols-2">
                {field('city', 'City', { autoComplete: 'address-level2', maxLength: 60 })}
                <Select id="co-state" name="state" label="State" value={form.state} onChange={set('state')} error={errors.state} autoComplete="address-level1">
                  <option value="">Choose</option>
                  {US_STATES.map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {field('postalCode', 'ZIP code', { autoComplete: 'postal-code', inputMode: 'numeric', maxLength: 10 })}
                {field('phone', 'Phone (optional)', { type: 'tel', autoComplete: 'tel', maxLength: 20 })}
              </div>
            </div>

            {serverError && (
              <p role="alert" className="mt-5 bg-ash p-3 text-[14px] text-signal">
                {serverError}
              </p>
            )}

            <Button type="submit" size="lg" className="mt-8 w-full" disabled={submitting || loading || failed}>
              {submitting ? 'Please wait' : `Continue to payment · ${money(totalCents)}`}
            </Button>
            <p className="mt-4 text-center text-[13px]">
              <Link to="/shop" className="underline underline-offset-4">
                Return to shop
              </Link>
            </p>
          </form>

          <aside className="bg-ash px-5 py-10 lg:border-l lg:border-black/10 lg:px-10">
            <div className="max-w-[440px]">
              {failed && (
                <div role="alert" className="text-[14px]">
                  <p>We could not load your bag prices.</p>
                  <button type="button" onClick={refresh} className="mt-2 underline underline-offset-4">
                    Try again
                  </button>
                </div>
              )}
              {loading && <Skeleton className="h-40 w-full" />}
              {!loading && !failed && (
                <OrderSummary lines={lines} subtotalCents={subtotalCents} shippingCents={shippingCents} totalCents={totalCents}>
                  {shippingCents > 0 && (
                    <p className="mt-6 bg-white p-4 text-[13px]">
                      Shipping is free at {money(thresholdCents)}. Add {money(thresholdCents - subtotalCents)} more and this
                      order ships free.
                    </p>
                  )}
                </OrderSummary>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
