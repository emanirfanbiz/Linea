// Shared by the contact and newsletter forms. The server repeats every check,
// these only give people quick feedback.
export const TOPICS = [
  { value: 'order', label: 'Order or delivery' },
  { value: 'sizing', label: 'Sizing' },
  { value: 'gifting', label: 'Gifting' },
  { value: 'custom', label: 'Custom request' },
  { value: 'other', label: 'Something else' },
];

const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} '.\-]{1,59}$/u;
const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;

export function checkEmail(value) {
  const email = String(value).trim();
  if (!email) return 'Enter your email address.';
  if (email.length > 120 || !EMAIL_RE.test(email)) return 'Enter a valid email address.';
  return '';
}

// Returns { name?, email?, message? } with a message for each field that is wrong.
export function validateContact(values) {
  const errors = {};
  if (!NAME_RE.test(values.name.trim())) errors.name = 'Enter your name (letters only).';
  const emailError = checkEmail(values.email);
  if (emailError) errors.email = emailError;
  const message = values.message.trim();
  if (message.length < 10) errors.message = 'Please write at least 10 characters.';
  else if (message.length > 2000) errors.message = 'Please keep it under 2000 characters.';
  return errors;
}

// Never throws. Returns { ok, status } (status 0 means the network failed).
export async function postForm(path, body) {
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false, status: 0 };
  }
}
