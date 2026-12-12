import { useEffect } from 'react';

// Sets the tab title and meta description for the current page and puts the
// previous values back when the page unmounts. Client-side only: link
// previews on social sites will not see these (known limitation).
export function usePageMeta({ title, description }) {
  useEffect(() => {
    const previousTitle = document.title;
    if (title) document.title = title === 'LINEA' ? title : `${title} | LINEA`;

    let meta = document.querySelector('meta[name="description"]');
    let created = false;
    const previousDescription = meta ? meta.getAttribute('content') : null;
    if (description) {
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'description');
        document.head.appendChild(meta);
        created = true;
      }
      meta.setAttribute('content', description);
    }

    return () => {
      document.title = previousTitle;
      if (!meta) return;
      if (created) meta.remove();
      else if (previousDescription !== null) meta.setAttribute('content', previousDescription);
    };
  }, [title, description]);
}
