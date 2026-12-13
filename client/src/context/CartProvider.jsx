import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { CART_KEY, cartReducer, countItems, lineKey, loadItems, saveItems } from '../lib/cart.js';
import BagDrawer from '../components/cart/BagDrawer.jsx';
import { CartContext } from './cartContext.js';

const DEFAULT_THRESHOLD = 10000;
const OPEN_DELAY_MS = 450; // M15: button, then badge, then drawer

// The bag. Only ids and quantities are stored (React state + localStorage).
// Names, prices, photos and stock are fetched from POST /api/cart/validate
// every time the bag changes, so nothing price-related can be tampered with.
export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, null, () => ({ items: loadItems() }));
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ lines: [], subtotalCents: 0, thresholdCents: DEFAULT_THRESHOLD });
  const [status, setStatus] = useState('idle'); // idle | loading | ready | error
  const [notice, setNotice] = useState('');
  const [attempt, setAttempt] = useState(0);
  const openTimer = useRef(null);

  // Save to this browser.
  useEffect(() => {
    saveItems(state.items);
  }, [state.items]);

  // Follow changes made in another tab.
  useEffect(() => {
    function onStorage(event) {
      if (event.key === CART_KEY) dispatch({ type: 'replace', items: loadItems() });
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => () => clearTimeout(openTimer.current), []);

  // Ask the server for the live version of the bag after every change.
  const itemsJson = JSON.stringify(state.items);
  useEffect(() => {
    const items = JSON.parse(itemsJson);
    if (items.length === 0) {
      setData((d) => ({ ...d, lines: [], subtotalCents: 0 }));
      setStatus('ready');
      return undefined;
    }

    const controller = new AbortController();
    setStatus('loading');

    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/cart/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ items }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const body = await res.json();

        const lines = (Array.isArray(body.items) ? body.items : []).filter(
          (l) => l && typeof l.productId === 'string' && typeof l.variantId === 'string' && Number.isFinite(l.priceCents)
        );
        const removed = Array.isArray(body.removed) ? body.removed : [];

        const local = new Map(items.map((l) => [lineKey(l), l.quantity]));
        const quantities = {};
        for (const l of lines) {
          const key = lineKey(l);
          if (local.has(key) && l.quantity < local.get(key)) quantities[key] = l.quantity;
        }
        const removedKeys = removed
          .filter((r) => r && typeof r.productId === 'string' && typeof r.variantId === 'string')
          .map(lineKey);

        if (removedKeys.length > 0 || Object.keys(quantities).length > 0) {
          dispatch({ type: 'applyServer', removedKeys, quantities });
          const parts = [];
          if (removedKeys.length > 0) {
            parts.push(
              removedKeys.length === 1
                ? 'An item in your bag is no longer available and was removed.'
                : `${removedKeys.length} items in your bag are no longer available and were removed.`
            );
          }
          if (Object.keys(quantities).length > 0) parts.push('Some quantities were lowered to what is in stock.');
          setNotice(parts.join(' '));
        }

        setData({
          lines,
          subtotalCents: Number(body.subtotalCents) || 0,
          thresholdCents: Number(body.freeShippingThresholdCents) || DEFAULT_THRESHOLD,
        });
        setStatus('ready');
      } catch (err) {
        if (err.name !== 'AbortError') setStatus('error');
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [itemsJson, attempt]);

  const openBag = useCallback(() => setOpen(true), []);
  const closeBag = useCallback(() => setOpen(false), []);

  // Adds a line and opens the drawer shortly after (button, badge, drawer).
  const add = useCallback(({ productId, variantId, quantity = 1 }) => {
    dispatch({ type: 'add', productId, variantId, quantity });
    clearTimeout(openTimer.current);
    openTimer.current = setTimeout(() => setOpen(true), OPEN_DELAY_MS);
    return true;
  }, []);

  const setQuantity = useCallback((key, quantity) => dispatch({ type: 'setQuantity', key, quantity }), []);
  const remove = useCallback((key) => dispatch({ type: 'remove', key }), []);
  const refresh = useCallback(() => setAttempt((n) => n + 1), []);
  const dismissNotice = useCallback(() => setNotice(''), []);
      const clear = useCallback(() => dispatch({ type: 'clear' }), []);

  const value = useMemo(() => {
    const byKey = new Map(data.lines.map((l) => [lineKey(l), l]));
    return {
      view: state.items.map((item) => ({ ...item, key: lineKey(item), line: byKey.get(lineKey(item)) ?? null })),
      count: countItems(state.items),
      open,
      status,
      notice,
      subtotalCents: data.subtotalCents,
      thresholdCents: data.thresholdCents,
      openBag,
      closeBag,
      add,
      setQuantity,
      remove,
      refresh,
      dismissNotice,
      clear,
    };
  }, [state.items, data, open, status, notice, openBag, closeBag, add, setQuantity, remove, refresh, dismissNotice, clear]);

  return (
    <CartContext.Provider value={value}>
      {children}
      <BagDrawer />
    </CartContext.Provider>
  );
}
