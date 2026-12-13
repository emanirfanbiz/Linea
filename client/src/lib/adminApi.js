import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export class ApiError extends Error {
  constructor(status, body) {
    super(`HTTP ${status}`);
    this.status = status;
    this.body = body;
  }
}

// Every admin call goes through here: cookie only (set by the server, httpOnly),
// plus the header the server checks on changes. Nothing is stored in the browser.
export async function api(path, { method = 'GET', body, signal } = {}) {
  const res = await fetch(`/api/admin${path}`, {
    method,
    credentials: 'same-origin',
    cache: 'no-store',
    signal,
    headers: {
      Accept: 'application/json',
      'X-Requested-With': 'linea-admin',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

// Loads a GET path; a 401 sends the visitor to the login page. Pass null to skip.
export function useAdminLoad(path) {
  const navigate = useNavigate();
  const [state, setState] = useState({ data: null, error: '', loading: path !== null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (path === null) return undefined;
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: '' }));
    api(path, { signal: controller.signal })
      .then((data) => setState({ data, error: '', loading: false }))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        if (err instanceof ApiError && err.status === 401) navigate('/admin/login', { replace: true });
        else setState({ data: null, error: err instanceof ApiError && err.status === 404 ? 'Not found.' : 'Could not load this. Try again.', loading: false });
      });
    return () => controller.abort();
  }, [path, tick, navigate]);

  const reload = useCallback(() => setTick((n) => n + 1), []);
  return { ...state, reload };
}
