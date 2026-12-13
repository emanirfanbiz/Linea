import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Wordmark from '../components/layout/Wordmark.jsx';
import Button from '../components/ui/Button.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import OrderSummary from '../components/checkout/OrderSummary.jsx';
import { isToken, money } from '../lib/checkout.js';

const MESSAGES = {
  EXPIRED: 'This order timed out and the pieces were released. Your bag is still saved, so you can start again.',
  CANCELLED: 'This order was cancelled and the pieces were released.',
};

export default function CheckoutPay() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [state, setState] = useState(isToken(token) ? 'loading' : 'missing'); // loading | ready | missing | error
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    document.title = 'Payment | LINEA';
    if (!isToken(token)) return undefined;
    const controller = new AbortController();
    fetch(`/api/orders/${token}`, { headers: { Accept: 'application/json' }, cache: 'no-store', signal: controller.signal })
      .then(async (res) => {
        if (res.status === 404) return setState('missing');
        if (!res.ok) return setState('error');
        const data = await res.json();
        if (['PAID', 'SHIPPED', 'DELIVERED'].includes(data.status)) return navigate(`/order/${token}`, { replace: true });
        setOrder(data);
        setState('ready');
      })
      .catch((err) => err.name !== 'AbortError' && setState('error'));
    return () => controller.abort();
  }, [token, navigate]);

  async function act(path) {
    setBusy(true);
    setMessage('');
    try {
      const res = await fetch(`/api/checkout/${token}/${path}`, { method: 'POST', headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error();
      const { status } = await res.json();
      if (status === 'PAID') return navigate(`/order/${token}`, { replace: true });
      if (path === 'cancel' && status === 'CANCELLED') return navigate('/shop');
      setOrder((o) => (o ? { ...o, status } : o));
      setMessage(MESSAGES[status] || 'Something went wrong. Please try again.');
    } catch {
      setMessage('We could not reach the server. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const pending = order?.status === 'PENDING';
  const until = order ? new Date(order.expiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
  const lines = order ? order.lines.map((l, i) => ({ ...l, key: `${l.slug}-${i}` })) : [];

  return (
    <div className="min-h-screen bg-white text-black"  >
      <header className="border-b border-black/10">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 lg:px-10">
          <Wordmark />
          <p className="hidden text-[13px] sm:block">
            <span className="text-neutral-500">Information /</span> <span className="font-semibold">Payment</span>
          </p>
          <p className="text-[13px] text-neutral-600">Secure checkout</p>
        </div>
      </header>

      {(state === 'missing' || state === 'error') && (
        <div className="mx-auto max-w-md px-5 py-24 text-center">
          <p className="t-sub">{state === 'missing' ? 'We could not find this order.' : 'We could not load this order.'}</p>
          <Button as={Link} to="/shop" variant="outline" className="mt-6">
            Back to the shop
          </Button>
        </div>
      )}

      {state === 'loading' && (
        <div className="mx-auto max-w-[560px] px-5 py-10">
          <Skeleton className="h-40 w-full" />
        </div>
      )}

      {state === 'ready' && order && (
        <div className="lg:grid lg:grid-cols-[1fr_minmax(380px,34rem)]">
          <section className="mx-auto w-full max-w-[560px] px-5 py-10 lg:justify-self-end lg:px-10">
            <h1 className="mb-4 text-[22px] font-bold uppercase">Payment</h1>
            <div className="border border-black/20 p-5">
              <p className="text-[15px] font-semibold">Order #{order.number}</p>
              <p className="mt-2 text-[14px] text-neutral-700">
                Demo payment. No card is needed and no money is taken.
              </p>
              {pending && <p className="mt-2 text-[13px] text-neutral-600">Your pieces are held until {until}.</p>}
            </div>

            {message && (
              <p role="alert" className="mt-5 bg-ash p-3 text-[14px]">
                {message}
              </p>
            )}

            {pending ? (
              <>
                <Button size="lg" className="mt-6 w-full" onClick={() => act('demo-pay')} disabled={busy}>
                  {busy ? 'Please wait' : `Pay ${money(order.totalCents)}`}
                </Button>
                <button
                  type="button"
                  onClick={() => act('cancel')}
                  disabled={busy}
                  className="mx-auto mt-4 block text-[13px] underline underline-offset-4 disabled:opacity-50"
                >
                  Cancel order and release the pieces
                </button>
              </>
            ) : (
              <Button as={Link} to="/shop" variant="outline" className="mt-6">
                Back to the shop
              </Button>
            )}
          </section>

          <aside className="bg-ash px-5 py-10 lg:border-l lg:border-black/10 lg:px-10">
            <div className="max-w-[440px]">
              <OrderSummary lines={lines} subtotalCents={order.subtotalCents} shippingCents={order.shippingCents} totalCents={order.totalCents} />
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
