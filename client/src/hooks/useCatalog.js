import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchJson, isValidSlug, toApiQuery, toProduct } from '../lib/catalog.js';

// ---- categories (counts for the sidebar), fetched once per page load ----
let categoriesPromise = null;

export function useCategories() {
  const [state, setState] = useState({ status: 'loading', counts: {} });

  useEffect(() => {
    let alive = true;
    if (!categoriesPromise) {
      categoriesPromise = fetchJson('/api/categories').catch((err) => {
        categoriesPromise = null;
        throw err;
      });
    }
    categoriesPromise
      .then((data) => {
        if (!alive) return;
        const counts = Object.fromEntries((data.items || []).map((i) => [i.slug, i.count]));
        setState({ status: 'ready', counts });
      })
      .catch(() => alive && setState({ status: 'error', counts: {} }));
    return () => {
      alive = false;
    };
  }, []);

  return state;
}

// ---- the shop grid: first page on filter change, "load more" appends ----
const INITIAL = { status: 'loading', items: [], total: 0, page: 1, pages: 1, loadingMore: false, moreError: false };

const dedupe = (items) => {
  const seen = new Set();
  return items.filter((p) => (seen.has(p.id) ? false : seen.add(p.id)));
};

const mapItems = (data) => (Array.isArray(data.items) ? data.items.map(toProduct).filter(Boolean) : []);

export function useShopProducts(filters) {
  const key = toApiQuery(filters, 1);
  const [state, setState] = useState(INITIAL);
  const [attempt, setAttempt] = useState(0);
  const stateRef = useRef(state);
  stateRef.current = state;
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  const keyRef = useRef(key);
  keyRef.current = key;

  useEffect(() => {
    const controller = new AbortController();
    setState(INITIAL);
    fetchJson(`/api/products?${toApiQuery(filtersRef.current, 1)}`, controller.signal)
      .then((data) =>
        setState({
          ...INITIAL,
          status: 'ready',
          items: mapItems(data),
          total: Number(data.total) || 0,
          page: Number(data.page) || 1,
          pages: Number(data.pages) || 1,
        })
      )
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setState({ ...INITIAL, status: 'error' });
      });
    return () => controller.abort();
  }, [key, attempt]);

  const loadMore = useCallback(async () => {
    const current = stateRef.current;
    if (current.status !== 'ready' || current.loadingMore || current.page >= current.pages) return;
    const startKey = keyRef.current;
    setState((s) => ({ ...s, loadingMore: true, moreError: false }));
    try {
      const data = await fetchJson(`/api/products?${toApiQuery(filtersRef.current, current.page + 1)}`);
      if (keyRef.current !== startKey) return; // filters changed meanwhile
      setState((s) => ({
        ...s,
        items: dedupe([...s.items, ...mapItems(data)]),
        page: Number(data.page) || s.page + 1,
        pages: Number(data.pages) || s.pages,
        total: Number(data.total) || s.total,
        loadingMore: false,
      }));
    } catch {
      if (keyRef.current !== startKey) return;
      setState((s) => ({ ...s, loadingMore: false, moreError: true }));
    }
  }, []);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, loadMore, retry };
}

// ---- one product ----
export function useProduct(slug) {
  const [state, setState] = useState({ status: 'loading', product: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isValidSlug(slug)) {
      setState({ status: 'notfound', product: null });
      return undefined;
    }
    const controller = new AbortController();
    setState({ status: 'loading', product: null });
    fetchJson(`/api/products/${slug}`, controller.signal)
      .then((data) => {
        const product = toProduct(data.item);
        setState(product ? { status: 'ready', product } : { status: 'error', product: null });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setState({ status: err.status === 404 || err.status === 400 ? 'notfound' : 'error', product: null });
      });
    return () => controller.abort();
  }, [slug, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}

// ---- "You may also like": same category, current product removed ----
export function useRelated(product) {
  const [items, setItems] = useState([]);
  const slug = product?.slug;
  const category = product?.category;

  useEffect(() => {
    if (!slug || !category) {
      setItems([]);
      return undefined;
    }
    const controller = new AbortController();
    fetchJson(`/api/products?category=${category}&sort=top&limit=5`, controller.signal)
      .then((data) => setItems(mapItems(data).filter((p) => p.slug !== slug).slice(0, 4)))
      .catch(() => setItems([]));
    return () => controller.abort();
  }, [slug, category]);

  return items;
}
