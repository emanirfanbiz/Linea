import { useEffect, useId, useRef, useState } from 'react';
import { checkEmail, postForm } from '../../lib/forms.js';
import Button from '../ui/Button.jsx';
import Turnstile, { turnstileEnabled } from '../Turnstile.jsx';

// "Join the list" field for the dark footer. Stored by POST /api/newsletter.
// The same friendly message appears whether or not the address was already on the list.
export default function NewsletterForm({ className = '' }) {
  const id = useId();
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [message, setMessage] = useState({ tone: '', text: '' });
  const [status, setStatus] = useState('idle'); // idle | sending | done
  const [token, setToken] = useState('');
  const turnstile = useRef(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function submit(event) {
    event.preventDefault();
    if (status !== 'idle') return;
    const problem = checkEmail(email);
    if (problem) return setMessage({ tone: 'error', text: problem });
    if (turnstileEnabled && !token) return setMessage({ tone: 'error', text: 'Please complete the check first.' });

    setStatus('sending');
    setMessage({ tone: '', text: '' });
    const result = await postForm('/api/newsletter', { email, website, ...(token ? { turnstileToken: token } : {}) });
    turnstile.current?.reset();

    if (result.ok) {
      setStatus('done');
      setEmail('');
      setMessage({ tone: 'ok', text: 'Thanks. You are on the list.' });
      timer.current = setTimeout(() => setStatus('idle'), 6000);
      return;
    }
    setStatus('idle');
    setMessage({
      tone: 'error',
      text: result.status === 429 ? 'Too many tries. Please wait a little while.' : 'Something went wrong. Please try again.',
    });
  }

  return (
    <form onSubmit={submit} noValidate className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">
        Email address
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={id}
          type="email"
          name="email"
          autoComplete="email"
          maxLength={120}
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={message.tone === 'error' ? true : undefined}
          className="h-12 min-w-0 flex-1 rounded-full bg-white px-5 text-[15px] text-black placeholder:text-neutral-500"
        />
        <Button type="submit" variant="light" size="md" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending' : 'Subscribe'}
        </Button>
      </div>

      <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>

      <div className="mt-3">
        <Turnstile ref={turnstile} onToken={setToken} theme="dark" appearance="interaction-only" />
      </div>

      <p role={message.tone === 'error' ? 'alert' : 'status'} className={`mt-2 min-h-5 text-[13px] ${message.tone === 'error' ? 'text-rose' : 'text-white'}`}>
        {message.text}
      </p>
    </form>
  );
}
