import { useEffect } from 'react';

const SITE_NAME = 'The Original';

/** Sets the tab title ("<page> | The Original", or the full title as given when it already names the brand) and the meta description. */
export function usePageMeta(page: string, description?: string) {
  useEffect(() => {
    document.title = page.includes(SITE_NAME) ? page : `${page} | ${SITE_NAME}`;
    if (description) {
      document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    }
  }, [page, description]);
}
