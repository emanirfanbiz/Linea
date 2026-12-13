import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import Layout from '../components/layout/Layout.jsx';
import Button from '../components/ui/Button.jsx';
import { useCart } from '../context/cartContext.js';
import { EASE } from '../lib/motion.js';
import { isToken, money, sizeText } from '../lib/checkout.js';

const POLL_MS = 1500;
const MAX_MS = 10000;

export default function Order() {
  const { token } = useParams();
  const { clear } = useCart();
  const [order, setOrder] = useState(null);
  const [problem, setProblem] = useState(isToken(token) ? '' : 'missing'); // '' | missing | error
  const [timedOut, setTimedOut] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    document.title = 'Order | LINEA';
    if (!isToken(token)) return undefined;
    let alive = true;
    let timer;
    const started = Date.now();
    setTimedOut(false);
    setProblem('');

    async function load() {
      try {
        const res = await fetch(`/api/orders/${token}`, { headers: { Accept: 'application/json' }, cache: 'no-store' });
        if (!alive) return;
        if (res.status === 404) return setProblem('missing');
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!alive) return;
        setOrder(data);
        if (data.status === 'PENDING') {
          if (Date.now() - started < MAX_MS) timer = setTimeout(load, POLL_MS);
          else setTimedOut(true);
        }
      } catch {
        if (alive) setProblem('error');
      }
    }
    load();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [token, attempt]);

  // The order is paid: the bag has done its job.
  const paid = ['PAID', 'SHIPPED', 'DELIVERED'].includes(order?.status);
  useEffect(() => {
    if (paid) clear();
  }, [paid, clear]);

  return (
    <Layout headerVariant="solid">
      <div className="lg:grid lg:min-h-[calc(100vh-var(--header-h))] lg:grid-cols-2">
        <div className="relative hidden bg-ash lg:block">
          <img src="/covers/pearl-initial-necklace-portrait-1600.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-burgundy/80 via-transparent to-transparent" />
          <p className="t-display absolute bottom-10 left-10 text-white">
            Fine lines.
            <br />
            Everyday gold.
          </p>
        </div>

        <div className="mx-auto w-full max-w-[560px] px-5 py-16 lg:flex lg:flex-col lg:justify-center lg:px-12">
          {problem && (
            <div>
              <p className="t-sub">{problem === 'missing' ? 'We could not find this order.' : 'We could not load this order.'}</p>
              {problem === 'error' && (
                <button type="button" onClick={() => setAttempt((n) => n + 1)} className="mt-3 underline underline-offset-4">
                  Try again
                </button>
              )}
            </div>
          )}

          {!problem && !order && <p className="text-neutral-600">Loading your order...</p>}

          {!problem && order && order.status === 'PENDING' && (
            <div role="status">
              <p className="t-heading">{timedOut ? 'Still confirming your payment.' : 'Confirming your payment...'}</p>
              {timedOut && (
                <button type="button" onClick={() => setAttempt((n) => n + 1)} className="mt-4 underline underline-offset-4">
                  Check again
                </button>
              )}
            </div>
          )}

          {!problem && order && (order.status === 'EXPIRED' || order.status === 'CANCELLED') && (
            <div>
              <p className="t-heading">This order was not completed.</p>
              <p className="mt-2 text-neutral-600">The pieces were released. Your bag may still be saved on this device.</p>
              <Button as={Link} to="/shop" variant="outline" className="mt-6">
                Back to the shop
              </Button>
            </div>
          )}

          {!problem && order && paid && (
            <div>
              <div className="grid h-16 w-16 place-items-center rounded-full bg-burgundy">
                <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease: EASE }} />
                </svg>
              </div>
              <p className="t-caption mt-8 text-signal">Order confirmed</p>
              <h1 className="t-display mt-2">
                Thank you.
                <br />
                Your order is in.
              </h1>
              <p className="mt-5 text-neutral-700">
                Order <strong>#{order.number}</strong>. Keep this page's address if you want to come back to it.
              </p>

              <div className="mt-8 border border-black/15">
                <ul className="divide-y divide-black/10">
                  {order.lines.map((l, i) => (
                    <li key={`${l.slug}-${i}`} className="grid grid-cols-[56px_1fr_auto] items-center gap-4 p-4">
                      <div className="aspect-[3/4] bg-ash">
                        {l.image && <img src={l.image} alt="" className="h-full w-full object-cover" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold">{l.name}</p>
                        <p className="text-[13px] text-neutral-600">
                          {[l.materialLabel, sizeText(l.sizeLabel), `Qty ${l.quantity}`].filter(Boolean).join(' / ')}
                        </p>
                      </div>
                      <p className="text-[14px] font-semibold">{money(l.priceCents * l.quantity)}</p>
                    </li>
                  ))}
                </ul>
                <div className="flex items-baseline justify-between bg-ash p-4">
                  <p className="text-[13px]">Shipping {money(order.shippingCents)}</p>
                  <p className="text-[18px] font-semibold">
                    <span className="mr-2 text-[13px] font-normal">Total</span>
                    {money(order.totalCents)}
                  </p>
                </div>
              </div>

              <Button as={Link} to="/shop" className="mt-8">
                Continue shopping
              </Button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
