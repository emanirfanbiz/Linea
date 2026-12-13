// Cloudflare Turnstile check. Only enforced when TURNSTILE_SECRET is set, so
// the forms still work without Cloudflare keys. When it IS set, the check
// fails closed: no valid token, no submission.
// (Reads process.env directly so this file does not depend on how env.js is laid out.)
export async function verifyTurnstile(token, ip) {
  const secret = process.env.TURNSTILE_SECRET || '';
  if (!secret) return true;
  if (typeof token !== 'string' || token.length < 10 || token.length > 2048) return false;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set('remoteip', ip);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(5000),
    });
    const data = await res.json();
    return data.success === true;
  } catch {
    return false;
  }
}
