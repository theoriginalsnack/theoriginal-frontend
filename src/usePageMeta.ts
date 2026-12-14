import { useEffect } from 'react';

const SITE_NAME = 'The Original';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  if (typeof document === 'undefined') return;
  let tag = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

/**
 * Sets the tab title ("<page> | The Original", or the full title when it already names the brand),
 * meta description, and Open Graph title/description.
 */
export function usePageMeta(page: string, description?: string, og?: { title?: string; description?: string }) {
  useEffect(() => {
    const fullTitle = page.toLowerCase().includes(SITE_NAME.toLowerCase()) ? page : `${page} | ${SITE_NAME}`;
    document.title = fullTitle;
    if (description) {
      upsertMeta('name', 'description', description);
    }
    upsertMeta('property', 'og:title', og?.title ?? fullTitle);
    if (og?.description ?? description) {
      upsertMeta('property', 'og:description', (og?.description ?? description)!);
    }
  }, [page, description, og?.title, og?.description]);
}
