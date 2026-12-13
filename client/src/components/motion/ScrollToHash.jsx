import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Makes links like /#contact scroll to the section, also when they come from
// another page. It waits (up to 3 seconds) for the section to exist, because
// the page curtain swaps the route a moment after the click.
export default function ScrollToHash() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!/^#[A-Za-z][\w-]*$/.test(hash)) return undefined;
    const id = hash.slice(1);
    let tries = 0;
    const timer = setInterval(() => {
      const target = document.getElementById(id);
      tries += 1;
      if (target) {
        clearInterval(timer);
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (tries > 30) {
        clearInterval(timer);
      }
    }, 100);
    return () => clearInterval(timer);
  }, [hash]);

  return null;
}
