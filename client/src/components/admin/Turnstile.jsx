import { useEffect, useRef } from 'react';

const SCRIPT_ID = 'cf-turnstile-script';
const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

// Cloudflare Turnstile. Shown only when VITE_TURNSTILE_SITE_KEY is set (the site
// key is public). The server enforces it only when TURNSTILE_SECRET is set.
export default function Turnstile({ onToken }) {
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
  const box = useRef(null);

  useEffect(() => {
    if (!siteKey) return undefined;
    let widgetId;
    let cancelled = false;

    function render() {
      if (cancelled || !window.turnstile || !box.current) return;
      widgetId = window.turnstile.render(box.current, {
        sitekey: siteKey,
        callback: (token) => onToken(token),
        'expired-callback': () => onToken(''),
        'error-callback': () => onToken(''),
      });
    }

    if (window.turnstile) render();
    else {
      let script = document.getElementById(SCRIPT_ID);
      if (!script) {
        script = document.createElement('script');
        script.id = SCRIPT_ID;
        script.src = SCRIPT_SRC;
        script.async = true;
        document.head.appendChild(script);
      }
      script.addEventListener('load', render);
    }

    return () => {
      cancelled = true;
      try {
        if (widgetId !== undefined) window.turnstile?.remove(widgetId);
      } catch {
        /* widget already gone */
      }
    };
  }, [siteKey, onToken]);

  if (!siteKey) return null;
  return <div ref={box} className="min-h-[65px]" />;
}
