import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE } from '../../lib/motion.js';
import { TOPICS, postForm, validateContact } from '../../lib/forms.js';
import Button from '../ui/Button.jsx';
import Input, { Select } from '../ui/Input.jsx';
import Turnstile, { turnstileEnabled } from '../Turnstile.jsx';

const EMPTY = { name: '', email: '', topic: 'order', message: '', website: '' };

// The check mark draws itself (M8): the SVG path length goes from 0 to 1.
function DrawnCheck() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, ease: EASE }} />
    </svg>
  );
}

// Contact form for the home page: validation, honeypot, optional Turnstile,
// and the check-draw success state. Messages are stored by POST /api/contact.
export default function ContactForm({ className = '' }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | sending | sent
  const [notice, setNotice] = useState('');
  const [token, setToken] = useState('');
  const turnstile = useRef(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const change = (field) => (event) => {
    setValues((v) => ({ ...v, [field]: event.target.value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function submit(event) {
    event.preventDefault();
    if (status !== 'idle') return;
    setNotice('');

    const found = validateContact(values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      const first = ['name', 'email', 'message'].find((k) => found[k]);
      document.getElementById(`contact-${first}`)?.focus();
      return;
    }
    if (turnstileEnabled && !token) {
      setNotice('Please complete the check below before sending.');
      return;
    }

    setErrors({});
    setStatus('sending');
    const result = await postForm('/api/contact', { ...values, ...(token ? { turnstileToken: token } : {}) });
    turnstile.current?.reset();

    if (result.ok) {
      setStatus('sent');
      setValues(EMPTY);
      timer.current = setTimeout(() => setStatus('idle'), 5000);
      return;
    }
    setStatus('idle');
    setNotice(
      result.status === 429
        ? 'Too many messages. Please try again in a little while.'
        : result.status === 400
          ? 'We could not send that. Please check your details and try again.'
          : 'Something went wrong. Please try again.'
    );
  }

  return (
    <form onSubmit={submit} noValidate className={`relative space-y-4 ${className}`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input id="contact-name" name="name" label="Name" autoComplete="name" maxLength={60} value={values.name} onChange={change('name')} error={errors.name} />
        <Input id="contact-email" name="email" type="email" label="Email" autoComplete="email" maxLength={120} value={values.email} onChange={change('email')} error={errors.email} />
      </div>
      <Select id="contact-topic" name="topic" label="Topic" value={values.topic} onChange={change('topic')}>
        {TOPICS.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </Select>
      <Input id="contact-message" name="message" as="textarea" rows={5} label="Message" maxLength={2000} value={values.message} onChange={change('message')} error={errors.message} />

      {/* Honeypot: invisible to people, tempting to bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={change('website')} />
        </label>
      </div>

      <Turnstile ref={turnstile} onToken={setToken} />

      {notice && (
        <p role="alert" className="text-[13px] text-signal">
          {notice}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" variant="signal" size="lg" disabled={status === 'sending'} className="min-w-44">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={status}
              className="inline-flex items-center gap-2"
              initial={{ y: '60%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              exit={{ y: '-60%', opacity: 0 }}
              transition={{ duration: 0.25, ease: EASE }}
            >
              {status === 'sent' ? (
                <>
                  <DrawnCheck /> Sent
                </>
              ) : status === 'sending' ? (
                'Sending'
              ) : (
                'Send message'
              )}
            </motion.span>
          </AnimatePresence>
        </Button>
        <p className="text-[13px] text-neutral-600">We only use your details to reply to this message.</p>
      </div>
      <p className="sr-only" role="status">
        {status === 'sent' ? 'Your message was sent.' : ''}
      </p>
    </form>
  );
}
