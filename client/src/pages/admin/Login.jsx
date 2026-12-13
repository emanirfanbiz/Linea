import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError, api } from '../../lib/adminApi.js';
import { Field, btnCls, inputCls } from '../../components/admin/ui.jsx';
import Turnstile from '../../components/admin/Turnstile.jsx';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const needsCheck = Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY);
  const onToken = useCallback((t) => setToken(t), []);

  async function submit(e) {
    e.preventDefault();
    if (needsCheck && !token) return setMessage('Please complete the verification first.');
    setBusy(true);
    setMessage('');
    try {
      await api('/login', {
        method: 'POST',
        body: { email: email.trim(), password, ...(needsCheck ? { turnstileToken: token } : {}) },
      });
      navigate('/admin', { replace: true });
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      setMessage(
        status === 401 ? 'Incorrect email or password.'
        : status === 429 ? 'Too many attempts. Please wait 15 minutes.'
        : status === 503 ? 'Admin login is not set up on the server yet.'
        : status === 400 ? 'Please check your details and the verification.'
        : 'Something went wrong. Please try again.'
      );
      setPassword('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-5">
      <p className="text-[2rem] font-extrabold tracking-tight">LINEA</p>
      <p className="mb-6 text-[12px] uppercase tracking-[0.14em] text-neutral-600">Admin login</p>
      <form onSubmit={submit} className="space-y-4 bg-white p-6">
        <Field label="Email">
          <input className={inputCls} type="email" autoComplete="username" required maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password">
          <input className={inputCls} type="password" autoComplete="current-password" required maxLength={200} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Turnstile onToken={onToken} />
        {message && (
          <p role="alert" className="text-[13px] text-signal">
            {message}
          </p>
        )}
        <button type="submit" className={`${btnCls} w-full`} disabled={busy}>
          {busy ? 'Please wait' : 'Log in'}
        </button>
      </form>
    </div>
  );
}
