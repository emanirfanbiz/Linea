// Validators for the public forms (contact and newsletter). Same rules as the
// rest of the API: exact fields, plain strings, narrow character sets, and the
// bad input is never echoed back.
const FAIL = Object.freeze({ ok: false });
const ok = (value) => ({ ok: true, value });

export const TOPICS = ['order', 'sizing', 'gifting', 'custom', 'other'];

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} '.\-]{1,59}$/u;
const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;
// Message text may contain any visible character (it is only ever shown as
// plain text), but no control characters other than a new line.
const MESSAGE_RE = /^[^\u0000-\u0009\u000b-\u001f\u007f]+$/;

function cleanEmail(raw) {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  return email.length >= 5 && email.length <= 120 && EMAIL_RE.test(email) ? email : null;
}

// `website` is the hidden honeypot field: real visitors leave it empty.
function checkExtras(body) {
  if (typeof body.website !== 'string' || body.website.length > 200) return null;
  const { turnstileToken } = body;
  if (turnstileToken !== undefined && (typeof turnstileToken !== 'string' || turnstileToken.length > 2048)) return null;
  return { website: body.website, turnstileToken };
}

// POST /api/contact  { name, email, topic, message, website, turnstileToken? }
export function validateContactBody(body) {
  if (!isPlain(body)) return FAIL;
  const allowed = ['name', 'email', 'topic', 'message', 'website', 'turnstileToken'];
  if (Object.keys(body).some((k) => !allowed.includes(k))) return FAIL;

  const extras = checkExtras(body);
  if (!extras) return FAIL;

  if (typeof body.name !== 'string' || !NAME_RE.test(body.name.trim())) return FAIL;
  const email = cleanEmail(body.email);
  if (!email) return FAIL;
  if (!TOPICS.includes(body.topic)) return FAIL;
  if (typeof body.message !== 'string') return FAIL;
  const message = body.message.trim();
  if (message.length < 10 || message.length > 2000 || !MESSAGE_RE.test(message)) return FAIL;

  return ok({ name: body.name.trim(), email, topic: body.topic, message, ...extras });
}

// POST /api/newsletter  { email, website, turnstileToken? }
export function validateNewsletterBody(body) {
  if (!isPlain(body)) return FAIL;
  if (Object.keys(body).some((k) => !['email', 'website', 'turnstileToken'].includes(k))) return FAIL;
  const extras = checkExtras(body);
  if (!extras) return FAIL;
  const email = cleanEmail(body.email);
  if (!email) return FAIL;
  return ok({ email, ...extras });
}

// Admin inbox: GET ?page=&status=  and PATCH { status }
export function validateInboxQuery(query) {
  if (!isPlain(query)) return FAIL;
  const out = { page: 1 };
  for (const [key, raw] of Object.entries(query)) {
    if (typeof raw !== 'string') return FAIL;
    if (key === 'page') {
      if (!/^\d{1,4}$/.test(raw) || Number(raw) < 1) return FAIL;
      out.page = Number(raw);
    } else if (key === 'status') {
      if (raw !== 'new' && raw !== 'read') return FAIL;
      out.status = raw;
    } else return FAIL;
  }
  return ok(out);
}

export function validateInboxPatch(body) {
  if (!isPlain(body) || Object.keys(body).length !== 1 || !['new', 'read'].includes(body.status)) return FAIL;
  return ok({ status: body.status });
}
